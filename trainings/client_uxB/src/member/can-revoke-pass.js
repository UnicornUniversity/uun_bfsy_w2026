export function canRevokePass(member) {
  return Boolean(member) && member.remaining >= 10;
}
