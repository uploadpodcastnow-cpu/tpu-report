# TPU ad reports

Client-facing paid-ad results pages in the TPU report look (Poppins, cream cards). One page per client; the design is shared.

| Path | What it is |
|---|---|
| `assets/ad-report.css`, `assets/ad-report.js` | Shared design and page logic |
| `<client>/index.html` | The client's page (same file for every client) |
| `<client>/data.json` | The numbers. The only file that changes each month |
| `<client>/logo.jpg` | Client logo, top right |
| `scripts/sheet_to_data.py` | Rebuilds `data.json` from the client's Google Sheet |

Live page: https://uploadpodcastnow-cpu.github.io/tpu-report/ad-reports/exskeptic/

## Where the numbers live

Google Sheet "Ex Skeptic Ad spend", tab **Report Data** (one row per ad, all months). It is the backup and the source:
columns `month, platform, asset, link, link2, views, lpv, cpl, spent, subs, notes`.
Add each new month's ads as new rows (month as text, like `2026-12`). Leave `cpl` blank to have the page work it out.
A row with platform `Month note` puts a note under that month's heading.
Other special row types (all in the same tab):
- `Insight` (month `all`): `asset` = takeaway title, `notes` = takeaway text. Shows under Key takeaways on the Overview.
- `Overview stat` (month `all`): `asset` = label, `notes` = `value | small text`. Extra card in the Overview highlights.
- `Month stat` (month `2026-02` etc.): same format, extra card at the top of that month.

## Monthly update

1. Add the month's rows to the Report Data tab.
2. Read the tab's values into a JSON file, then run `python3 ad-reports/scripts/sheet_to_data.py <values.json> ad-reports/exskeptic`.
3. Commit and push `ad-reports/exskeptic/data.json`. The page republishes within a minute or two; the embed in Assembly updates by itself.

## Adding a client

Copy `exskeptic/` to a new folder, replace `logo.jpg`, set `client` in `data.json`, and fill it from that client's sheet.
