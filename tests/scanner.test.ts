import { beforeEach, describe, expect, it, vi } from 'vitest';

describe('content scanner API', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    document.documentElement.querySelectorAll('[id="__cleantable_highlight_overlay__"]').forEach((el) => el.remove());
    delete window.__cleanTableApi;
    vi.resetModules();
  });

  it('mounts once and supports scan, extract and highlight overlay lifecycle', async () => {
    await import('../src/content/scanner');
    const api = window.__cleanTableApi;
    expect(api).toBeDefined();

    // Re-importing must be idempotent and keep the same API object.
    await import('../src/content/scanner');
    expect(window.__cleanTableApi).toBe(api);

    document.body.innerHTML = `
      <table>
        <tr><th>Code</th><th>Name</th></tr>
        <tr><td>007</td><td>Bond</td></tr>
      </table>
    `;

    const tables = api!.scan();
    expect(tables).toHaveLength(1);
    expect(tables[0].previewHeaders).toEqual(['Code', 'Name']);

    const extracted = api!.extract(0);
    expect(extracted?.rows).toEqual([
      ['Code', 'Name'],
      ['007', 'Bond'],
    ]);
    expect(api!.extract(99)).toBeNull();

    api!.highlight(0);
    const overlays = document.querySelectorAll('[id="__cleantable_highlight_overlay__"]');
    expect(overlays).toHaveLength(1);
    const overlay = overlays[0] as HTMLDivElement;
    expect(overlay.style.position).toBe('fixed');
    expect(overlay.style.pointerEvents).toBe('none');
    expect(overlay.style.zIndex).toBe('2147483647');
    expect(document.querySelector('table')?.getAttribute('style')).toBeNull();

    api!.highlight(null);
    expect(document.querySelectorAll('[id="__cleantable_highlight_overlay__"]')).toHaveLength(0);

    // Highlighting an unknown id clears any overlay.
    api!.highlight(0);
    api!.highlight(42);
    expect(document.querySelectorAll('[id="__cleantable_highlight_overlay__"]')).toHaveLength(0);
  });
});
