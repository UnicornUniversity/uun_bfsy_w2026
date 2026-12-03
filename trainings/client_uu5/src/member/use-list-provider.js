import { useCallback, useEffect, useMemo, useState } from "uu5g05";
import { useAuth } from "../auth/use-auth.js";
import { addPass, isUnauthorized, listMembers, listPassEvents, revokePass } from "../calls.js";

export function useMemberListProvider() {
  const { session, clear } = useAuth();
  const [state, setState] = useState("pending");
  const [data, setData] = useState([]);
  const [error, setError] = useState(null);
  const token = session && session.token;

  const reload = useCallback(async () => {
    if (!token) return;
    setState("pending");
    try {
      const result = await listMembers(token);
      setData(result.itemList || []);
      setError(null);
      setState("ready");
    } catch (err) {
      if (isUnauthorized(err)) {
        clear();
        return;
      }
      setError(err);
      setState("error");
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
          await addPass(token, userId);
          await reload();
        } catch (err) {
          if (isUnauthorized(err)) {
            clear();
            return;
          }
          throw err;
        }
      },
      async revoke(userId) {
        try {
          await revokePass(token, userId);
          await reload();
        } catch (err) {
          if (isUnauthorized(err)) {
            clear();
            return;
          }
          throw err;
        }
      },
      async history(userId) {
        try {
          const result = await listPassEvents(token, userId);
          return result.itemList || [];
        } catch (err) {
          if (isUnauthorized(err)) {
            clear();
            return [];
          }
          throw err;
        }
      },
    }),
    [token, reload, clear],
  );

  return { state, data, error, handlerMap };
}
