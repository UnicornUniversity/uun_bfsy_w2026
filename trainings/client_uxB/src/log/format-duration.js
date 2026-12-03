export function formatDuration(ms, locale) {
  if (ms < 1000) return ms + " ms";
  const seconds = ms / 1000;
  return seconds.toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + " s";
}
