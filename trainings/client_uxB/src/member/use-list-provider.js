import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { addPass, listMembers, listPassEvents, revokePass } from "../api.js";
import { useAuth } from "../auth/use-auth.js";
import { beginReload, failReload, finishReload } from "../ui/async-view.js";

export function useListProvider() {
  const { session, clear } = useAuth();
  const token = session && session.token;
  const [snapshot, setSnapshot] = useState({ state: "pending", data: null, error: null });
  const tokenRef = useRef(token);
  const clearRef = useRef(clear);

  useEffect(() => {
    tokenRef.current = token;
    clearRef.current = clear;
  }, [token, clear]);

  const reload = useCallback(async () => {
    if (!token) return;
    setSnapshot((current) => beginReload(current));
    try {
      const result = await listMembers(token);
      setSnapshot(finishReload(result.itemList || []));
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

  const handlerMap = useMemo(
    () => ({
      reload,
      async grant(userId) {
        try {
          const pass = await addPass(tokenRef.current, userId);
          await reload();
          return pass;
        } catch (error) {
          if (error.status === 401) {
            clearRef.current();
            return;
          }
          throw error;
        }
      },
      async revoke(userId) {
        try {
          const pass = await revokePass(tokenRef.current, userId);
          await reload();
          return pass;
        } catch (error) {
          if (error.status === 401) {
            clearRef.current();
            return;
          }
          throw error;
        }
      },
      async history(userId) {
        try {
          const result = await listPassEvents(tokenRef.current, userId);
          return result.itemList || [];
        } catch (error) {
          if (error.status === 401) {
            clearRef.current();
          }
          throw error;
        }
      },
    }),
    [reload],
  );

  return {
    state: snapshot.state,
    data: snapshot.data,
    error: snapshot.error,
    handlerMap,
  };
}
