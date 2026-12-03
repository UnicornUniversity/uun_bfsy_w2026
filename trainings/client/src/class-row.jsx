import { useId, useState } from "react";
import * as api from "./api.js";
import { DialogFrame } from "./dialog-frame.jsx";
import { canChangeOwnAttendance, formatStart, managesAttendance, seesAttendance, sessionHasStarted } from "./format.js";
import { GuestMenu } from "./guest-menu.jsx";
import { translateError, useI18n } from "./i18n.jsx";

function extraLabel(t, locale, count) {
  if (locale === "cs") {
    if (count === 1) return t("row.extraOne");
    if (count >= 2 && count <= 4) return t("row.extraFew", { count });
    return t("row.extraMany", { count });
  }
  return count === 1 ? t("row.extraOne") : t("row.extraMany", { count });
}

export function ClassRow({ session, user, token, pending, onConfirm, onGuests, onLeave, onDelete, onUpdated, onPassChanged, onUnauthorized }) {
  const { locale, t } = useI18n();
  const titleId = useId();
  const when = formatStart(session.start, t);
  const [open, setOpen] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [people, setPeople] = useState(null);
  const [rosterError, setRosterError] = useState(null);
  const [removingId, setRemovingId] = useState("");
  const canDelete = user.role === "admin";
  const canSee = seesAttendance(user, session);
  const canManage = managesAttendance(user, session) && (user.role === "admin" || !sessionHasStarted(session));
  const canChange = canChangeOwnAttendance(user, session);
  const seesPasses = user.role === "admin" || user.role === "trainer";
  const busy = pending || removingId !== "" || deleting;

  async function confirmDelete() {
    setDeleting(true);
    try {
      await onDelete(session);
    } finally {
      setDeleting(false);
      setConfirmingDelete(false);
    }
  }

  async function loadAttendance() {
    setRosterError(null);
    try {
      const data = await api.listParticipations(token, session.id);
      setPeople(data.itemList);
    } catch (error) {
      if (error.status === 401) onUnauthorized();
      else setRosterError(error);
    }
  }

  function openAttendance() {
    setOpen(true);
    setPeople(null);
    setRosterError(null);
    loadAttendance();
  }

  async function remove(id) {
    setRemovingId(id);
    setRosterError(null);
    try {
      await api.deleteParticipation(token, id);
      const [list, updated] = await Promise.all([
        api.listParticipations(token, session.id),
        api.getSession(token, session.id),
      ]);
      setPeople(list.itemList);
      onUpdated(updated);
      if (onPassChanged) await onPassChanged();
    } catch (error) {
      if (error.status === 401) onUnauthorized();
      else setRosterError(error);
    } finally {
      setRemovingId("");
    }
  }

  let action = null;
  if (!canChange) {
    action = null;
  } else if (session.confirmedByMe) {
    const mine = session.myGuestCount || 0;
    action = (
      <>
        <button className="button" type="button" disabled={busy} onClick={() => onLeave(session)}>
          {t("row.stay")}
        </button>
        <GuestMenu
          value={mine}
          max={Math.min(4, mine + session.free)}
          disabled={busy}
          label={t("row.extraHint")}
          onPick={(count) => onGuests(session, count)}
        />
      </>
    );
  } else if (session.status === "full") {
    action = (
      <button className="button" type="button" disabled>
        {t("row.full")}
      </button>
    );
  } else {
    action = (
      <button className="button button-primary" type="button" disabled={busy} onClick={() => onConfirm(session)}>
        {t("row.go")}
      </button>
    );
  }

  return (
    <article className={"class-row is-" + session.status}>
      <div className="class-time">
        <p className="class-clock">{when.time}</p>
        <p className="class-date">{when.day}</p>
      </div>
      <div className="class-body">
        <h2>{session.name}</h2>
        <p className="meta">
          {session.trainer} · {session.room} · {t("row.minutes", { count: session.durationMin })}
        </p>
      </div>
      <div className="class-side">
        <p className="class-count">
          {session.taken + "/" + session.capacity}
        </p>
        <p className="class-status">
          {t("status." + (session.status === "full" || session.status === "confirmed" ? session.status : "open"))}
          {session.confirmedByMe && session.myGuestCount > 0 ? " +" + session.myGuestCount : ""}
        </p>
        {session.myPayment === "pass" || session.myPayment === "door" ? (
          <p className="class-pay">{t(session.myPayment === "pass" ? "pass.used" : "pass.door")}</p>
        ) : null}
      </div>
      <div className="class-actions">
        {action}
        {canSee ? (
          <button className="button button-quiet" type="button" onClick={openAttendance}>
            {t("row.attendance")}
          </button>
        ) : null}
        {canDelete ? (
          <button className="button button-danger" type="button" disabled={busy} onClick={() => setConfirmingDelete(true)}>
            {t("row.delete")}
          </button>
        ) : null}
      </div>
      {open ? (
        <DialogFrame title={t("row.attendance")} titleId={titleId} className="dialog-wide" focusClose onDismiss={() => setOpen(false)}>
          <div className="attendance">
            <div className="attendance-head">
              <div>
                <p className="attendance-session">{session.name}</p>
                <p className="hint">
                  {when.day} · {when.time}
                </p>
              </div>
              <p className="attendance-count">
                {session.taken}/{session.capacity}
              </p>
            </div>
            {rosterError ? (
              <p className="banner" role="alert">
                {translateError(t, rosterError)}
              </p>
            ) : null}
            {people === null ? <p className="hint">{t("row.loadingAttendance")}</p> : null}
            {people && people.length === 0 ? <p className="empty">{t("row.nobody")}</p> : null}
            {people && people.length > 0 ? (
              <ul className="attendance-list">
                {people.map((item) => {
                  const guest = item.guestCount > 0 ? extraLabel(t, locale, item.guestCount) : "";
                  const payment =
                    seesPasses && item.user && item.user.role === "member"
                      ? item.payment === "pass"
                        ? "pass"
                        : "door"
                      : "";
                  return (
                    <li key={item.id} className="attendance-card">
                      <div>
                        <p className="attendance-name">{item.user ? item.user.name : t("row.unknown")}</p>
                        {guest || payment ? (
                          <p className="attendance-meta">
                            {guest}
                            {guest && payment ? " · " : null}
                            {payment ? (
                              <span className={payment === "pass" ? "pay-pass" : "pay-none"}>
                                {t(payment === "pass" ? "pass.used" : "pass.noEntries")}
                              </span>
                            ) : null}
                          </p>
                        ) : null}
                      </div>
                      {canManage ? (
                        <button className="button button-quiet" type="button" disabled={removingId === item.id} onClick={() => remove(item.id)}>
                          {removingId === item.id ? t("row.removing") : t("row.remove")}
                        </button>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            ) : null}
            {people && session.othersCount > 0 ? <p className="hint">{t("row.anonymous", { count: session.othersCount })}</p> : null}
          </div>
        </DialogFrame>
      ) : null}
      {confirmingDelete ? (
        <DialogFrame
          title={t("row.confirmDeleteTitle")}
          titleId={titleId + "-delete"}
          onDismiss={() => {
            if (!deleting) setConfirmingDelete(false);
          }}
        >
          <p>
            {t(session.recurrence === "none" ? "row.confirmDelete" : "row.confirmDeleteSeries", {
              name: session.name,
              when: when.day + " · " + when.time,
            })}
          </p>
          <div className="dialog-actions">
            <button className="button" type="button" disabled={deleting} onClick={() => setConfirmingDelete(false)}>
              {t("dialog.cancel")}
            </button>
            <button className="button button-danger" type="button" disabled={deleting} onClick={confirmDelete}>
              {deleting ? t("row.deleting") : t("row.delete")}
            </button>
          </div>
        </DialogFrame>
      ) : null}
    </article>
  );
}
