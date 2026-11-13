export function asyncView(state, data) {
  if (data == null && state === "pending") return "pending";
  if (data == null && state === "error") return "error";
  if (state === "pending") return "stale-pending";
  if (state === "error") return "stale-error";
  return "ready";
}

export function beginReload(current) {
  return { state: "pending", data: current.data, error: current.error };
}

export function finishReload(data) {
  return { state: "ready", data, error: null };
}

export function failReload(current, error) {
  return { state: "error", data: current.data, error };
}
