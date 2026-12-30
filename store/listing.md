# CleanTable — Chrome Web Store Listing (v0.1.0)

## Basic metadata

- **Name**: CleanTable — Web Table to Clean CSV & TSV
- **Short description (≤132 chars)**:
  `Export web tables to clean CSV & TSV locally. UTF-8 BOM, merged cells, leading zeros safe. 100% private, works offline.`
  (119 characters)
- **Category**: Productivity → Tools
- **Language**: English
- **Version**: 0.1.0
- **Permissions**: `activeTab`, `scripting` (no host permissions, no storage, no network)

## Full description (ASO-optimized)

**Copy any web table into Excel or Google Sheets — cleanly, in one click, 100% on your device.**

CleanTable is a privacy-first Chrome extension that turns HTML tables and ARIA data grids into clean, spreadsheet-ready TSV and CSV. No accounts, no servers, no tracking — the extension only runs when you click it.

**Why CleanTable?**

- **Clean CSV for Excel & Google Sheets** — UTF-8 BOM included by default so accented characters, Chinese/Japanese/Korean text and emoji open correctly instead of mojibake.
- **Merged cells expanded** — `colspan` and `rowspan` are expanded into a properly aligned rectangular matrix with safe bounds, so grouped headers do not shift columns.
- **Nested tables isolated** — a table inside a cell never leaks its rows into the parent table.
- **Leading-zero safe** — part numbers like `007` or ZIP codes like `01234`, and 12+ digit IDs, are wrapped with Excel's native `="01234"` text formula so Excel keeps them as text. Regular numbers (`0`, `0.25`, `123`) are untouched.
- **Copy TSV or Export CSV** — copy a tab-separated table straight into Google Sheets or Excel, or download a `.csv` file with strict RFC 4180 escaping for commas, quotes and line breaks.
- **HTML tables and ARIA grids** — detects standard `<table>` elements plus modern `role="grid"` / `role="table"` layouts such as data dashboards and web apps.
- **Live hover highlight** — hover a detected table in the popup to see exactly which table will be exported. The page's own styles are never modified.
- **Tiny, minimal permissions** — only `activeTab` and `scripting`. Nothing runs until you click CleanTable.

**How to use**

1. Open any web page with a table.
2. Click the CleanTable icon in the toolbar.
3. Hover a table to highlight it, then click **Copy TSV** or **Export CSV**.
4. Paste into Excel, Google Sheets, Notion or Numbers.

**Privacy by design**

- 0 data collection
- 0 analytics or tracking
- 0 network requests
- 100% local processing in your browser

**Coming in CleanTable Pro**

Need native `.xlsx` export, virtual-scroll grids (AG Grid, Notion, Airtable) or batch export? Join the Pro Early Bird waitlist ($15) from the link in the popup.

## Screenshots (3 × 1280×800)

### 1. Hero — "Web table → Clean CSV in one click"

- Left: a realistic browser window showing a pricing/inventory HTML table (with a merged header cell and a ZIP code column `01234`).
- Right: CleanTable popup mockup (360px wide) listing `#1 HTML · 120 rows × 6 cols` with headers preview and highlighted buttons **Copy TSV** / **Export CSV**.
- Caption: **Export any web table to clean CSV & TSV.**

### 2. Clean data — "Excel-ready: UTF-8, merged cells, leading zeros"

- Split view: popup Export CSV action → opened `cleantable-table-1.csv` in a spreadsheet.
- Call out three details with thin callout lines: (1) UTF-8 characters render correctly, (2) `colspan`/`rowspan` headers expanded and aligned, (3) `01234` and `007` preserved as text, not `1234` / `7`.
- Caption: **UTF-8 BOM · Merged cells expanded · Leading zeros protected.**

### 3. Privacy — "100% local. Zero tracking."

- Clean light background with a shield/check icon and three short stat blocks: **0 data collected**, **0 network requests**, **2 minimal permissions** (`activeTab`, `scripting`).
- Small popup preview with the hover-highlight overlay on a page table.
- Caption: **Your data never leaves your browser. No account. No servers. Works offline.**

## Permission justification (Chrome Web Store review)

- **`activeTab`**: CleanTable only reads the page the user is currently viewing, and only after the user explicitly clicks the extension icon. This temporary access is required to detect `<table>` and ARIA `role="grid"`/`role="table"` elements and read their cell text for the single export action the user requested. No broad host permissions are requested, and access ends when the user navigates away or closes the tab.
- **`scripting`**: Required to inject the bundled local script `scanner.js` into the active tab via `chrome.scripting.executeScript` on user click. The script scans tables, draws a temporary highlight overlay while the popup is open, and extracts the selected table. It is read-only with respect to page content and never modifies the host page's data or styles.
- **No `host_permissions`, no `tabs`, no `storage`, no `webRequest`, no remote code**: All logic is bundled in the extension package; all processing happens locally in the browser; no data is transmitted or sold.
- **Remote code**: None. The extension executes only code shipped inside the installed package.

## Privacy practices questionnaire (suggested answers)

- Does the extension collect or use personal/sensitive user data? **No.**
- Does it collect web history? **No.**
- Does it use remote code? **No.**
- Data sale/transfer for purposes unrelated to the single purpose? **No.**
- Certify data usage complies with the Developer Program Policies? **Yes.**
- Single purpose statement: **Convert tables on the active web page into clean CSV/TSV for local copy or download.**
