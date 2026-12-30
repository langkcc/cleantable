export interface CsvOptions {
  bom?: boolean;
  protectLeadingZeros?: boolean;
}

const UTF8_BOM = '\uFEFF';

function needsTextProtection(value: string): boolean {
  return /^0\d+$/.test(value) || /^\d{12,}$/.test(value);
}

function escapeCsvField(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function formatCsvCell(value: string, protectLeadingZeros: boolean): string {
  if (protectLeadingZeros && needsTextProtection(value)) {
    // Excel text formula: pure digits need no RFC 4180 quoting.
    return `="${value}"`;
  }
  return escapeCsvField(value);
}

/** Serialize rows to RFC 4180 CSV with CRLF line endings. */
export function toCsv(rows: string[][], opts: CsvOptions = {}): string {
  if (rows.length === 0) return '';
  const bom = opts.bom ?? true;
  const protectLeadingZeros = opts.protectLeadingZeros ?? true;
  const body = rows
    .map((row) =>
      row.map((cell) => formatCsvCell(cell ?? '', protectLeadingZeros)).join(','),
    )
    .join('\r\n');
  return bom ? `${UTF8_BOM}${body}` : body;
}

function sanitizeTsvCell(value: string): string {
  return value.replace(/[\t\r\n]+/g, ' ');
}

/** Serialize rows to TSV (tabs between cells, LF between rows, no BOM). */
export function toTsv(rows: string[][]): string {
  return rows.map((row) => row.map((cell) => sanitizeTsvCell(cell ?? '')).join('\t')).join('\n');
}
