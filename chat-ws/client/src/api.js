export async function loadRoom() {
  const [usersResponse, messagesResponse] = await Promise.all([
    fetch("/api/users"),
    fetch("/api/messages"),
  ]);
  if (!usersResponse.ok || !messagesResponse.ok) {
    throw new Error("The server is not running.");
  }
  return {
    users: await usersResponse.json(),
    messages: await messagesResponse.json(),
  };
}

export async function createMessage(author, text) {
  const response = await fetch("/api/messages", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ author, text }),
  });
  if (!response.ok) throw new Error("The message could not be sent.");
  return response.json();
}
