export function guestChoices(free) {
  const last = Math.min(4, Math.max(0, free));
  return Array.from({ length: last + 1 }, (_, index) => index);
}
