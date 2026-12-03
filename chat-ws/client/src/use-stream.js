import { useEffect, useRef, useState } from "react";

const STREAM_URL = "ws://127.0.0.1:4091/api/stream";

export function useStream(startAfter, seenId, onMessage) {
  const onMessageRef = useRef(onMessage);
  const seenRef = useRef(0);
  const socketRef = useRef(null);
  const pendingRef = useRef(null);
  const [status, setStatus] = useState("reconnecting");
  onMessageRef.current = onMessage;
  seenRef.current = seenId ?? 0;

  useEffect(() => {
    if (startAfter === null) return undefined;
    let socket;
    let timer;
    let delay = 1000;
    let stopped = false;

    const failPending = () => {
      const pending = pendingRef.current;
      if (!pending) return;
      pendingRef.current = null;
      pending.reject(new Error("The message could not be sent."));
    };

    const connect = () => {
      socket = new WebSocket(STREAM_URL + "?after=" + seenRef.current);
      socket.addEventListener("open", () => {
        socketRef.current = socket;
        delay = 1000;
        setStatus("connected");
      });
      socket.addEventListener("message", (event) => {
        const payload = JSON.parse(event.data);
        if (payload && payload.type === "error") {
          failPending();
          return;
        }
        if (!payload || payload.type !== "message" || !payload.message) return;
        if (payload.message.id > seenRef.current) seenRef.current = payload.message.id;
        onMessageRef.current(payload.message);
        const pending = pendingRef.current;
        if (
          pending &&
          payload.message.author === pending.author &&
          payload.message.text === pending.text
        ) {
          pendingRef.current = null;
          pending.resolve(payload.message);
        }
      });
      socket.addEventListener("close", () => {
        if (socketRef.current === socket) socketRef.current = null;
        failPending();
        if (stopped) return;
        setStatus("reconnecting");
        timer = setTimeout(connect, delay);
        delay = Math.min(delay * 2, 8000);
      });
    };

    connect();
    return () => {
      stopped = true;
      clearTimeout(timer);
      failPending();
      socket.close();
    };
  }, [startAfter]);

  function send(author, text) {
    const socket = socketRef.current;
    const trimmed = text.trim();
    if (!socket || socket.readyState !== WebSocket.OPEN) {
      return Promise.reject(new Error("The message could not be sent."));
    }
    return new Promise((resolve, reject) => {
      pendingRef.current = { author, text: trimmed, resolve, reject };
      socket.send(JSON.stringify({ type: "message", author, text: trimmed }));
    });
  }

  return { status, send };
}
