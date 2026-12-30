import { describe, expect, it } from 'vitest';
import {
  cleanText,
  extractAriaGrid,
  extractHtmlTable,
  scanDocumentTables,
} from '../src/core/extract';

function mount(html: string): HTMLElement {
  document.body.innerHTML = html;
  return document.body;
}

describe('cleanText', () => {
  it('collapses whitespace and newlines into single spaces', () => {
    expect(cleanText('  A\n\t  B\r\nC  ')).toBe('A B C');
    expect(cleanText('Hello\u00a0World')).toBe('Hello World');
  });
});

describe('extractHtmlTable', () => {
  it('extracts a simple table with thead/tbody and cleans cell text', () => {
    mount(`
      <table id="t">
        <thead>
          <tr><th> Name </th><th>Price</th><th>Note</th></tr>
        </thead>
        <tbody>
          <tr><td>  Apple  </td><td>$1.20</td><td>Fresh\n  fruit</td></tr>
          <tr><td>Banana</td><td>$0.50</td><td>  </td></tr>
        </tbody>
      </table>
    `);
    const rows = extractHtmlTable(document.getElementById('t') as HTMLTableElement);
    expect(rows).toEqual([
      ['Name', 'Price', 'Note'],
      ['Apple', '$1.20', 'Fresh fruit'],
      ['Banana', '$0.50', ''],
    ]);
  });

  it('expands colspan and rowspan while keeping matrix alignment', () => {
    mount(`
      <table id="t">
        <tr><th colspan="2">Group</th><th>C</th></tr>
        <tr><td rowspan="2">A</td><td>B1</td><td>C1</td></tr>
        <tr><td>B2</td><td>C2</td></tr>
      </table>
    `);
    const rows = extractHtmlTable(document.getElementById('t') as HTMLTableElement);
    expect(rows).toEqual([
      ['Group', '', 'C'],
      ['A', 'B1', 'C1'],
      ['', 'B2', 'C2'],
    ]);
  });

  it('pads short rows to the widest row', () => {
    mount(`
      <table id="t">
        <tr><td>A</td><td>B</td><td>C</td></tr>
        <tr><td>1</td></tr>
      </table>
    `);
    const rows = extractHtmlTable(document.getElementById('t') as HTMLTableElement);
    expect(rows).toEqual([
      ['A', 'B', 'C'],
      ['1', '', ''],
    ]);
  });

  it('treats colspan/rowspan 0 and negative values as 1', () => {
    mount(`
      <table id="t">
        <tr><td colspan="0">A</td><td colspan="-3">B</td><td rowspan="0">C</td></tr>
        <tr><td>1</td><td>2</td><td>3</td></tr>
      </table>
    `);
    const rows = extractHtmlTable(document.getElementById('t') as HTMLTableElement);
    expect(rows).toEqual([
      ['A', 'B', 'C'],
      ['1', '2', '3'],
    ]);
  });

  it('clamps oversized spans to a safe upper bound without hanging', () => {
    mount(`
      <table id="t">
        <tr><td colspan="9999" rowspan="9999">Giant</td></tr>
        <tr><td>x</td></tr>
      </table>
    `);
    const rows = extractHtmlTable(document.getElementById('t') as HTMLTableElement);
    expect(rows.length).toBe(2);
    // The giant cell covers columns 0..199 in both rows, so "x" lands at 200.
    expect(rows[0].length).toBe(201);
    expect(rows[0][0]).toBe('Giant');
    expect(rows[1].length).toBe(201);
    expect(rows[1][0]).toBe('');
    expect(rows[1][200]).toBe('x');
  });

  it('ignores nested tables so their cells never pollute the parent table', () => {
    mount(`
      <table id="outer">
        <tr><th>Name</th><th>Details</th></tr>
        <tr>
          <td>Widget</td>
          <td>
            In stock
            <table id="inner">
              <tr><td>Inner A</td><td>Inner B</td></tr>
              <tr><td>Inner C</td><td>Inner D</td></tr>
            </table>
          </td>
        </tr>
      </table>
    `);
    const outer = extractHtmlTable(document.getElementById('outer') as HTMLTableElement);
    expect(outer).toEqual([
      ['Name', 'Details'],
      ['Widget', 'In stock'],
    ]);
    const inner = extractHtmlTable(document.getElementById('inner') as HTMLTableElement);
    expect(inner).toEqual([
      ['Inner A', 'Inner B'],
      ['Inner C', 'Inner D'],
    ]);
  });

  it('returns an empty matrix for an empty table or a table without cells', () => {
    mount('<table id="empty"></table><table id="rows"><tr></tr><tr></tr></table>');
    expect(extractHtmlTable(document.getElementById('empty') as HTMLTableElement)).toEqual([]);
    expect(extractHtmlTable(document.getElementById('rows') as HTMLTableElement)).toEqual([]);
  });

  it('keeps ragged colspans aligned when later rows extend further right', () => {
    mount(`
      <table id="t">
        <tr><td rowspan="2">A</td></tr>
        <tr><td>B</td><td>C</td></tr>
      </table>
    `);
    const rows = extractHtmlTable(document.getElementById('t') as HTMLTableElement);
    expect(rows).toEqual([
      ['A', '', ''],
      ['', 'B', 'C'],
    ]);
  });
});

