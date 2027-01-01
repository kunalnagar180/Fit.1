"""Fit.1 standalone Windows desktop launcher."""
import logging
import os
import sys
import threading
import traceback
from pathlib import Path

import server


def show_error(message):
    try:
        import tkinter as tk
        from tkinter import messagebox
        root = tk.Tk()
        root.withdraw()
        messagebox.showerror("Fit.1 could not start", message)
        root.destroy()
    except Exception:
        pass


def main():
    server.init()
    server.daily_backup()

    httpd = server.ThreadingHTTPServer(("127.0.0.1", 0), server.Handler)
    server.PORT = httpd.server_address[1]
    url = f"http://localhost:{server.PORT}/"

    thread = threading.Thread(target=httpd.serve_forever, name="Fit1LocalServer", daemon=True)
    thread.start()

    try:
        import webview
        webview.create_window(
            "Fit.1 — My Life Dashboard",
            url,
            width=1440,
            height=940,
            min_size=(980, 680),
            background_color="#10091f",
        )
        webview.start()
    finally:
        httpd.shutdown()
        httpd.server_close()


if __name__ == "__main__":
    try:
        main()
    except Exception:
        error = traceback.format_exc()
        try:
            server.DATA_DIR.mkdir(parents=True, exist_ok=True)
            (server.DATA_DIR / "fit1-startup-error.log").write_text(error, encoding="utf-8")
        except Exception:
            pass
        show_error("Fit.1 encountered a startup problem.\n\nA diagnostic log was saved in your Fit.1 data folder.")
