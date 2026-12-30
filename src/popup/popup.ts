import './popup.css';
import { toCsv, toTsv } from '../core/serialize';
import type { ExtractedTable, ScannedTableSummary } from '../core/types';
import { applyStaticI18n, t } from './i18n';

export const PRO_WAITLIST_URL = 'https://cleantable.gumroad.com/l/pro-early-bird';
const PREFS_KEY = 'cleantable.protectLeadingZeros';
const RESTRICTED_PROTOCOLS = new Set([
  'chrome:',
  'edge:',
  'chrome-extension:',
  'moz-extension:',
  'about:',
  'devtools:',
  'view-source:',
  'opera:',
]);

const statusEl = document.getElementById('status') as HTMLDivElement;
const listEl = document.getElementById('table-list') as HTMLUListElement;
const countEl = document.getElementById('table-count') as HTMLSpanElement;
const protectZerosEl = document.getElementById('protect-zeros') as HTMLInputElement;
const proLinkEl = document.getElementById('pro-link') as HTMLAnchorElement;

let popupPort: chrome.runtime.Port | null = null;

applyStaticI18n();
proLinkEl.href = PRO_WAITLIST_URL;

function loadPref(): boolean {
  try {
    const saved = window.localStorage.getItem(PREFS_KEY);
    if (saved === 'true') return true;
    if (saved === 'false') return false;
  } catch {
    // localStorage may be unavailable; default to true.
  }
  return true;
}

function savePref(value: boolean): void {
  try {
    window.localStorage.setItem(PREFS_KEY, String(value));
  } catch {
    // Ignore storage failures; the pref just won't persist.
  }
}

protectZerosEl.checked = loadPref();
protectZerosEl.addEventListener('change', () => savePref(protectZerosEl.checked));

function showStatus(
  title: string,
  hint?: string,
  options: { warn?: boolean; loading?: boolean } = {},
): void {
  statusEl.hidden = false;
  statusEl.classList.toggle('status-warn', Boolean(options.warn));
  statusEl.replaceChildren();

  if (options.loading) {
    const spinner = document.createElement('div');
    spinner.className = 'spinner';
    spinner.setAttribute('aria-hidden', 'true');
    statusEl.appendChild(spinner);
  }

  const titleEl = document.createElement('p');
  titleEl.className = 'status-title';
  titleEl.textContent = title;
  statusEl.appendChild(titleEl);

  if (hint) {
    const hintEl = document.createElement('p');
    hintEl.className = 'status-hint';
    hintEl.textContent = hint;
    statusEl.appendChild(hintEl);
  }
}

function hideStatus(): void {
  statusEl.hidden = true;
  statusEl.replaceChildren();
}

export function isRestrictedUrl(url: string | undefined): boolean {
  if (!url) return true;
  try {
    const parsed = new URL(url);
    if (RESTRICTED_PROTOCOLS.has(parsed.protocol)) return true;
    const host = parsed.hostname.toLowerCase();
    if (
      parsed.protocol === 'https:' &&
      (host === 'chrome.google.com' || host === 'chromewebstore.google.com') &&
      parsed.pathname.startsWith('/webstore')
    ) {
      return true;
    }
    if (host === 'chromewebstore.google.com') return true;
  } catch {
    return true;
  }
  return false;
}

async function copyText(text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    return;
  } catch {
    // Fall back to a temporary textarea for restricted clipboard contexts.
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  try {
    const ok = document.execCommand('copy');
    if (!ok) throw new Error('Copy command was rejected');
  } finally {
    textarea.remove();
  }
}

