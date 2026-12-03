export const Member = {
  Keys: { NAME: "name", REMAINING: "remaining", ACTIONS: "actions" },
};

export function canRevokePass(member) {
  return Boolean(member) && member.remaining >= 10;
}
