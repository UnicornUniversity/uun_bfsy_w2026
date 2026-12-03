import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getPass, listPassEvents } from "../api.js";
import { useAuth } from "../auth/use-auth.js";
import { translateError, useI18n } from "../i18n.jsx";
import { beginReload, failReload, finishReload } from "../ui/async-view.js";
import { useToasts } from "../ui/toasts.jsx";
import { useSettings } from "../settings/provider.jsx";
import { PassContext } from "./use-pass.js";

const IDLE = { state: "ready", data: null, error: null, handlerMap: { reload() {} } };

export function PassProvider({ children }) {
  const { session, clear } = useAuth();
  const { t } = useI18n();
  const { show } = useToasts();
  const { settings } = useSettings();
  const token = session && session.token;
  const passesOn = settings.passesEnabled !== false;
  const isMember = Boolean(session && session.user.role === "member" && passesOn);
  const [snapshot, setSnapshot] = useState({ state: "pending", data: null, error: null });
  const snapshotRef = useRef(snapshot);
  snapshotRef.current = snapshot;
  const toastRef = useRef({ t, show });
  toastRef.current = { t, show };

  const reload = useCallback(async () => {
    if (!token || !isMember) return;
    setSnapshot((current) => beginReload(current));
    try {
      const result = await getPass(token);
      setSnapshot(finishReload(result));
    } catch (error) {
      if (error.status === 401) {
        clear();
        return;
      }
      const current = snapshotRef.current;
      if (current.data != null) {
        const { t, show } = toastRef.current;
        show({ message: translateError(t, error), variant: "danger" });
      }
      setSnapshot(failReload(current, error));
    }
  }, [token, isMember, clear]);

  useEffect(() => {
    if (!isMember) return undefined;
    reload();
  }, [isMember, reload]);

  const handlerMap = useMemo(
    () => ({
      reload,
      async history() {
        try {
          const result = await listPassEvents(token, session.user.id);
          return result.itemList || [];
        } catch (error) {
          if (error.status === 401) {
            clear();
          }
          throw error;
        }
      },
    }),
    [reload, token, session, clear],
  );
  const value = isMember
    ? { state: snapshot.state, data: snapshot.data, error: snapshot.error, handlerMap }
    : IDLE;

  return <PassContext.Provider value={value}>{children}</PassContext.Provider>;
}
