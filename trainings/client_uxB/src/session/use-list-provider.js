import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  confirmSession,
  deleteParticipation,
  deleteSession,
  getSession,
  leaveSession,
  listParticipations,
  listSessions,
  setGuests as postGuests,
} from "../api.js";
import { useAuth } from "../auth/use-auth.js";
import { translateError, useI18n } from "../i18n.jsx";
import { beginReload, failReload, finishReload } from "../ui/async-view.js";
import { useToasts } from "../ui/toasts.jsx";
import { replaceRow } from "./replace-row.js";

export function useListProvider() {
  const { session, clear } = useAuth();
  const { t } = useI18n();
  const { show } = useToasts();
  const token = session && session.token;
  const [snapshot, setSnapshot] = useState({ state: "pending", data: null, error: null });
  const [scope, setScope] = useState("all");
  const past = scope === "past";
  const tokenRef = useRef(token);
  const clearRef = useRef(clear);
  const toastRef = useRef((error) => {
    show({ message: translateError(t, error), variant: "danger" });
  });

  useEffect(() => {
    tokenRef.current = token;
    clearRef.current = clear;
    toastRef.current = (error) => {
      show({ message: translateError(t, error), variant: "danger" });
    };
  }, [token, clear, t, show]);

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

  const handlerMap = useMemo(() => {
    function fail(error, { toast = true } = {}) {
      if (error.status === 401) {
        clearRef.current();
      } else if (toast) {
        toastRef.current(error);
      }
      throw error;
    }

    function swap(updated) {
      setSnapshot((current) => ({ ...current, data: replaceRow(current.data, updated) }));
      return updated;
    }

    return {
      reload,
      async confirm(row) {
        try {
          const updated = await confirmSession(tokenRef.current, row.id, 0);
          return swap(updated);
        } catch (error) {
          fail(error);
        }
      },
      async leave(row) {
        try {
          const updated = await leaveSession(tokenRef.current, row.id);
          return swap(updated);
        } catch (error) {
          fail(error);
        }
      },
      async setGuests(row, guestCount) {
        try {
          const updated = await postGuests(tokenRef.current, row.id, guestCount);
          return swap(updated);
        } catch (error) {
          fail(error);
        }
      },
      async remove(row) {
        try {
          await deleteSession(tokenRef.current, row.id);
          await reload();
          return { name: row.name };
        } catch (error) {
          fail(error);
        }
      },
      async loadParticipations(sessionId) {
        try {
          const result = await listParticipations(tokenRef.current, sessionId);
          return result.itemList || [];
        } catch (error) {
          fail(error, { toast: false });
        }
      },
      async removeParticipation(participationId, sessionId) {
        try {
          await deleteParticipation(tokenRef.current, participationId);
          const [list, updated] = await Promise.all([
            listParticipations(tokenRef.current, sessionId),
            getSession(tokenRef.current, sessionId),
          ]);
          swap(updated);
          return list.itemList || [];
        } catch (error) {
          fail(error);
        }
      },
    };
  }, [reload]);

  return {
    state: snapshot.state,
    data: snapshot.data,
    error: snapshot.error,
    scope,
    setScope,
    handlerMap,
  };
}
