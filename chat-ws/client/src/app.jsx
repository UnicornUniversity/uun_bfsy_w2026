import { useCallback, useEffect, useState } from "react";
import { addMessage } from "./add-message.js";
import { createMessage, loadRoom } from "./api.js";
import { useStream } from "./use-stream.js";

const STORAGE_KEY = "chat-ws-user";

function storedAuthor(users) {
  const saved = localStorage.getItem(STORAGE_KEY);
  return users.includes(saved) ? saved : "";
}

export function App() {
  const [phase, setPhase] = useState("loading");
  const [users, setUsers] = useState([]);
  const [messages, setMessages] = useState([]);
  const [startAfter, setStartAfter] = useState(null);
  const [author, setAuthor] = useState("");
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");

  const load = useCallback(async () => {
    setPhase("loading");
    setSendError("");
    try {
      const room = await loadRoom();
      setUsers(room.users);
      setMessages(room.messages);
      setAuthor(storedAuthor(room.users));
      const last = room.messages.at(-1);
      setStartAfter(last ? last.id : 0);
      setPhase("ready");
    } catch {
      setPhase("error");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const onMessage = useCallback((message) => {
    setMessages((current) => addMessage(current, message));
  }, []);

  const seenId = messages.length === 0 ? (startAfter ?? 0) : messages[messages.length - 1].id;
  const status = useStream(phase === "ready" ? startAfter : null, seenId, onMessage);

  async function submit(event) {
    event.preventDefault();
    const text = draft.trim();
    if (!author || !text || sending) return;
    setSending(true);
    setSendError("");
    try {
      const saved = await createMessage(author, text);
      setMessages((current) => addMessage(current, saved));
      setDraft("");
    } catch {
      setSendError("Zprávu se nepodařilo odeslat.");
    } finally {
      setSending(false);
    }
  }

  return (
    <main className="room">
      <header className="room-header">
        <h1>Chat — WebSocket</h1>
        {phase === "ready" ? (
          <p className="status" aria-live="polite">
            {status === "connected" ? "Připojeno" : "Obnovuji spojení"}
          </p>
        ) : null}
        {phase === "ready" ? (
          <label className="author">
            Jméno
            <select
              value={author}
              onChange={(event) => {
                const next = event.target.value;
                setAuthor(next);
                if (next) localStorage.setItem(STORAGE_KEY, next);
                else localStorage.removeItem(STORAGE_KEY);
              }}
            >
              <option value="">Vyber jméno</option>
              {users.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </label>
        ) : null}
      </header>
      {phase === "loading" ? <p>Načítám zprávy.</p> : null}
      {phase === "error" ? (
        <div>
          <p>Server neběží.</p>
          <button type="button" onClick={load}>
            Znovu
          </button>
        </div>
      ) : null}
      {phase === "ready" ? (
        <>
          <ol className="messages" aria-live="polite">
            {messages.length === 0 ? <li className="empty">Zatím tu nic není.</li> : null}
            {messages.map((message) => (
              <li key={message.id} className={message.author === author ? "mine" : "theirs"}>
                <span className="who">{message.author}</span>
                <time dateTime={message.createdAt}>
                  {new Date(message.createdAt).toLocaleTimeString("cs-CZ", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </time>
                <p>{message.text}</p>
              </li>
            ))}
          </ol>
          <form onSubmit={submit}>
            <label>
              Zpráva
              <input value={draft} onChange={(event) => setDraft(event.target.value)} />
            </label>
            <button type="submit" disabled={!author || draft.trim() === "" || sending}>
              Odeslat
            </button>
            {sendError ? <p role="alert">{sendError}</p> : null}
          </form>
        </>
      ) : null}
    </main>
  );
}
