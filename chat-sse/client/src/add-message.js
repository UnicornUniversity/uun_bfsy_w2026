export function addMessage(messages, message) {
  if (messages.some((item) => item.id === message.id)) return messages;
  return [...messages, message].sort((left, right) => left.id - right.id);
}
