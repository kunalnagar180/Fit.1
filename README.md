# Fit.1 — Laptop Life Planner

Fit.1 is a laptop-first personal life planner with a cinematic purple night-garden interface, animated scenery and locally saved personal dashboards. It runs locally on your Windows laptop and stores your records in a local database file.

## Start on Windows
1. Install Python 3.9 or newer.
2. Open `maya-life-garden/maya-life-garden`.
3. Double-click `Start-Fit1.bat`.
4. Your browser opens Fit.1 at `http://localhost:8600`.

You can also open a terminal in that folder and run `python server.py`.

## Your files
- Main database: `MayaLifeGarden/garden.db` in your Windows user folder.
- Automatic and manual database backups: `MayaLifeGarden/backups/`.
- Portable full backup: Settings → Export my data creates a `.json` file containing records and uploaded images.
- Restore a database backup from Settings → Your data and backups.
- Import a portable `.json` backup from Settings → Import a file.

Your data stays on this laptop. Fit.1 does not require a login, Supabase project or cloud sync.

See [the full desktop guide](maya-life-garden/maya-life-garden/README.md).
