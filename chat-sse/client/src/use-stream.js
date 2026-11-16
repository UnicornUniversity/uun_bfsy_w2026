import { useEffect, useRef, useState } from "react";

const STREAM_URL = "http://127.0.0.1:4090/api/stream";

export function useStream(startAfter, onMessage) {
  const onMessageRef = useRef(onMessage);
  const [status, setStatus] = useState("reconnecting");
  onMessageRef.current = onMessage;

  useEffect(() => {
    if (startAfter === null) return undefined;
    const source = new EventSource(STREAM_URL + "?after=" + startAfter);
    const markOpen = () => setStatus("connected");
    const markWait = () => setStatus("reconnecting");
    source.addEventListener("open", markOpen);
    source.addEventListener("error", markWait);
    source.onmessage = (event) => {
      onMessageRef.current(JSON.parse(event.data));
    };
    return () => {
      source.close();
    };
  }, [startAfter]);

  return status;
}
