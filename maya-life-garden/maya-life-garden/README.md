# Maya: My Life Garden

## Run it (VS Code terminal, inside this folder)
    python server.py
Your browser opens at http://localhost:8600. Keep the terminal open while using the app. Ctrl+C stops it.
There is nothing to install: it needs only Python 3.9 or newer. There is no build step.

## Your data
- Saved on this computer in `MayaLifeGarden/garden.db` inside your user folder (not in this project).
- Backups: `MayaLifeGarden/backups`, one per day (last 30 days used), plus a copy before any restore, import or erase.
- Restore: Settings → Your data and backups → Restore.
- Off-computer copy: Settings → Export my data, then put the file on Google Drive or a pen drive.
- Nothing is sent to the internet. Picture cards added by web address load from that website.
- To keep the data somewhere else, set the `MAYA_DATA` environment variable to a folder.

## Features
Today dashboard with a garden that blooms as habits are done; habits (add, edit, reorder, timers, past days, streaks);
water; sleep; mood and journal; life balance; breathing; goals with milestones; calendar; bookshelf; money log;
vision board; notes; Sunday reset; progress charts and heatmap; themes, reminders, export, import and backups.

## Limits
- Single user on one computer. No login, cloud sync or phone app.
- Reminders only appear while the app is open in a browser.
- Vision cards can be reordered and resized (four sizes), not placed freely.

## Deployment
It is built to run locally. Do not expose `server.py` to the internet: it has no login.

## Files
`server.py` storage and backups · `static/core.js` data rules · `static/art.js` artwork ·
`static/widgets.js` dashboard cards · `static/pages.js` pages · `static/app.js` actions · `static/style.css` look
To rename the app, change `APP_NAME` in `static/core.js`.
