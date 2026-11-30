# Glow Journal — Personal Progress Dashboard

A responsive static HTML/CSS/JavaScript dashboard with local-only daily logs and JSON backup/import.

## Run locally
1. Clone or download this repository.
2. Open \`index.html\` directly, or use VS Code with Live Server.
3. Add daily entries through **Add daily log**.
4. Use **Export my data** regularly to back up the browser's local data.

## Privacy
This repository is public-safe source code. Personal measurements, daily reports, supplement names/doses, prescribed schedules and weekly progress figures are not committed here. Daily entries are stored in the browser's local storage on the device where they are entered. Clearing browser data can remove them; export backups regularly.

Keep the detailed daily report archive in your private Notion workspace. Do not paste personal weekly metrics into this public repository.

## Files
- \`index.html\` — dashboard layout
- \`css/style.css\` — responsive warm-minimal styling
- \`js/app.js\` — UI interactions, charts and local log storage
- \`js/progress-data.js\` — public-safe profile defaults and optional non-personal demo data

## Limitations
- No backend, login, cloud sync or direct Notion API token is embedded in the frontend.
- The Notion archive is a separate private source of record.
- This site can run locally without exposing private logs to GitHub.
