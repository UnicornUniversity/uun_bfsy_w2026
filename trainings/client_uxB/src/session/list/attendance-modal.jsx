import { useEffect, useState } from "react";
import { Button, ListGroup, Modal } from "react-bootstrap";
import { useAuth } from "../../auth/use-auth.js";
import { formatStart, managesAttendance, sessionHasStarted } from "../../format.js";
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
  const user = auth.user;
  const live = (rows || []).find((row) => row.id === session.id) || session;
  const when = formatStart(live.start, t);
  const canManage = managesAttendance(user, live) && (user.role === "admin" || !sessionHasStarted(live));
  const seesPasses = managesAttendance(user, live);
  const [snapshot, setSnapshot] = useState({ state: "pending", data: null, error: null });
  const [removingId, setRemovingId] = useState("");

  useEffect(() => {
    let cancelled = false;
    setSnapshot({ state: "pending", data: null, error: null });
    handlerMap
      .loadParticipations(session.id)
      .then((itemList) => {
        if (!cancelled) setSnapshot(finishReload(itemList));
      })
      .catch((error) => {
        if (!cancelled) setSnapshot((current) => failReload(current, error));
      });
    return () => {
      cancelled = true;
    };
  }, [session.id, handlerMap]);

  async function remove(id) {
    if (removingId) return;
    setRemovingId(id);
    try {
      const itemList = await handlerMap.removeParticipation(id, session.id);
      setSnapshot(finishReload(itemList));
    } catch {
      // Provider toasts. Keep the modal open on the current list.
    } finally {
      setRemovingId("");
    }
  }

  const people = snapshot.data;

  return (
    <Modal show onHide={onHide}>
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
          {people && people.length === 0 ? <p>{t("row.nobody")}</p> : null}
          {people && people.length > 0 ? (
            <ListGroup>
              {people.map((item) => {
                const guest = item.guestCount > 0 ? extraLabel(t, locale, item.guestCount) : "";
                const payment =
                  seesPasses && item.user && item.user.role === "member"
                    ? item.payment === "pass"
                      ? "pass"
                      : "door"
                    : "";
                return (
                  <ListGroup.Item key={item.id} className="d-flex justify-content-between align-items-center gap-3">
                    <div>
                      <div>{(item.user && item.user.name) || t("row.unknown")}</div>
                      {guest || payment ? (
                        <div className="text-secondary">
                          {guest}
                          {guest && payment ? " · " : null}
                          {payment ? t(payment === "pass" ? "pass.used" : "pass.noEntries") : null}
                        </div>
                      ) : null}
                    </div>
                    {canManage ? (
                      <Button
                        type="button"
                        variant="outline-secondary"
                        size="sm"
                        disabled={Boolean(removingId)}
                        onClick={() => remove(item.id)}
                      >
                        {removingId === item.id ? t("row.removing") : t("row.remove")}
                      </Button>
                    ) : null}
                  </ListGroup.Item>
                );
              })}
            </ListGroup>
          ) : null}
          {people && live.othersCount > 0 ? (
            <p className="text-secondary mt-3">{t("row.anonymous", { count: live.othersCount })}</p>
          ) : null}
        </AsyncRegion>
      </Modal.Body>
    </Modal>
  );
}
