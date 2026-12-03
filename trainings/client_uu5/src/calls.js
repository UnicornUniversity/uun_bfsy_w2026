export async function request(path, { method = "GET", token, body } = {}, fetchImpl = globalThis.fetch) {
  const headers = {};
  if (body !== undefined) headers["content-type"] = "application/json";
  if (token) headers.authorization = "Bearer " + token;

  let response;
  try {
    response = await fetchImpl(path, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    const error = new Error("The server is not running.");
    error.status = 0;
    error.code = "network";
    throw error;
  }

  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }
  if (!response.ok) {
    const error = new Error(data && data.message ? data.message : "The request failed.");
    error.status = response.status;
    error.code = (data && data.error) || (response.status >= 500 ? "network" : "failed");
    throw error;
  }
  return data;
}

export function isUnauthorized(error) {
  return Boolean(error) && error.status === 401;
}

export function login(username, password, fetchImpl) {
  return request("/api/auth/login", { method: "POST", body: { username, password } }, fetchImpl);
}

export function logout(token, fetchImpl) {
  return request("/api/auth/logout", { method: "POST", token }, fetchImpl);
}

export function me(token, fetchImpl) {
  return request("/api/auth/me", { token }, fetchImpl);
}

export function listSessions(token, options = {}, fetchImpl) {
  const params = new URLSearchParams();
  if (options.past) params.set("past", "true");
  const query = params.toString();
  return request("/api/sessions" + (query ? "?" + query : ""), { token }, fetchImpl);
}

export function getSession(token, id, fetchImpl) {
  return request("/api/sessions/" + encodeURIComponent(id), { token }, fetchImpl);
}

export function createSessions(token, body, fetchImpl) {
  return request("/api/sessions", { method: "POST", token, body }, fetchImpl);
}

export function deleteSession(token, id, fetchImpl) {
  return request("/api/sessions/" + encodeURIComponent(id), { method: "DELETE", token }, fetchImpl);
}

export function confirmSession(token, id, guestCount, fetchImpl) {
  return request("/api/sessions/" + encodeURIComponent(id) + "/confirm", {
    method: "POST",
    token,
    body: { guestCount: guestCount || 0 },
  }, fetchImpl);
}

export function setGuests(token, id, guestCount, fetchImpl) {
  return request("/api/sessions/" + encodeURIComponent(id) + "/guests", {
    method: "POST",
    token,
    body: { guestCount },
  }, fetchImpl);
}

export function leaveSession(token, id, fetchImpl) {
  return request("/api/sessions/" + encodeURIComponent(id) + "/leave", { method: "POST", token }, fetchImpl);
}

export function listParticipations(token, sessionId, fetchImpl) {
  return request("/api/participations?sessionId=" + encodeURIComponent(sessionId), { token }, fetchImpl);
}

export function loadRoster(token, sessionId, fetchImpl) {
  return request("/api/sessions/" + encodeURIComponent(sessionId) + "/roster", { token }, fetchImpl);
}

export function setAttendance(token, sessionId, userId, going, fetchImpl) {
  return request("/api/sessions/" + encodeURIComponent(sessionId) + "/attendance", {
    method: "POST",
    token,
    body: { userId, going },
  }, fetchImpl);
}

export function deleteParticipation(token, id, fetchImpl) {
  return request("/api/participations/" + encodeURIComponent(id), { method: "DELETE", token }, fetchImpl);
}

export function listTrainers(token, fetchImpl) {
  return request("/api/trainers", { token }, fetchImpl);
}

export function resetDemo(token, fetchImpl) {
  return request("/api/admin/reset", { method: "POST", token }, fetchImpl);
}

export function getPass(token, userId, fetchImpl) {
  const path = userId ? "/api/passes/" + encodeURIComponent(userId) : "/api/passes";
  return request(path, { token }, fetchImpl);
}

export function addPass(token, userId, fetchImpl) {
  return request("/api/passes", { method: "POST", token, body: { userId } }, fetchImpl);
}

export function listUsers(token, fetchImpl) {
  return request("/api/users", { token }, fetchImpl);
}

export function listMembers(token, fetchImpl) {
  return request("/api/members", { token }, fetchImpl);
}

export function listPassEvents(token, userId, fetchImpl) {
  return request("/api/passes/" + encodeURIComponent(userId) + "/events", { token }, fetchImpl);
}

export function revokePass(token, userId, fetchImpl) {
  return request("/api/passes/" + encodeURIComponent(userId), { method: "DELETE", token }, fetchImpl);
}
