async function request(path, { method = "GET", token, body } = {}) {
  const headers = {};
  if (body !== undefined) headers["content-type"] = "application/json";
  if (token) headers.authorization = "Bearer " + token;

  let response;
  try {
    response = await fetch(path, {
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

export function login(username, password) {
  return request("/api/auth/login", { method: "POST", body: { username, password } });
}

export function logout(token) {
  return request("/api/auth/logout", { method: "POST", token });
}

export function me(token) {
  return request("/api/auth/me", { token });
}

export function listSessions(token, options = {}) {
  const params = new URLSearchParams();
  if (options.past) params.set("past", "true");
  const query = params.toString();
  return request("/api/sessions" + (query ? "?" + query : ""), { token });
}

export function getSession(token, id) {
  return request("/api/sessions/" + encodeURIComponent(id), { token });
}

export function createSessions(token, body) {
  return request("/api/sessions", { method: "POST", token, body });
}

export function deleteSession(token, id) {
  return request("/api/sessions/" + encodeURIComponent(id), { method: "DELETE", token });
}

export function confirmSession(token, id, guestCount) {
  return request("/api/sessions/" + encodeURIComponent(id) + "/confirm", {
    method: "POST",
    token,
    body: { guestCount: guestCount || 0 },
  });
}

export function setGuests(token, id, guestCount) {
  return request("/api/sessions/" + encodeURIComponent(id) + "/guests", {
    method: "POST",
    token,
    body: { guestCount },
  });
}

export function leaveSession(token, id) {
  return request("/api/sessions/" + encodeURIComponent(id) + "/leave", { method: "POST", token });
}

export function loadRoster(token, sessionId) {
  return request("/api/sessions/" + encodeURIComponent(sessionId) + "/roster", { token });
}

export function setAttendance(token, sessionId, userId, going) {
  return request("/api/sessions/" + encodeURIComponent(sessionId) + "/attendance", {
    method: "POST",
    token,
    body: { userId, going },
  });
}

export function listParticipations(token, sessionId) {
  return request("/api/participations?sessionId=" + encodeURIComponent(sessionId), { token });
}

export function deleteParticipation(token, id) {
  return request("/api/participations/" + encodeURIComponent(id), { method: "DELETE", token });
}

export function listTrainers(token) {
  return request("/api/trainers", { token });
}

export function resetDemo(token) {
  return request("/api/admin/reset", { method: "POST", token });
}

export function getPass(token, userId) {
  const path = userId ? "/api/passes/" + encodeURIComponent(userId) : "/api/passes";
  return request(path, { token });
}

export function addPass(token, userId) {
  return request("/api/passes", { method: "POST", token, body: { userId } });
}

export function listUsers(token) {
  return request("/api/users", { token });
}

export function listMembers(token) {
  return request("/api/members", { token });
}

export function listPassEvents(token, userId) {
  return request("/api/passes/" + encodeURIComponent(userId) + "/events", { token });
}

export function revokePass(token, userId) {
  return request("/api/passes/" + encodeURIComponent(userId), { method: "DELETE", token });
}

export function getSettings() {
  return request("/api/settings");
}

export function saveSettings(token, body) {
  return request("/api/settings", { method: "PUT", token, body });
}

export function postLog(token, body) {
  return request("/api/logs", { method: "POST", token, body });
}

export function listLogs(token) {
  return request("/api/logs", { token });
}
