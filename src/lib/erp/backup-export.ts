function escapeCsvCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  const str = typeof value === 'object' ? JSON.stringify(value) : String(value);
  // Prevent CSV formula injection in Excel
  const safeStr = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(safeStr)) {
    return `"${safeStr.replace(/"/g, '""')}"`;
  }
  return safeStr;
}

/**
 * Exports an array of records to an Excel-compatible UTF-8 BOM CSV file.
 */
export function downloadRecordsAsCsv(
  filenameBase: string,
  rows: Array<Record<string, unknown>>
): number {
  if (!Array.isArray(rows) || rows.length === 0) {
    return 0;
  }

  const headerSet = new Set<string>();
  for (const row of rows) {
    Object.keys(row || {}).forEach((k) => headerSet.add(k));
  }
  const headers = Array.from(headerSet);

  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => headers.map((h) => escapeCsvCell(row?.[h])).join(',')),
  ];

  // UTF-8 BOM preserves Bangla script cleanly when opened in Microsoft Excel
  const csvContent = `\uFEFF${lines.join('\r\n')}`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const dateStamp = new Date().toISOString().slice(0, 10);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${filenameBase}_${dateStamp}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);

  return rows.length;
}
