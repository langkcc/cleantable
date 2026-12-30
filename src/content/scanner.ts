import {
  collectDocumentTables,
  extractAriaGrid,
  extractHtmlTable,
  type CollectedTable,
} from '../core/extract';
import type { CleanTableApi, ExtractedTable, ScannedTableSummary } from '../core/types';

const OVERLAY_ID = '__cleantable_highlight_overlay__';

let cachedTables: CollectedTable[] = [];
let overlayEl: HTMLDivElement | null = null;
let highlightedEl: Element | null = null;
let rafId: number | null = null;
let scrollBound = false;

function ensureOverlay(): HTMLDivElement {
  if (overlayEl && overlayEl.isConnected) return overlayEl;
  const el = document.createElement('div');
  el.id = OVERLAY_ID;
  el.setAttribute('aria-hidden', 'true');
  el.style.position = 'fixed';
  el.style.top = '0';
  el.style.left = '0';
  el.style.pointerEvents = 'none';
  el.style.zIndex = '2147483647';
  el.style.boxSizing = 'border-box';
  el.style.border = '2px solid #0d9488';
  el.style.borderRadius = '4px';
  el.style.background = 'rgba(13, 148, 136, 0.12)';
  el.style.boxShadow = '0 0 0 2px rgba(13, 148, 136, 0.18)';
  el.style.margin = '0';
  el.style.padding = '0';
  document.documentElement.appendChild(el);
  overlayEl = el;
  return el;
}

function positionOverlay(): void {
  if (!overlayEl || !highlightedEl) return;
  const rect = highlightedEl.getBoundingClientRect();
  overlayEl.style.width = `${Math.max(0, rect.width)}px`;
  overlayEl.style.height = `${Math.max(0, rect.height)}px`;
  overlayEl.style.transform = `translate(${rect.left}px, ${rect.top}px)`;
}

function handleViewportChange(): void {
  if (!highlightedEl) return;
  if (rafId !== null) cancelAnimationFrame(rafId);
  rafId = requestAnimationFrame(() => {
    rafId = null;
    positionOverlay();
  });
}

function bindViewportListeners(): void {
  if (scrollBound) return;
  scrollBound = true;
  window.addEventListener('scroll', handleViewportChange, true);
  window.addEventListener('resize', handleViewportChange, true);
}

function unbindViewportListeners(): void {
  if (!scrollBound) return;
  scrollBound = false;
  window.removeEventListener('scroll', handleViewportChange, true);
  window.removeEventListener('resize', handleViewportChange, true);
}

function clearHighlight(): void {
  highlightedEl = null;
  unbindViewportListeners();
  if (rafId !== null) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
  if (overlayEl) {
    overlayEl.remove();
    overlayEl = null;
  }
}

function refreshTables(): CollectedTable[] {
  cachedTables = collectDocumentTables(document);
  return cachedTables;
}

function resolveTable(id: number): CollectedTable | null {
  let entry = cachedTables.find((candidate) => candidate.id === id) ?? null;
  if (entry && !entry.element.isConnected) {
    refreshTables();
    entry = cachedTables.find((candidate) => candidate.id === id) ?? null;
  }
  if (!entry) {
    refreshTables();
    entry = cachedTables.find((candidate) => candidate.id === id) ?? null;
  }
  return entry;
}

function highlight(id: number | null): void {
  if (id === null) {
    clearHighlight();
    return;
  }
  const entry = resolveTable(id);
  if (!entry) {
    clearHighlight();
    return;
  }
  clearHighlight();
  highlightedEl = entry.element;
  ensureOverlay();
  positionOverlay();
  try {
    entry.element.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  } catch {
    entry.element.scrollIntoView();
  }
  bindViewportListeners();
  handleViewportChange();
}

function extract(id: number): ExtractedTable | null {
  const entry = resolveTable(id);
  if (!entry) return null;
  const rows =
    entry.kind === 'html'
      ? extractHtmlTable(entry.element as HTMLTableElement)
      : extractAriaGrid(entry.element);
  return { id: entry.id, kind: entry.kind, rows };
}

function scan(): ScannedTableSummary[] {
  return refreshTables().map((entry) => entry.summary);
}

function mount(): void {
  if (window.__cleanTableApi) return;
  const api: CleanTableApi = { scan, highlight, extract };
  window.__cleanTableApi = api;
  // Clean up overlay if the page navigates or the popup goes away.
  window.addEventListener('pagehide', () => clearHighlight());
  if (typeof chrome !== 'undefined' && chrome.runtime?.onConnect) {
    chrome.runtime.onConnect.addListener((port) => {
      if (port.name !== 'cleantable-popup') return;
      port.onDisconnect.addListener(() => clearHighlight());
    });
  }
}

mount();
