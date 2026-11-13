export function replaceRow(rows, updated) {
  if (!rows || !updated) return rows;
  return rows.map((row) => (row.id === updated.id ? updated : row));
}
