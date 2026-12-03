export function sessionOf(data) {
  if (data && data.data && data.data.id) return data.data;
  return data;
}