describe('extractAriaGrid', () => {
  it('extracts ARIA grid rows and cells including headers', () => {
    mount(`
      <div id="grid" role="grid">
        <div role="row">
          <div role="columnheader">Name</div>
          <div role="columnheader">Email</div>
        </div>
        <div role="row">
          <div role="rowheader">Alice</div>
          <div role="gridcell">alice@example.com</div>
        </div>
        <div role="row">
          <div role="cell">Bob</div>
          <div role="cell">  bob@example.com </div>
        </div>
      </div>
    `);
    const rows = extractAriaGrid(document.getElementById('grid') as Element);
    expect(rows).toEqual([
      ['Name', 'Email'],
      ['Alice', 'alice@example.com'],
      ['Bob', 'bob@example.com'],
    ]);
  });

  it('supports role="table" with rowgroup wrappers', () => {
    mount(`
      <div id="tbl" role="table">
        <div role="rowgroup">
          <div role="row"><div role="columnheader">A</div><div role="columnheader">B</div></div>
        </div>
        <div role="rowgroup">
          <div role="row"><div role="cell">1</div><div role="cell">2</div></div>
        </div>
      </div>
    `);
    const rows = extractAriaGrid(document.getElementById('tbl') as Element);
    expect(rows).toEqual([
      ['A', 'B'],
      ['1', '2'],
    ]);
  });

  it('does not let a nested ARIA grid pollute the outer grid rows or cells', () => {
    mount(`
      <div id="outer" role="grid">
        <div role="row"><div role="gridcell">Outer 1</div><div role="gridcell">Outer 2</div></div>
        <div role="row">
          <div role="gridcell">
            Outer 3
            <div id="inner" role="grid">
              <div role="row"><div role="gridcell">Inner 1</div><div role="gridcell">Inner 2</div></div>
            </div>
          </div>
        </div>
      </div>
    `);
    expect(extractAriaGrid(document.getElementById('outer') as Element)).toEqual([
      ['Outer 1', 'Outer 2'],
      ['Outer 3', ''],
    ]);
    expect(extractAriaGrid(document.getElementById('inner') as Element)).toEqual([
      ['Inner 1', 'Inner 2'],
    ]);
  });

  it('expands aria-colspan/aria-rowspan safely', () => {
    mount(`
      <div id="grid" role="grid">
        <div role="row"><div role="columnheader" aria-colspan="2">Group</div></div>
        <div role="row"><div role="gridcell" aria-rowspan="2">A</div><div role="gridcell">B</div></div>
        <div role="row"><div role="gridcell">C</div></div>
      </div>
    `);
    expect(extractAriaGrid(document.getElementById('grid') as Element)).toEqual([
      ['Group', ''],
      ['A', 'B'],
      ['', 'C'],
    ]);
  });

  it('returns an empty matrix when there are no rows', () => {
    mount('<div id="grid" role="grid"></div>');
    expect(extractAriaGrid(document.getElementById('grid') as Element)).toEqual([]);
  });
});

