# CleanTable — Export Web Tables to Clean CSV & Excel (Chrome Extension)

100% local, privacy-first Chrome Manifest V3 extension that detects HTML `<table>` and ARIA `role="grid"` / `role="table"` elements on the active tab and exports them as clean TSV (clipboard) or Excel-safe CSV (UTF-8 BOM, expanded `colspan`/`rowspan`, optional leading-zero protection).

## Quick Start

```bash
npm install
npm test
npm run build
npm run package
```

- Load unpacked extension in Chrome (`chrome://extensions` → Developer mode → Load unpacked) from `dist/`.
- Release zip for Chrome Web Store upload is generated at `releases/cleantable-v0.1.0.zip`.

## Store Listing & Privacy

- Store listing copy & ASO metadata: `store/listing.md`
- Privacy Policy (0 data collection, `activeTab` only): `store/privacy-policy.html`
