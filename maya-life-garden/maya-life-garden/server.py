"""Maya: My Life Garden. Run `python server.py`, then use the page that opens.

Uses only the Python standard library. All data stays on this computer.
"""
import base64
import json
import os
import re
import sqlite3
import sys
import threading
import uuid
import webbrowser
from contextlib import closing
from datetime import datetime
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

APP_DIR = Path(getattr(sys, "_MEIPASS", Path(__file__).resolve().parent))
# Kept outside the project folder so replacing the code never deletes your data
DATA_DIR = Path(os.environ.get("MAYA_DATA") or Path.home() / "MayaLifeGarden")
DB = DATA_DIR / "garden.db"
BACKUPS = DATA_DIR / "backups"
PORT = int(os.environ.get("MAYA_PORT", 8600))
KEEP_DAILY = 30
MAX_IMAGE = 8 * 1024 * 1024
MAX_IMPORT = 300 * 1024 * 1024
LOCK = threading.Lock()


def connect(path=DB):
    return closing(sqlite3.connect(path))


def init():
    BACKUPS.mkdir(parents=True, exist_ok=True)
    with connect() as c, c:
        c.execute("CREATE TABLE IF NOT EXISTS records(collection TEXT, id TEXT, data TEXT, updated TEXT, PRIMARY KEY(collection,id))")
        c.execute("CREATE TABLE IF NOT EXISTS images(id TEXT PRIMARY KEY, mime TEXT, bytes BLOB)")


def has_data():
    with connect() as c:
        return c.execute("SELECT 1 FROM records LIMIT 1").fetchone() is not None


def snapshot(name):
    """Copy the live database into backups/<name>.db using SQLite's safe backup API."""
    with connect() as source, connect(BACKUPS / f"{name}.db") as copy:
        source.backup(copy)


def daily_backup():
    if not has_data():
        return
    snapshot(f"daily-{datetime.now():%Y-%m-%d}")
    for old in sorted(BACKUPS.glob("daily-*.db"))[:-KEEP_DAILY]:
        old.unlink()


def safety_copy(reason):
    if has_data():
        snapshot(f"before-{reason}-{datetime.now():%Y-%m-%d-%H%M%S}")


def read_all():
    out = {}
    with connect() as c:
        for collection, key, data in c.execute("SELECT collection,id,data FROM records"):
            out.setdefault(collection, {})[key] = json.loads(data)
    return out


def apply_ops(ops):
    now = datetime.now().isoformat(timespec="seconds")
    with connect() as c, c:  # one transaction: all changes are saved, or none
        for op in ops:
            if op["op"] == "del":
                c.execute("DELETE FROM records WHERE collection=? AND id=?", (op["c"], op["id"]))
            else:
                c.execute("INSERT OR REPLACE INTO records VALUES(?,?,?,?)",
                          (op["c"], op["id"], json.dumps(op["data"]), now))


def image_type(data):
    if data.startswith(b"\x89PNG"):
        return "image/png"
    if data.startswith(b"\xff\xd8\xff"):
        return "image/jpeg"
    if data.startswith(b"GIF8"):
        return "image/gif"
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "image/webp"
    return None


def export_all():
    with connect() as c:
        images = [{"id": i, "mime": m, "base64": base64.b64encode(b).decode()}
                  for i, m, b in c.execute("SELECT id,mime,bytes FROM images")]
    return {"app": "fit1", "version": 1, "exported": datetime.now().isoformat(),
            "records": read_all(), "images": images}