describe('scanDocumentTables', () => {
  it('scans HTML tables and ARIA grids with numeric ids and preview headers', () => {
    mount(`
      <table>
        <tr><th>Name</th><th>Email</th><th>Phone</th><th>City</th></tr>
        <tr><td>Alice</td><td>a@example.com</td><td>123</td><td>NYC</td></tr>
      </table>
      <div role="grid">
        <div role="row"><div role="columnheader">SKU</div><div role="columnheader">Qty</div></div>
        <div role="row"><div role="gridcell">A1</div><div role="gridcell">3</div></div>
      </div>
    `);
    const tables = scanDocumentTables(document);
    expect(tables).toHaveLength(2);
    expect(tables[0]).toEqual({
      id: 0,
      kind: 'html',
      rowCount: 2,
      colCount: 4,
      previewHeaders: ['Name', 'Email', 'Phone'],
    });
    expect(tables[1]).toEqual({
      id: 1,
      kind: 'grid',
      rowCount: 2,
      colCount: 2,
      previewHeaders: ['SKU', 'Qty'],
    });
  });

  it('skips hidden tables (display none, visibility hidden, hidden attribute, hidden ancestor)', () => {
    mount(`
      <table style="display:none"><tr><td>display none</td></tr></table>
      <table style="visibility:hidden"><tr><td>invisible</td></tr></table>
      <table hidden><tr><td>hidden attr</td></tr></table>
      <div style="display:none"><table><tr><td>nested hidden</td></tr></table></div>
      <table><tr><td>Visible</td></tr></table>
    `);
    const tables = scanDocumentTables(document);
    expect(tables).toHaveLength(1);
    expect(tables[0].previewHeaders).toEqual(['Visible']);
  });

  it('skips empty tables, all-blank tables and empty ARIA grids', () => {
    mount(`
      <table></table>
      <table><tr></tr></table>
      <table><tr><td>  </td><td></td></tr></table>
      <div role="grid"><div role="row"></div></div>
      <div role="grid"><div role="row"><div role="gridcell">  </div></div></div>
      <table><tr><td>Real</td></tr></table>
    `);
    const tables = scanDocumentTables(document);
    expect(tables).toHaveLength(1);
    expect(tables[0].kind).toBe('html');
    expect(tables[0].previewHeaders).toEqual(['Real']);
  });

  it('treats a <table role="grid"> as one HTML table without double counting', () => {
    mount(`
      <table role="grid">
        <tr><th role="columnheader">ID</th></tr>
        <tr><td role="gridcell">1</td></tr>
      </table>
    `);
    const tables = scanDocumentTables(document);
    expect(tables).toHaveLength(1);
    expect(tables[0].kind).toBe('html');
    expect(tables[0].rowCount).toBe(2);
  });

  it('scans nested tables separately while excluding inner cells from the outer table', () => {
    mount(`
      <table id="outer">
        <tr><td>Outer</td></tr>
        <tr><td><table><tr><td>Inner</td></tr></table></td></tr>
      </table>
    `);
    const tables = scanDocumentTables(document);
    expect(tables).toHaveLength(2);
    expect(tables[0].rowCount).toBe(2);
    expect(tables[0].colCount).toBe(1);
    expect(tables[1].rowCount).toBe(1);
  });

  it('returns an empty list when the document has no tables', () => {
    mount('<p>No tables here</p>');
    expect(scanDocumentTables(document)).toEqual([]);
  });
});
