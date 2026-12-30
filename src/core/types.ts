export type TableKind = 'html' | 'grid';

export interface ScannedTableSummary {
  id: number;
  kind: TableKind;
  rowCount: number;
  colCount: number;
  previewHeaders: string[];
}

export interface ExtractedTable {
  id: number;
  kind: TableKind;
  rows: string[][];
}

export interface CleanTableApi {
  scan(): ScannedTableSummary[];
  highlight(id: number | null): void;
  extract(id: number): ExtractedTable | null;
}
