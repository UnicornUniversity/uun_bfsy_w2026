function dayKey(iso) {
  const date = new Date(iso);
  return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0") + "-" + String(date.getDate()).padStart(2, "0");
}

export function groupByDay(rows) {
  const groups = [];
  for (const row of rows) {
    const key = dayKey(row.start);
    const last = groups[groups.length - 1];
    if (last && last.key === key) last.rows.push(row);
    else groups.push({ key, start: row.start, rows: [row] });
  }
  return groups;
}
