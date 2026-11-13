import { useEffect, useState } from "react";
import { ListGroup, Modal } from "react-bootstrap";
import { formatStart } from "../../format.js";
import { useI18n } from "../../i18n.jsx";
import { AsyncRegion } from "../../ui/async-region.jsx";
import { failReload, finishReload } from "../../ui/async-view.js";
import { useMemberList } from "../use-member-list.js";

function entryWord(t, locale, count) {
  if (locale === "cs") {
    if (count === 1) return t("unit.entry");
    if (count >= 2 && count <= 4) return t("unit.entries");
    return t("unit.entriesMany");
  }
  return count === 1 ? t("unit.entry") : t("unit.entries");
}

function happened(iso, t) {
  if (!iso) return { date: "", time: "", short: "" };
  const date = new Date(iso);
  const when = formatStart(iso, t);
  return {
    date: date.getDate() + ". " + (date.getMonth() + 1) + ". " + date.getFullYear(),
    time: when.time,
    short: when.day + " " + when.time,
  };
}

function kindKey(type) {
  if (type === "issue") return "pass.event.issue";
  if (type === "refund") return "pass.event.refund";
  if (type === "revoke") return "pass.event.revoke";
  return "pass.event.use";
}

export function HistoryModal({ member, onHide }) {
  const { locale, t } = useI18n();
  const { handlerMap } = useMemberList();
  const [snapshot, setSnapshot] = useState({ state: "pending", data: null, error: null });

  useEffect(() => {
    let cancelled = false;
    setSnapshot({ state: "pending", data: null, error: null });
    handlerMap
      .history(member.id)
      .then((itemList) => {
        if (!cancelled && itemList != null) setSnapshot(finishReload(itemList));
      })
      .catch((error) => {
        if (!cancelled) setSnapshot((current) => failReload(current, error));
      });
    return () => {
      cancelled = true;
    };
  }, [member.id, handlerMap]);

  const events = snapshot.data;

  return (
    <Modal show onHide={onHide}>
      <Modal.Header closeButton>
        <Modal.Title>{t("pass.history")}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <AsyncRegion
          state={snapshot.state}
          data={snapshot.data}
          error={snapshot.error}
          pendingLabel={t("pass.historyLoading")}
        >
          {events && events.length === 0 ? <p>{t("pass.historyEmpty")}</p> : null}
          {events && events.length > 0 ? (
            <ListGroup>
              {events.map((event) => {
                const when = happened(event.createdAt, t);
                const training = event.sessionStart ? happened(event.sessionStart, t) : null;
                const taken = event.delta < 0;
                const mark = taken ? "−" + Math.abs(event.delta) : "+" + event.delta;
                return (
                  <ListGroup.Item key={event.id} className="d-flex justify-content-between align-items-start gap-3">
                    <div>
                      <div>{t(kindKey(event.type))}</div>
                      <div className="text-secondary">
                        {when.date} · {when.time}
                      </div>
                      {event.sessionName ? (
                        <div className="text-secondary">
                          {event.sessionName}
                          {training ? " · " + training.short : ""}
                        </div>
                      ) : null}
                      <div className="text-secondary">
                        {t("pass.balance", { count: event.remainingAfter, unit: entryWord(t, locale, event.remainingAfter) })}
                      </div>
                    </div>
                    <div className="text-nowrap">{mark}</div>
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
