const KEY = "gym-training-uu5-session";

export function readSession(storage) {
  const raw = storage.getItem(KEY);
  if (!raw) return null;
  try {
    const value = JSON.parse(raw);
    if (!value || !value.token || !value.user || !value.user.id) return null;
    return value;
  } catch {
    return null;
  }
}

export function writeSession(storage, session) {
  if (!session) storage.removeItem(KEY);
  else storage.setItem(KEY, JSON.stringify(session));
}
