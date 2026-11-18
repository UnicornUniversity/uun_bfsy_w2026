import { useEffect, useRef, useState } from "react";

const STREAM_URL = "ws://127.0.0.1:4091/api/stream";

export function useStream(startAfter, seenId, onMessage) {
  const onMessageRef = useRef(onMessage);
  const seenRef = useRef(0);
  const [status, setStatus] = useState("reconnecting");
  onMessageRef.current = onMessage;
  seenRef.current = seenId ?? 0;

  useEffect(() => {
    if (startAfter === null) return undefined;
    let socket;
    let timer;
    let delay = 1000;
    let stopped = false;

    const connect = () => {
      socket = new WebSocket(STREAM_URL + "?after=" + seenRef.current);
      socket.addEventListener("open", () => {
        delay = 1000;
        setStatus("connected");
      });
      socket.addEventListener("message", (event) => {
        const payload = JSON.parse(event.data);
        if (!payload || payload.type !== "message" || !payload.message) return;
        if (payload.message.id > seenRef.current) seenRef.current = payload.message.id;
        onMessageRef.current(payload.message);
      });
      socket.addEventListener("close", () => {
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
      socket.close();
    };
  }, [startAfter]);

  return status;
}
