import type { ScannedTableSummary, TableKind } from './types';

const MAX_SPAN = 200;
const ARIA_GRID_SELECTOR = '[role="grid"], [role="table"]';
const ARIA_ROW_SELECTOR = '[role="row"]';
const ARIA_CELL_SELECTOR =
  '[role="columnheader"], [role="rowheader"], [role="gridcell"], [role="cell"]';
const CANDIDATE_SELECTOR = `table, ${ARIA_GRID_SELECTOR}`;

interface RawCell {
  text: string;
  colspan: number;
  rowspan: number;
}

function normalizeSpan(raw: string | null): number {
  if (raw == null) return 1;
  const parsed = Number.parseInt(raw.trim(), 10);
  if (!Number.isFinite(parsed) || parsed <= 0) return 1;
  return Math.min(parsed, MAX_SPAN);
}

/** Collapse all whitespace (including newlines/tabs/nbsp) into single spaces. */
export function cleanText(value: string): string {
  return value.replace(/[\s\u00a0]+/g, ' ').trim();
}

/**
 * Extract text from a cell while ignoring nested table / ARIA grid descendants
 * so a nested table never leaks its text into the parent cell.
 */
function cellText(cell: Element): string {
  const parts: string[] = [];
  const walk = (node: Node): void => {
    if (node.nodeType === 3) {
      parts.push(node.nodeValue ?? '');
      return;
    }
    if (node.nodeType !== 1) return;
    const el = node as Element;
    const tag = el.tagName.toLowerCase();
    if (tag === 'table' || tag === 'br') {
      if (tag === 'br') parts.push(' ');
      return;
    }
    const role = el.getAttribute('role');
    if (role === 'grid' || role === 'table') return;
    for (const child of Array.from(el.childNodes)) walk(child);
  };
  for (const child of Array.from(cell.childNodes)) walk(child);
  return cleanText(parts.join(''));
}

function isHidden(el: Element, doc: Document): boolean {
  const view = doc.defaultView;
  let current: Element | null = el;
  while (current) {
    if (current.hasAttribute('hidden')) return true;
    const ariaHidden = current.getAttribute('aria-hidden');
    if (ariaHidden === 'true' && current === el) return true;
    if (view) {
      try {
        const style = view.getComputedStyle(current);
        if (style.display === 'none' || style.visibility === 'hidden') return true;
      } catch {
        // happy-dom or detached node: fall back to inline style below.
      }
    }
    const inline = (current as HTMLElement).style;
    if (inline && (inline.display === 'none' || inline.visibility === 'hidden')) {
      return true;
    }
    current = current.parentElement;
  }
  return false;
}

/** Convert a grid of raw cells (with spans) into a rectangular string matrix. */
function buildMatrix(rawRows: RawCell[][]): string[][] {
  if (rawRows.length === 0) return [];
  const occupied = new Map<number, Set<number>>();
  const matrix: string[][] = [];
  let maxCols = 0;

  const isOccupied = (r: number, c: number): boolean =>
    occupied.get(r)?.has(c) ?? false;
  const occupy = (r: number, c: number): void => {
    let set = occupied.get(r);
    if (!set) {
      set = new Set<number>();
      occupied.set(r, set);
    }
    set.add(c);
  };

  const totalRows = rawRows.length;

  for (let r = 0; r < totalRows; r += 1) {
    const row: string[] = [];
    let c = 0;
    for (const cell of rawRows[r]) {
      while (isOccupied(r, c)) {
        row[c] = '';
        c += 1;
      }
      const colspan = Math.max(1, Math.min(cell.colspan, MAX_SPAN));
      const rowspan = Math.max(1, Math.min(cell.rowspan, MAX_SPAN, totalRows - r));
      row[c] = cell.text;
      for (let dr = 0; dr < rowspan; dr += 1) {
        for (let dc = 0; dc < colspan; dc += 1) {
          if (dr === 0 && dc === 0) continue;
          occupy(r + dr, c + dc);
        }
      }
      c += colspan;
    }
    // Fill any trailing occupied slots (from earlier rowspans) and pad to width.
    const rowWidth = Math.max(c, ...Array.from(occupied.get(r) ?? []).map((x) => x + 1));
    const width = Math.max(rowWidth, row.length);
    for (let i = 0; i < width; i += 1) {
      if (row[i] === undefined) row[i] = '';
    }
    matrix.push(row);
    maxCols = Math.max(maxCols, width);
  }

  if (maxCols === 0) return [];

  return matrix.map((row) => {
    const out = row.slice();
    while (out.length < maxCols) out.push('');
    return out.slice(0, maxCols);
  });
}

