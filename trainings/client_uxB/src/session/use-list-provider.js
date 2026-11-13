import { useCallback, useEffect, useMemo, useState } from "react";
import { listSessions } from "../api.js";
import { useAuth } from "../auth/use-auth.js";
import { beginReload, failReload, finishReload } from "../ui/async-view.js";

export function useListProvider() {
  const { session, clear } = useAuth();
  const token = session && session.token;
  const [snapshot, setSnapshot] = useState({ state: "pending", data: null, error: null });
  const [scope, setScope] = useState("all");
  const past = scope === "past";

  const reload = useCallback(async () => {
    if (!token) return;
    setSnapshot((current) => beginReload(current));
    try {
      const result = await listSessions(token, past ? { past: true } : {});
      setSnapshot(finishReload(result.itemList || []));
    } catch (error) {
      if (error.status === 401) {
        clear();
        return;
      }
      setSnapshot((current) => failReload(current, error));
    }
  }, [token, past, clear]);

  useEffect(() => {
    reload();
  }, [reload]);

  const handlerMap = useMemo(() => ({ reload }), [reload]);

  return {
    state: snapshot.state,
    data: snapshot.data,
    error: snapshot.error,
    scope,
    setScope,
    handlerMap,
  };
}
