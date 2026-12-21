/**
 * Utility for exporting tabular JSON rows into a downloadable CSV file (Excel-compatible UTF-8 BOM)
 * and printing a clean report window.
 */
export const exportToCsv = (filename, headers, rows) => {
  if (!Array.isArray(rows) || rows.length === 0) {
    return false;
  }

  const escapeCell = (val) => {
    if (val === null || val === undefined) return '""';
    const str = String(val).replace(/"/g, '""');
    return `"${str}"`;
  };

  const csvLines = [
    headers.map(escapeCell).join(','),
    ...rows.map((row) =>
      (Array.isArray(row) ? row : headers.map((h) => row[h])).map(escapeCell).join(',')
    ),
  ];

  // UTF-8 BOM so Microsoft Excel opens Unicode characters (₹, accents) cleanly
  const blob = new Blob(['\uFEFF' + csvLines.join('\r\n')], {
    type: 'text/csv;charset=utf-8;',
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename.endsWith('.csv') ? filename : `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  return true;
};

export const printReportSection = (title) => {
  const prevTitle = document.title;
  if (title) document.title = title;
  window.print();
  if (title) document.title = prevTitle;
};
