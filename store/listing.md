# CleanTable — Chrome Web Store Listing (v0.1.0)

## Basic metadata

- **Name**: CleanTable — Web Table to Clean CSV & TSV
- **Short description (≤132 chars)**:
  `Export web tables to clean CSV & TSV locally. UTF-8 BOM, merged cells, leading zeros safe. 100% private, works offline.`
  (119 characters)
- **Category**: Productivity → Tools
- **Languages**: English (`en`, default) + Simplified Chinese (`zh_CN`)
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


---

## 简体中文商店文案（Chrome Web Store `zh_CN` 多语言页签）

- **名称**：CleanTable — 网页表格一键导出干净 CSV / TSV
- **简短描述（≤132 字符）**：
  `纯本地离线将网页表格导出为干净 CSV 与 TSV。默认 UTF-8 BOM 防乱码、展开合并单元格、保护前导零，零上传零追踪。`
  （57 字符）

### 完整描述（中文 ASO 优化）

**一键把任意网页表格干净复制到 Excel 或在线表格——100% 纯本地运行，零上传、零追踪。**

CleanTable 是一款隐私优先的 Chrome 扩展，可将网页中的标准 HTML 表格和现代 ARIA 数据网格一键转为整齐的 TSV 与 CSV。无需注册账号、不经过任何服务器，仅在你点击图标时运行。

**为什么选择 CleanTable？**

- **Excel 打开不乱码** — 导出 CSV 默认自带 UTF-8 BOM，中文、日韩文、重音符号与 Emoji 直接双击打开即可正常显示。
- **自动展开合并单元格** — 精准展开 `colspan` 与 `rowspan` 并对齐矩形行列，彻底解决多级表头错位问题。
- **嵌套表格自动隔离** — 单元格里嵌套的子表格不会污染父表行数据。
- **保护前导零与长数字** — 自动为邮编（如 `01234`）、编号（如 `007`）及 12 位以上纯数字（如订单号、追踪号）封装 Excel 原生文本公式 `="01234"`，防止丢零或变成科学计数法；同时不会误伤普通小数（`0.25`）与短整数（`123`）。
- **复制 TSV 或导出 CSV** — 支持一键复制 TSV 直接粘贴到 Excel / 飞书表格 / Google Sheets，或导出严格符合 RFC 4180 转义规范的 `.csv` 文件。
- **同时支持 HTML 表格与 ARIA 网格** — 识别传统 `<table>` 与现代 Web 应用中的 `role="grid"` / `role="table"`。
- **悬浮实时高亮** — 鼠标移到弹窗列表项即可在原网页精准框选目标表格，且不修改原网页任何样式。
- **极简权限，安全透明** — 仅申请 `activeTab` 与 `scripting` 两项最小权限，绝不读取浏览历史或后台运行。

**使用方法**

1. 打开包含表格的任意网页。
2. 点击浏览器工具栏的 CleanTable 图标。
3. 鼠标悬停预览高亮表格，点击 **复制 TSV** 或 **导出 CSV** 即可。

**即将推出的 CleanTable Pro**

需要原生 `.xlsx` 导出、AG Grid / Notion 等虚拟滚动表格全量抓取？可在插件弹窗底部点击入口加入 Pro 早鸟版（$15 一次性买断，无订阅）。


---

## Microsoft Edge Add-ons 与 Firefox AMO（免费 0 元上架速查）

### 1. Microsoft Edge Add-ons（$0 免费）
- **开发者后台**：`https://partner.microsoft.com/dashboard/microsoftedge`（用微软账号免费注册，无需 $5 费用）
- **上传包**：直接使用 `releases/cleantable-v0.1.0.zip`（与 Chrome Web Store 100% 通用）
- **文案与隐私**：直接复用上方英文与简体中文文案、`public/icons/icon128.png` 及 `store/privacy-policy.html` 托管链接。

### 2. Firefox Add-ons / AMO（$0 免费）
- **开发者后台**：`https://addons.mozilla.org/developers/`（免费注册）
- **上传包**：使用专用包 `releases/cleantable-v0.1.0-firefox.zip`（已自动注入 `browser_specific_settings.gecko`，含扩展 ID `cleantable@cleantable.app`、`strict_min_version: 109.0` 及 `data_collection_permissions: { required: ["none"] }` 零数据收集声明）
- **源码审核提示**：因本项目使用 Vite + TypeScript 构建，AMO 若询问是否包含压缩/转译代码，勾选 **Yes** 并附上源码压缩包（不含 `node_modules`/`dist`/`releases`）及构建命令 `npm ci && npm run package` 即可快速通过。
