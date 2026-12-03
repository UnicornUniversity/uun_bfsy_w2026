export function passLabel(member) {
  if (!member || member.issued === 0) return { count: null, key: "none" };
  return { count: member.remaining, key: "remaining" };
}
