function byNewest(a, b) {
  if (a.at !== b.at) return a.at < b.at ? 1 : -1;
  if (a._id !== b._id) return a._id < b._id ? 1 : -1;
  return 0;
}

function median(values) {
  const sorted = values.slice().sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) return sorted[mid];
  return Math.round((sorted[mid - 1] + sorted[mid]) / 2);
}

function summarize(docs) {
  const measures = docs.filter((doc) => doc.kind === "measure" && doc.name === "session.create").sort(byNewest);
  if (measures.length === 0) {
    return { name: "session.create", count: 0, lastDurationMs: null, medianDurationMs: null };
  }
  return {
    name: "session.create",
    count: measures.length,
    lastDurationMs: measures[0].durationMs,
    medianDurationMs: median(measures.map((doc) => doc.durationMs)),
  };
}

module.exports = { summarize };
