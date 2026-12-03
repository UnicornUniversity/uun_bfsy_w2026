import { useEffect, useState } from "react";
import { Button, ButtonGroup, ListGroup, Modal } from "react-bootstrap";
import { useAuth } from "../../auth/use-auth.js";
import { formatStart } from "../../format.js";
import { useI18n } from "../../i18n.jsx";
import { AsyncRegion } from "../../ui/async-region.jsx";
import { failReload, finishReload } from "../../ui/async-view.js";
import { useSessionList } from "../use-session-list.js";

function extraLabel(t, locale, count) {
  if (locale === "cs") {
    if (count === 1) return t("row.extraOne");
    if (count >= 2 && count <= 4) return t("row.extraFew", { count });
    return t("row.extraMany", { count });
  }
  return count === 1 ? t("row.extraOne") : t("row.extraMany", { count });
}

export function AttendanceModal({ session, onHide }) {
  const { session: auth } = useAuth();
  const { locale, t } = useI18n();
  const { data: rows, handlerMap } = useSessionList();
  const live = (rows || []).find((row) => row.id === session.id) || session;
  const when = formatStart(live.start, t);
  const [snapshot, setSnapshot] = useState({ state: "pending", data: null, error: null });
  const [busyId, setBusyId] = useState("");

  useEffect(() => {
    let cancelled = false;
    setSnapshot({ state: "pending", data: null, error: null });
    handlerMap
      .loadRoster(session.id)
      .then((roster) => {
        if (!cancelled) setSnapshot(finishReload(roster));
      })
      .catch((error) => {
        if (!cancelled) setSnapshot((current) => failReload(current, error));
      });
    return () => {
      cancelled = true;
    };
  }, [session.id, handlerMap]);

  async function choose(row, going) {
    const roster = snapshot.data;
    if (!roster || !roster.canManage || row.going === going || busyId) return;
    setBusyId(row.userId);
    try {
      const next = await handlerMap.setAttendance(session.id, row.userId, going);
      if (next) setSnapshot(finishReload(next));
    } catch {
      // Provider toasts. Keep the list as it was.
    } finally {
      setBusyId("");
    }
  }

  const roster = snapshot.data;
  const people = roster && roster.itemList ? roster.itemList : [];
  const canManage = Boolean(roster && roster.canManage && auth && auth.user);

  return (
    <Modal show onHide={onHide} scrollable>
      <Modal.Header closeButton>
        <Modal.Title>{t("row.attendance")}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <div className="d-flex justify-content-between gap-3 mb-3">
          <div>
            <div>{live.name}</div>
            <div className="text-secondary">
              {when.day} · {when.time}
            </div>
          </div>
          <div className="text-nowrap">
            {live.taken}/{live.capacity}
          </div>
        </div>
        <AsyncRegion
          state={snapshot.state}
          data={snapshot.data}
          error={snapshot.error}
          pendingLabel={t("row.loadingAttendance")}
        >
          {roster && people.length === 0 ? <p>{t("row.nobody")}</p> : null}
          {roster && people.length > 0 ? (
            <ListGroup>
              {people.map((row) => {
                const guest = row.guestCount > 0 ? extraLabel(t, locale, row.guestCount) : "";
                return (
                  <ListGroup.Item key={row.userId} className="d-flex justify-content-between align-items-center gap-3">
                    <div>
                      <div>{row.name || t("row.unknown")}</div>
                      {guest ? <div className="text-secondary">{guest}</div> : null}
                    </div>
                    {canManage ? (
                      <ButtonGroup aria-label={row.name || t("row.unknown")}>
                        <Button
                          type="button"
                          size="sm"
                          variant={row.going ? "primary" : "outline-secondary"}
                          aria-pressed={row.going}
                          disabled={busyId === row.userId}
                          onClick={() => choose(row, true)}
                        >
                          {t("row.go")}
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant={!row.going ? "primary" : "outline-secondary"}
                          aria-pressed={!row.going}
                          disabled={busyId === row.userId}
                          onClick={() => choose(row, false)}
                        >
                          {t("row.stay")}
                        </Button>
                      </ButtonGroup>
                    ) : null}
                  </ListGroup.Item>
                );
              })}
            </ListGroup>
          ) : null}
        </AsyncRegion>
      </Modal.Body>
    </Modal>
  );
}