function downloadCsv(filename: string, csv: string): void {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function scanTab(tabId: number): Promise<ScannedTableSummary[]> {
  await chrome.scripting.executeScript({
    target: { tabId },
    files: ['scanner.js'],
  });
  const results = await chrome.scripting.executeScript({
    target: { tabId },
    func: () => window.__cleanTableApi?.scan() ?? [],
  });
  return (results[0]?.result as ScannedTableSummary[] | undefined) ?? [];
}

async function highlightTab(tabId: number, id: number | null): Promise<void> {
  try {
    await chrome.scripting.executeScript({
      target: { tabId },
      func: (tableId: number | null) => {
        window.__cleanTableApi?.highlight(tableId);
      },
      args: [id],
    });
  } catch {
    // Highlighting is best-effort; the page may have navigated away.
  }
}

async function extractTab(tabId: number, id: number): Promise<string[][]> {
  const results = await chrome.scripting.executeScript({
    target: { tabId },
    func: (tableId: number) => window.__cleanTableApi?.extract(tableId) ?? null,
    args: [id],
  });
  const payload = results[0]?.result as ExtractedTable | null | undefined;
  return payload?.rows ?? [];
}

function flashDone(button: HTMLButtonElement, label: string, duration = 1600): void {
  const original = button.dataset.label ?? button.textContent ?? '';
  button.dataset.label = original;
  button.textContent = label;
  button.classList.add('is-done');
  window.setTimeout(() => {
    button.textContent = original;
    button.classList.remove('is-done');
  }, duration);
}

function renderTables(tabId: number, tables: ScannedTableSummary[]): void {
  listEl.replaceChildren();
  countEl.textContent =
    tables.length === 1
      ? t('tableCountSingle', undefined, '1 table found')
      : t('tableCountPlural', [String(tables.length)], `${tables.length} tables found`);

  if (tables.length === 0) {
    listEl.hidden = true;
    showStatus(
      t('noTablesTitle', undefined, 'No tables found on this page'),
      t('noTablesHint', undefined, 'CleanTable detects HTML <table> and ARIA grid/table elements.'),
    );
    return;
  }

  hideStatus();
  listEl.hidden = false;

  for (const table of tables) {
    const item = document.createElement('li');
    item.className = 'table-card';
    item.dataset.id = String(table.id);

    const top = document.createElement('div');
    top.className = 'card-top';

    const index = document.createElement('span');
    index.className = 'index';
    index.textContent = `#${table.id + 1}`;
    top.appendChild(index);

    const badge = document.createElement('span');
    badge.className = `badge ${table.kind === 'html' ? 'badge-html' : 'badge-grid'}`;
    badge.textContent = table.kind === 'html' ? 'HTML' : 'GRID';
    top.appendChild(badge);

    const dims = document.createElement('span');
    dims.className = 'dims';
    dims.textContent = t(
      'tableDims',
      [String(table.rowCount), String(table.colCount)],
      `${table.rowCount} rows × ${table.colCount} cols`,
    );
    top.appendChild(dims);

    item.appendChild(top);

    const headers = document.createElement('div');
    headers.className = 'headers';
    if (table.previewHeaders.length > 0) {
      headers.textContent = table.previewHeaders.join(' · ');
    } else {
      const placeholder = document.createElement('span');
      placeholder.className = 'no-headers';
      placeholder.textContent = t('noHeaders', undefined, 'No header text');
      headers.appendChild(placeholder);
    }
    headers.title = table.previewHeaders.join(' · ');
    item.appendChild(headers);

    const actions = document.createElement('div');
    actions.className = 'actions';

    const copyLabel = t('copyTsv', undefined, 'Copy TSV');
    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'btn btn-primary';
    copyBtn.textContent = copyLabel;
    copyBtn.dataset.label = copyLabel;
    copyBtn.addEventListener('click', async () => {
      copyBtn.disabled = true;
      try {
        const rows = await extractTab(tabId, table.id);
        if (rows.length === 0) throw new Error('Empty table');
        await copyText(toTsv(rows));
        flashDone(copyBtn, t('copied', undefined, 'Copied!'));
      } catch {
        flashDone(copyBtn, t('copyFailed', undefined, 'Copy failed'), 1800);
      } finally {
        copyBtn.disabled = false;
      }
    });
    actions.appendChild(copyBtn);

    const exportLabel = t('exportCsv', undefined, 'Export CSV');
    const exportBtn = document.createElement('button');
    exportBtn.type = 'button';
    exportBtn.className = 'btn';
    exportBtn.textContent = exportLabel;
    exportBtn.dataset.label = exportLabel;
    exportBtn.addEventListener('click', async () => {
      exportBtn.disabled = true;
      try {
        const rows = await extractTab(tabId, table.id);
        if (rows.length === 0) throw new Error('Empty table');
        const csv = toCsv(rows, { protectLeadingZeros: protectZerosEl.checked });
        downloadCsv(`cleantable-table-${table.id + 1}.csv`, csv);
        flashDone(exportBtn, t('exported', undefined, 'Exported!'));
      } catch {
        flashDone(exportBtn, t('exportFailed', undefined, 'Export failed'), 1800);
      } finally {
        exportBtn.disabled = false;
      }
    });
    actions.appendChild(exportBtn);

    item.appendChild(actions);

    item.addEventListener('mouseenter', () => {
      void highlightTab(tabId, table.id);
    });
    item.addEventListener('mouseleave', () => {
      void highlightTab(tabId, null);
    });

    listEl.appendChild(item);
  }
}

async function init(): Promise<void> {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id || isRestrictedUrl(tab.url)) {
      countEl.textContent = '';
      showStatus(
        t('restrictedTitle', undefined, 'CleanTable cannot run on this page'),
        t(
          'restrictedHint',
          undefined,
          'Browser internal pages and the Chrome Web Store are protected. Open any regular website and click the CleanTable icon again.',
        ),
        { warn: true },
      );
      return;
    }

    showStatus(t('scanningPage', undefined, 'Scanning this page…'), undefined, { loading: true });
    const tables = await scanTab(tab.id);
    renderTables(tab.id, tables);
    try {
      // Keeping this port open lets the content script clear any highlight
      // overlay automatically when the popup closes.
      const port = chrome.tabs.connect(tab.id, { name: 'cleantable-popup' });
      popupPort = port;
      port.onDisconnect.addListener(() => {
        if (popupPort === port) popupPort = null;
      });
    } catch {
      // Optional cleanup channel; hover-out still clears the overlay.
    }
  } catch (error) {
    countEl.textContent = '';
    const message = error instanceof Error ? error.message : '';
    showStatus(
      t('scanErrorTitle', undefined, 'Unable to scan this page'),
      message
        ? t(
            'scanErrorHintWithMsg',
            [message],
            `The page may still be loading or restricts extensions. (${message})`,
          )
        : t(
            'scanErrorHint',
            undefined,
            'The page may still be loading or restricts extensions. Try reloading it and clicking CleanTable again.',
          ),
      { warn: true },
    );
  }
}

void init();
