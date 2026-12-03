import { useCallback, useEffect, useMemo, useRef, useState } from "uu5g05";
import Uu5Elements from "uu5g05-elements";
import { useAuth } from "../auth/use-auth.js";
import {
  confirmSession,
  createSessions,
  deleteParticipation,
  deleteSession,
  getSession,
  isUnauthorized,
  leaveSession,
  listParticipations,
  listSessions,
  listTrainers,
  loadRoster as fetchRoster,
  setAttendance as postAttendance,
  setGuests,
} from "../calls.js";
import { useAppLsi } from "../lsi/import-lsi.js";
import { planFromThisWeek, Session } from "../utils/session.js";

export function useListProvider() {
  const { session, clear } = useAuth();
  const lsi = useAppLsi(["session", "actions"]);
  const alertBus = Uu5Elements.useAlertBus();
  const [scope, setScope] = useState(Session.Scope.ALL);
  const [state, setState] = useState("pending");
  const [data, setData] = useState([]);
  const [error, setError] = useState(null);
  const token = session && session.token;
  const tokenRef = useRef(token);
  const notifyRef = useRef(null);
  tokenRef.current = token;

  const notify = useCallback(
    (err) => {
      if (isUnauthorized(err)) {
        clear();
        return;
      }
      const trainer = lsi && lsi.trainerSeat;
      const message = err && err.code === "trainer" ? trainer : err && err.message;
      alertBus.addAlert({ message: message || (lsi && lsi.failed) || "Požadavek se nepovedl.", priority: "error" });
    },
    [alertBus, clear, lsi],
  );
  notifyRef.current = notify;

  const replaceRow = useCallback((updated) => {
    if (!updated || !updated.id) return;
    setData((current) => current.map((row) => (row.id === updated.id ? updated : row)));
  }, []);

  const reload = useCallback(async () => {
    if (!token) return;
    setState("pending");
    try {
      const result = await listSessions(token, scope === Session.Scope.PAST ? { past: true } : {});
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
  }, [token, scope, clear]);

  useEffect(() => {
    reload();
  }, [reload]);

  const refresh = useCallback(
    async (id) => {
      const fresh = await getSession(token, id);
      replaceRow(fresh);
      return fresh;
    },
    [token, replaceRow],
  );

  const handlerMap = useMemo(() => {
    async function change(id, call) {
      try {
        await call();
        return await refresh(id);
      } catch (err) {
        notifyRef.current(err);
      }
    }

    return {
      reload,
      confirm(id, guestCount) {
        return change(id, () => confirmSession(tokenRef.current, id, guestCount));
      },
      leave(id) {
        return change(id, () => leaveSession(tokenRef.current, id));
      },
      setGuests(id, guestCount) {
        return change(id, () => setGuests(tokenRef.current, id, guestCount));
      },
      async loadRoster(sessionId) {
        try {
          return await fetchRoster(tokenRef.current, sessionId);
        } catch (err) {
          notifyRef.current(err);
          throw err;
        }
      },
      async setAttendance(sessionId, userId, going) {
        try {
          const roster = await postAttendance(tokenRef.current, sessionId, userId, going);
          await refresh(sessionId);
          return roster;
        } catch (err) {
          notifyRef.current(err);
          throw err;
        }
      },
      async loadParticipations(sessionId) {
        try {
          const result = await listParticipations(tokenRef.current, sessionId);
          return result.itemList || [];
        } catch (err) {
          notifyRef.current(err);
          throw err;
        }
      },
      async removeParticipation(participationId, sessionId) {
        try {
          await deleteParticipation(tokenRef.current, participationId);
          return await refresh(sessionId);
        } catch (err) {
          notifyRef.current(err);
          throw err;
        }
      },
      async remove(id) {
        try {
          await deleteSession(tokenRef.current, id);
          setData((current) => current.filter((row) => row.id !== id));
        } catch (err) {
          notifyRef.current(err);
          throw err;
        }
      },
      async create(body) {
        try {
          await createSessions(tokenRef.current, body);
          await reload();
        } catch (err) {
          if (isUnauthorized(err)) {
            clear();
            return;
          }
          throw err;
        }
      },
      async loadTrainers() {
        try {
          const result = await listTrainers(tokenRef.current);
          return result.itemList || [];
        } catch (err) {
          notifyRef.current(err);
          throw err;
        }
      },
      async planWeek(trainerId) {
        try {
          const [schedule, trainers] = await Promise.all([
            listSessions(tokenRef.current, { past: true }),
            listTrainers(tokenRef.current),
          ]);
          const plan = planFromThisWeek(schedule.itemList || [], trainerId);
          const trainer = (trainers.itemList || []).find((item) => item.id === trainerId);
          return { items: plan.items, already: plan.already, trainerName: trainer ? trainer.name : "" };
        } catch (err) {
          notifyRef.current(err);
          throw err;
        }
      },
    };
  }, [reload, refresh, clear]);

  return { state, data, error, scope, setScope, handlerMap };
}