function ownRowsOf(table: HTMLTableElement): HTMLTableRowElement[] {
  const rows: HTMLTableRowElement[] = [];
  for (const child of Array.from(table.children)) {
    const tag = child.tagName.toLowerCase();
    if (tag === 'tr') {
      rows.push(child as HTMLTableRowElement);
    } else if (tag === 'thead' || tag === 'tbody' || tag === 'tfoot') {
      for (const row of Array.from(child.children)) {
        if (row.tagName.toLowerCase() === 'tr') {
          rows.push(row as HTMLTableRowElement);
        }
      }
    }
  }
  return rows;
}

function ownCellsOf(row: HTMLTableRowElement): HTMLTableCellElement[] {
  const cells: HTMLTableCellElement[] = [];
  for (const child of Array.from(row.children)) {
    const tag = child.tagName.toLowerCase();
    if (tag === 'td' || tag === 'th') cells.push(child as HTMLTableCellElement);
  }
  return cells;
}

export function extractHtmlTable(tableEl: HTMLTableElement): string[][] {
  const rows = ownRowsOf(tableEl);
  if (rows.length === 0) return [];
  const rawRows: RawCell[][] = rows.map((row) =>
    ownCellsOf(row).map((cell) => ({
      text: cellText(cell),
      colspan: normalizeSpan(cell.getAttribute('colspan')),
      rowspan: normalizeSpan(cell.getAttribute('rowspan')),
    })),
  );
  return buildMatrix(rawRows);
}

function closestRoleAncestor(el: Element, selector: string): Element | null {
  return el.parentElement?.closest(selector) ?? null;
}

export function extractAriaGrid(gridEl: Element): string[][] {
  const rowEls = Array.from(gridEl.querySelectorAll(ARIA_ROW_SELECTOR)).filter(
    (row) => closestRoleAncestor(row, ARIA_GRID_SELECTOR) === gridEl,
  );
  if (rowEls.length === 0) return [];

  const rawRows: RawCell[][] = rowEls.map((row) => {
    const cellEls = Array.from(row.querySelectorAll(ARIA_CELL_SELECTOR)).filter(
      (cell) =>
        cell.closest(ARIA_ROW_SELECTOR) === row &&
        closestRoleAncestor(cell, ARIA_GRID_SELECTOR) === gridEl,
    );
    return cellEls.map((cell) => ({
      text: cellText(cell),
      colspan: normalizeSpan(cell.getAttribute('aria-colspan')),
      rowspan: normalizeSpan(cell.getAttribute('aria-rowspan')),
    }));
  });
  return buildMatrix(rawRows);
}

export interface CollectedTable {
  id: number;
  kind: TableKind;
  element: Element;
  summary: ScannedTableSummary;
}

function summarize(
  id: number,
  kind: TableKind,
  rows: string[][],
): ScannedTableSummary | null {
  if (rows.length === 0) return null;
  const colCount = rows[0]?.length ?? 0;
  if (colCount === 0) return null;
  const hasContent = rows.some((row) => row.some((cell) => cell.length > 0));
  if (!hasContent) return null;

  const firstNonEmptyRow = rows.find((row) => row.some((cell) => cell.length > 0)) ?? [];
  const previewHeaders = firstNonEmptyRow
    .filter((cell) => cell.length > 0)
    .slice(0, 3);

  return {
    id,
    kind,
    rowCount: rows.length,
    colCount,
    previewHeaders,
  };
}

export function collectDocumentTables(doc: Document): CollectedTable[] {
  const candidates = Array.from(doc.querySelectorAll(CANDIDATE_SELECTOR));
  const collected: CollectedTable[] = [];
  let nextId = 0;

  for (const el of candidates) {
    if (isHidden(el, doc)) continue;
    const isHtmlTable = el.tagName.toLowerCase() === 'table';
    // A <table> element owns HTML extraction even if it carries role="grid".
    const kind: TableKind = isHtmlTable ? 'html' : 'grid';
    const rows = isHtmlTable
      ? extractHtmlTable(el as HTMLTableElement)
      : extractAriaGrid(el);
    const summary = summarize(nextId, kind, rows);
    if (!summary) continue;
    collected.push({ id: nextId, kind, element: el, summary });
    nextId += 1;
  }

  return collected;
}

export function scanDocumentTables(doc: Document): ScannedTableSummary[] {
  return collectDocumentTables(doc).map((entry) => entry.summary);
}

export function extractDocumentTable(doc: Document, id: number): string[][] | null {
  const entry = collectDocumentTables(doc).find((candidate) => candidate.id === id);
  if (!entry) return null;
  return entry.kind === 'html'
    ? extractHtmlTable(entry.element as HTMLTableElement)
    : extractAriaGrid(entry.element);
}
