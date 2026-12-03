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
