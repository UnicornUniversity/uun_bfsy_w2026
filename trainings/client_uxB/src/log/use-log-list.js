import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { listLogs } from "../api.js";
import { useAuth } from "../auth/use-auth.js";
import { beginReload, failReload, finishReload } from "../ui/async-view.js";

export const LogListContext = createContext(null);

export function useLogList() {
  const value = useContext(LogListContext);
  if (!value) throw new Error("useLogList must be used inside LogList.");
  return value;
}

export function useLogListState() {
  const { session, clear } = useAuth();
  const token = session && session.token;
  const [snapshot, setSnapshot] = useState({ state: "pending", data: null, error: null });

  const reload = useCallback(async () => {
    if (!token) return;
    setSnapshot((current) => beginReload(current));
    try {
      setSnapshot(finishReload(await listLogs(token)));
    } catch (error) {
      if (error.status === 401) {
        clear();
        return;
      }
      setSnapshot((current) => failReload(current, error));
    }
  }, [token, clear]);

  useEffect(() => {
    reload();
  }, [reload]);

  const handlerMap = useMemo(() => ({ reload }), [reload]);
  return { state: snapshot.state, data: snapshot.data, error: snapshot.error, handlerMap };
}
