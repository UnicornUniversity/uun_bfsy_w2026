import { useEffect, useId, useRef, useState } from "react";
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

function clock(date) {
  return String(date.getHours()).padStart(2, "0") + ":" + String(date.getMinutes()).padStart(2, "0");
}

function endClock(iso, minutes) {
  return clock(new Date(new Date(iso).getTime() + minutes * 60000));
}

function spotTone(session) {
  const free = typeof session.free === "number" ? session.free : session.capacity - session.taken;
  if (free <= 0) return "is-full";
  if (free <= 2) return "is-tight";
  return "";
}

function initials(name) {
  const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function tone(name) {
  let n = 0;
  for (const ch of String(name || "")) n += ch.charCodeAt(0);
  return "tone-" + (n % 4);
}

function StateMenu({ going, busy, goLabel, stayLabel, onGo, onStay }) {
  const [open, setOpen] = useState(false);
  const root = useRef(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return undefined;
    function onPointer(event) {
      if (!root.current || root.current.contains(event.target)) return;
      setOpen(false);
    }
    function onKey(event) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="state-menu" ref={root}>
      <button
        className={"state-chip" + (going ? " is-going" : "")}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        disabled={busy}
        onClick={() => setOpen((current) => !current)}
      >
        <span>{going ? goLabel : stayLabel}</span>
        <span className="chev" aria-hidden="true" />
      </button>
      {open ? (
        <div className="state-list" id={menuId} role="menu">
          <button
            type="button"
            role="menuitemradio"
            aria-checked={going}
            onClick={() => {
              setOpen(false);
              if (!going) onGo();
            }}
          >
            {goLabel}
          </button>
          <button
            type="button"
            role="menuitemradio"
            aria-checked={!going}
            onClick={() => {
              setOpen(false);
              if (going) onStay();
            }}
          >
            {stayLabel}
          </button>
        </div>
      ) : null}
    </div>
  );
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
  const toneClass = spotTone(session);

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
        <StateMenu
          going
          busy={busy}
          goLabel={t("row.go")}
          stayLabel={t("row.stay")}
          onGo={() => onConfirm(session)}
          onStay={() => onLeave(session)}
        />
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
      <button className="state-chip" type="button" disabled>
        {t("row.full")}
      </button>
    );
  } else {
    action = (
      <StateMenu
        going={false}
        busy={busy}
        goLabel={t("row.go")}
        stayLabel={t("row.stay")}
        onGo={() => onConfirm(session)}
        onStay={() => onLeave(session)}
      />
    );
  }

  return (
    <article className={"class-card" + (session.confirmedByMe ? " is-mine" : "")}>
      <div className="when">
        <p className="when-start">{when.time}</p>
        <p className="when-end">{endClock(session.start, session.durationMin)}</p>
      </div>
      <span className={"avatar " + tone(session.trainer)} aria-hidden="true">
        {initials(session.trainer)}
      </span>
      <div className="class-body">
        <h3>{session.name}</h3>
        <p className="meta">
          {session.trainer}
          <span className="dot"> · </span>
          {session.room}
          <span className={"count" + (toneClass ? " " + toneClass : "")}>
            {session.taken}/{session.capacity}
          </span>
        </p>
        {session.myPayment === "pass" || session.myPayment === "door" ? (
          <p className="class-pay">{t(session.myPayment === "pass" ? "pass.used" : "pass.door")}</p>
        ) : null}
        {canSee || canDelete ? (
          <div className="class-links">
            {canSee ? (
              <button className="button button-quiet" type="button" onClick={openAttendance}>
                {t("row.attendance")}
              </button>
            ) : null}
            {canDelete ? (
              <button className="button button-quiet" type="button" disabled={busy} onClick={() => setConfirmingDelete(true)}>
                {t("row.delete")}
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
      <div className="class-actions">{action}</div>
      {open ? (
        <DialogFrame title={t("row.attendance")} titleId={titleId} className="dialog-wide" focusClose onDismiss={() => setOpen(false)}>
          <div className="attendance">
            <div className="attendance-head">
              <div>
                <p className="attendance-session">{session.name}</p>
                <p className="hint">
                  {when.day} · {when.time}–{endClock(session.start, session.durationMin)}
                </p>
              </div>
              <p className={"attendance-count" + (toneClass ? " " + toneClass : "")}>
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