def import_all(doc):
    if doc.get("app") not in ("fit1", "maya-life-garden") or not isinstance(doc.get("records"), dict):
        raise ValueError("This is not a Fit.1 backup file.")
    # Validate and decode everything before touching the existing data
    rows = [(c, k, json.dumps(v), "imported") for c, items in doc["records"].items() for k, v in items.items()]
    images = []
    for item in doc.get("images", []):
        raw = base64.b64decode(item["base64"])
        if not image_type(raw):
            raise ValueError("The file contains an unsupported image.")
        images.append((item["id"], image_type(raw), raw))
    safety_copy("import")
    with connect() as c, c:
        c.execute("DELETE FROM records")
        c.execute("DELETE FROM images")
        c.executemany("INSERT INTO records VALUES(?,?,?,?)", rows)
        c.executemany("INSERT INTO images VALUES(?,?,?)", images)


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(APP_DIR / "static"), **kwargs)

    def log_message(self, *args):
        pass

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        super().end_headers()

    def local_request(self):
        # Refuse other host names, so a website cannot reach this server by DNS tricks
        return self.headers.get("Host") in (f"localhost:{PORT}", f"127.0.0.1:{PORT}")

    def reply(self, body, status=200, mime="application/json", extra=None):
        if not isinstance(body, bytes):
            body = json.dumps(body).encode()
        self.send_response(status)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(body)))
        for key, value in (extra or {}).items():
            self.send_header(key, value)
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if not self.local_request():
            return self.reply({"error": "forbidden"}, 403)
        path = self.path.split("?")[0]
        if path == "/api/all":
            with LOCK:
                return self.reply(read_all())
        if path == "/api/backups":
            files = sorted(BACKUPS.glob("*.db"), key=lambda f: f.stat().st_mtime, reverse=True)
            return self.reply({"folder": str(BACKUPS), "database": str(DB), "files": [
                {"name": f.stem, "size": f.stat().st_size,
                 "time": datetime.fromtimestamp(f.stat().st_mtime).strftime("%d %b %Y, %H:%M")} for f in files]})
        if path == "/api/export":
            with LOCK:
                return self.reply(export_all(), extra={
                    "Content-Disposition": f'attachment; filename="fit1-backup-{datetime.now():%Y-%m-%d}.json"'})
        if path.startswith("/img/"):
            with connect() as c:
                row = c.execute("SELECT mime,bytes FROM images WHERE id=?", (path[5:],)).fetchone()
            return self.reply(row[1], mime=row[0]) if row else self.reply({"error": "not found"}, 404)
        return super().do_GET()

    def do_POST(self):
        # The custom header cannot be sent cross-site without permission, which is never given
        if not self.local_request() or self.headers.get("X-Maya") != "1":
            return self.reply({"error": "forbidden"}, 403)
        try:
            length = int(self.headers.get("Content-Length", 0))
            if length > (MAX_IMAGE if self.path == "/api/image" else MAX_IMPORT):
                return self.reply({"error": "That file is too large."}, 413)
            body = self.rfile.read(length)
            with LOCK:
                result = self.route(body)
                daily_backup()
            self.reply(result)
        except (ValueError, KeyError, TypeError, sqlite3.Error, OSError) as error:
            self.reply({"error": str(error)}, 400)

    def route(self, body):
        if self.path == "/api/image":
            mime = image_type(body)
            if not mime:
                raise ValueError("Use a PNG, JPG, GIF or WebP image.")
            key = uuid.uuid4().hex
            with connect() as c, c:
                c.execute("INSERT INTO images VALUES(?,?,?)", (key, mime, body))
            return {"id": key}
        doc = json.loads(body or b"{}")
        if self.path == "/api/ops":
            apply_ops(doc["ops"])
        elif self.path == "/api/import":
            import_all(doc)
        elif self.path == "/api/backup":
            safety_copy("manual")
        elif self.path == "/api/restore":
            name = doc["name"]
            source = BACKUPS / f"{name}.db"
            if not re.fullmatch(r"[\w-]+", name) or not source.is_file():
                raise ValueError("Backup not found.")
            safety_copy("restore")
            with connect(source) as old, connect() as live:
                old.backup(live)
        elif self.path == "/api/clear":
            if doc.get("confirm") != "DELETE":
                raise ValueError("Type DELETE to confirm.")
            safety_copy("clear")
            with connect() as c, c:
                c.execute("DELETE FROM records")
                c.execute("DELETE FROM images")
        else:
            raise ValueError("Unknown request.")
        return {"ok": True}


def main():
    init()
    daily_backup()
    url = f"http://localhost:{PORT}"
    try:
        server = ThreadingHTTPServer(("127.0.0.1", PORT), Handler)
    except OSError:
        print(f"Port {PORT} is busy. Maya may already be running: open {url}")
        sys.exit(1)
    print(f"Maya is growing at {url}\nYour data: {DB}\nBackups:   {BACKUPS}\nPress Ctrl+C to stop.")
    if "--no-browser" not in sys.argv:
        threading.Timer(0.6, webbrowser.open, [url]).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nSee you tomorrow.")


if __name__ == "__main__":
    main()
