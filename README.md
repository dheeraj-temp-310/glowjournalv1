# Glow Journal — Personal Progress Dashboard

A responsive static HTML/CSS/JavaScript dashboard. Progress records are loaded from `data/progress.json`; there is no backend.

## How the data flow works
1. ChatGPT reads the dated reports from your private Notion database when you ask for a weekly review or website sync.
2. When you explicitly request a sync, ChatGPT updates `data/progress.json` in this repository.
3. GitHub's configured Cloudflare deployment can publish the commit.
4. The website fetches `./data/progress.json` with `cache: "no-store"` and renders the records.

## Run locally
Open `index.html` using VS Code Live Server or another local static server. Browser security can block `fetch()` when opening the file directly with `file://`.

## Progress JSON format
- `profile`: dashboard targets and preferences.
- `daily`: dated daily records.
- `weekly`: weekly summaries.

Keep the JSON valid. Do not add credentials or API tokens.

## Privacy
This repository is public. Any personal progress placed in `data/progress.json` is publicly readable. Keep personal records in Notion unless you explicitly approve publishing selected fields here. A static public website cannot hide a JSON file that its browser code fetches.

## Local browser logs
The Add Daily Log feature stores entries locally in the current browser. Export backups regularly. ChatGPT-to-Notion records and website JSON updates are a separate workflow.
