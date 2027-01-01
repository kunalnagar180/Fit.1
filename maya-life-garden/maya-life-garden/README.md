# Fit.1 — Personal Life Dashboard

A cinematic, purple night-garden desktop planner. The home screen includes the animated garden scene, daily focus checklist, habits, water, mood, sleep, goals, reading and upcoming events.

## Run it (VS Code terminal, inside this folder)
    python server.py
Your browser opens at http://localhost:8600. Keep the terminal open while using the app. Ctrl+C stops it.
There is nothing to install: it needs only Python 3.9 or newer. There is no build step. On Windows, you can also double-click `Start-Fit1.bat`.

## Your data
- Saved on this computer in `MayaLifeGarden/garden.db` inside your user folder (not in this project).
- Backups: `MayaLifeGarden/backups`, one per day (last 30 days used), plus a copy before any restore, import or erase.
- Restore: Settings → Your data and backups → Restore.
- Off-computer copy: Settings → Export my data, then put the file on Google Drive or a pen drive.
- Your entries and uploaded pictures stay in local files on this computer. Nothing is synced to an account or sent to a Fit.1 cloud service. Picture cards added by web address load from that website.
- To keep the data somewhere else, set the `MAYA_DATA` environment variable to a folder.

## Core Fit.1 features
- Habits: add, edit, complete, reset, reorder, timers, past-day logs and streaks.
- Daily To-Do: create and complete daily targets from the home dashboard or the dedicated checklist.
- Goals: create goals, update numeric progress or milestone progress, complete and archive.
- Water: quick-add 250 ml or 500 ml, custom amounts, undo the last entry, view the log, and reset today's entries (with confirmation).
- Journal: save dated entries, mood, energy, reflections and gratitude.
- Sleep: record bedtime, wake-up time, hours and sleep quality.
- Mood: save daily mood check-ins.
- Calendar: add, edit and view dated events.
- Settings: save your name, theme, daily water target and sleep target.
- Additional sections: life balance, breathing, bookshelf, money log, vision board, notes, Sunday reset, progress charts, daily browser reminders, export/import and backups.

## Limits
- Laptop-first, single user, local-only edition. No login, cloud sync or phone app.
- Browser reminders only appear while the app is open in a browser and notification permission is granted.
- Vision cards can be reordered and resized (four sizes), not placed freely.

## Deployment
It is built to run locally. Do not expose `server.py` to the internet: it has no login.

## Files
`server.py` storage and backups · `static/core.js` data rules · `static/art.js` artwork ·
`static/widgets.js` dashboard cards · `static/pages.js` pages · `static/app.js` actions · `static/style.css` look
To rename the app, change `APP_NAME` in `static/core.js`.
