import { useState } from "react";
import { Button, Card as BsCard, Dropdown } from "react-bootstrap";
import { useAuth } from "../../auth/use-auth.js";
import { canChangeOwnAttendance, formatSpan, seesAttendance } from "../../format.js";
import { useI18n } from "../../i18n.jsx";
import { useToasts } from "../../ui/toasts.jsx";
import { useSettings } from "../../settings/provider.jsx";
import { usePass } from "../use-pass.js";
import { useSessionList } from "../use-session-list.js";

const GUESTS = [0, 1, 2, 3, 4];

function extraLabel(t, locale, count) {
  if (locale === "cs") {
    if (count === 1) return t("row.extraOne");
    if (count >= 2 && count <= 4) return t("row.extraFew", { count });
    return t("row.extraMany", { count });
  }
  return count === 1 ? t("row.extraOne") : t("row.extraMany", { count });
}

function confirmKey(payment) {
  if (payment === "pass") return "notice.confirmedPass";
  if (payment === "door") return "notice.confirmedDoor";
  return "notice.confirmed";
}

export function Card({ session, onAttendance, onDelete }) {
  const { session: auth } = useAuth();
  const { locale, t } = useI18n();
  const { show } = useToasts();
  const { handlerMap } = useSessionList();
  const pass = usePass();
  const { settings } = useSettings();
  const user = auth.user;
  const span = formatSpan(session.start, session.durationMin);
  const [busy, setBusy] = useState(false);
  const canChange = canChangeOwnAttendance(user, session);
  const canSee = seesAttendance(user, session);
  const canDelete = user.role === "admin";
  const mine = session.myGuestCount || 0;
  const guestMax = Math.min(4, mine + (session.free || 0));

  async function run(work, after) {
    if (busy) return;
    setBusy(true);
    try {
      const updated = await work();
      if (updated) await after(updated);
    } catch {
      // The provider already toasted the failure.
    } finally {
      setBusy(false);
    }
  }

  function reloadPass() {
    if (settings.passesEnabled && user.role === "member") return pass.handlerMap.reload();
    return undefined;
  }

  function onGo() {
    if (session.confirmedByMe) return;
    run(
      () => handlerMap.confirm(session),
      (updated) => {
        show({
          message: t(settings.passesEnabled ? confirmKey(updated.myPayment) : "notice.confirmed", { name: updated.name }),
        });
        return reloadPass();
      },
    );
  }

  function onStay() {
    if (!session.confirmedByMe) return;
    run(
      () => handlerMap.leave(session),
      (updated) => {
        show({ message: t("notice.left", { name: updated.name }) });
        return reloadPass();
      },
    );
  }

  function onGuests(count) {
    if (count === mine) return;
    run(
      () => handlerMap.setGuests(session, count),
      (updated) => {
        show({
          message:
            count > 0
              ? t("notice.confirmedGuests", { name: updated.name, count })
              : t("notice.guestsNone", { name: updated.name }),
        });
      },
    );
  }

  let action = null;
  if (!canChange) {
    action = null;
  } else if (session.confirmedByMe) {
    action = (
      <>
        <Dropdown>
          <Dropdown.Toggle variant="primary" id={"attend-" + session.id} disabled={busy}>
            {t("row.go")}
          </Dropdown.Toggle>
          <Dropdown.Menu popperConfig={{ strategy: "fixed" }}>
            <Dropdown.Item active onClick={onGo}>
              {t("row.go")}
            </Dropdown.Item>
            <Dropdown.Item onClick={onStay}>
              {t("row.stay")}
            </Dropdown.Item>
          </Dropdown.Menu>
        </Dropdown>
        <Dropdown>
          <Dropdown.Toggle
            variant="outline-secondary"
            id={"guests-" + session.id}
            disabled={busy}
            aria-label={t("row.extraHint")}
          >
            {extraLabel(t, locale, mine)}
          </Dropdown.Toggle>
          <Dropdown.Menu popperConfig={{ strategy: "fixed" }}>
            {GUESTS.map((count) => (
              <Dropdown.Item
                key={count}
                active={count === mine}
                disabled={count > guestMax}
                onClick={() => onGuests(count)}
              >
                {extraLabel(t, locale, count)}
              </Dropdown.Item>
            ))}
          </Dropdown.Menu>
        </Dropdown>
      </>
    );
  } else if (session.status === "full") {
    action = (
      <Button type="button" variant="outline-secondary" disabled>
        {t("row.full")}
      </Button>
    );
  } else {
    action = (
      <Dropdown>
        <Dropdown.Toggle variant="outline-secondary" id={"attend-" + session.id} disabled={busy}>
          {t("row.stay")}
        </Dropdown.Toggle>
        <Dropdown.Menu popperConfig={{ strategy: "fixed" }}>
          <Dropdown.Item onClick={onGo}>
            {t("row.go")}
          </Dropdown.Item>
          <Dropdown.Item active onClick={onStay}>
            {t("row.stay")}
          </Dropdown.Item>
        </Dropdown.Menu>
      </Dropdown>
    );
  }

  return (
    <BsCard className="mb-2">
      <BsCard.Body>
        <div className="d-flex justify-content-between gap-3">
          <div className="min-w-0">
            <BsCard.Title className="mb-1">{session.name}</BsCard.Title>
            <div>{span}</div>
            <div className="text-secondary">
              {session.trainer} · {session.room}
            </div>
            {settings.passesEnabled && (session.myPayment === "pass" || session.myPayment === "door") ? (
              <div className="text-secondary">
                {t(session.myPayment === "pass" ? "pass.used" : "pass.door")}
              </div>
            ) : null}
          </div>
          <div className="text-nowrap">
            {session.taken}/{session.capacity}
          </div>
        </div>
        {action || canSee || canDelete ? (
          <div className="d-flex flex-wrap gap-2 mt-3">
            {action}
            {canSee ? (
              <Button type="button" variant="outline-secondary" onClick={() => onAttendance(session)}>
                {t("row.attendance")}
              </Button>
            ) : null}
            {canDelete ? (
              <Button type="button" variant="outline-danger" disabled={busy} onClick={() => onDelete(session)}>
                {t("row.delete")}
              </Button>
            ) : null}
          </div>
        ) : null}
      </BsCard.Body>
    </BsCard>
  );
}
