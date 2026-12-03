import { useCallback, useEffect, useId, useState } from "react";
import * as api from "./api.js";
import { useAuth } from "./auth.jsx";
import { ClassRow } from "./class-row.jsx";
import { CreateDialog } from "./create-dialog.jsx";
import { PassHistory } from "./pass-history.jsx";
import { DialogFrame } from "./dialog-frame.jsx";
import { IconMark, IconPerson, IconPlus, IconRows } from "./icons.jsx";
import { sessionUnit, translateError, useI18n } from "./i18n.jsx";
import { LanguageSwitch } from "./language-switch.jsx";

function dayKey(iso) {
  const date = new Date(iso);
  return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0") + "-" + String(date.getDate()).padStart(2, "0");
}

function groupByDay(rows) {
  const groups = [];
  for (const row of rows) {
    const key = dayKey(row.start);
    const last = groups[groups.length - 1];
    if (last && last.key === key) last.rows.push(row);
    else groups.push({ key, start: row.start, rows: [row] });
  }
  return groups;
}

export function Board({ onOpenMembers }) {
  const { session, signOut, clear } = useAuth();
  const { locale, t } = useI18n();
  const [view, setView] = useState("all");
  const [showPast, setShowPast] = useState(false);
  const [rows, setRows] = useState(null);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [pendingId, setPendingId] = useState("");
  const [creating, setCreating] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [ownEvents, setOwnEvents] = useState(null);
  const [pass, setPass] = useState(null);
  const historyTitleId = useId();

  const load = useCallback(async () => {
    try {
      const data = await api.listSessions(session.token, { past: showPast });
      setRows(data.itemList);
      setError(null);
    } catch (err) {
      if (err.status === 401) clear();
      else setError(err);
    }
  }, [session.token, clear, showPast]);

  const isMember = session.user.role === "member";

  const loadPass = useCallback(async () => {
    if (!isMember) return;
    try {
      setPass(await api.getPass(session.token));
    } catch (err) {
      if (err.status === 401) clear();
    }
  }, [session.token, clear, isMember]);

  async function openOwnHistory() {
    setHistoryOpen(true);
    setOwnEvents(null);
    try {
      const data = await api.listPassEvents(session.token, session.user.id);
      setOwnEvents(data.itemList);
    } catch (err) {
      if (err.status === 401) clear();
      else setError(err);
    }
  }

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    loadPass();
  }, [loadPass]);

  function replaceRow(updated) {
    setRows((current) => (current ? current.map((row) => (row.id === updated.id ? updated : row)) : current));
  }

  async function onConfirm(row) {
    setPendingId(row.id);
    setError(null);
    try {
      const updated = await api.confirmSession(session.token, row.id, 0);
      replaceRow(updated);
      await loadPass();
      setNotice({
        key: updated.myPayment === "pass" ? "notice.confirmedPass" : updated.myPayment === "door" ? "notice.confirmedDoor" : "notice.confirmed",
        name: updated.name,
      });
    } catch (err) {
      if (err.status === 401) clear();
      else setError(err);
    } finally {
      setPendingId("");
    }
  }

  async function onGuests(row, guestCount) {
    setPendingId(row.id);
    setError(null);
    try {
      const updated = await api.setGuests(session.token, row.id, guestCount);
      replaceRow(updated);
      setNotice(
        guestCount > 0
          ? { key: "notice.confirmedGuests", name: updated.name, count: guestCount }
          : { key: "notice.guestsNone", name: updated.name },
      );
    } catch (err) {
      if (err.status === 401) clear();
      else setError(err);
    } finally {
      setPendingId("");
    }
  }

  async function onLeave(row) {
    setPendingId(row.id);
    setError(null);
    try {
      const updated = await api.leaveSession(session.token, row.id);
      replaceRow(updated);
      await loadPass();
      setNotice({ key: "notice.left", name: updated.name });
    } catch (err) {
      if (err.status === 401) clear();
      else setError(err);
    } finally {
      setPendingId("");
    }
  }

  async function onDelete(row) {
    setPendingId(row.id);
    setError(null);
    try {
      await api.deleteSession(session.token, row.id);
      setRows((current) => (current ? current.filter((item) => item.id !== row.id) : current));
      setNotice({ key: "notice.deleted", name: row.name });
    } catch (err) {
      if (err.status === 401) clear();
      else setError(err);
    } finally {
      setPendingId("");
    }
  }

  async function onCreated(count) {
    setCreating(false);
    setNotice(count === 1 ? { key: "notice.added" } : { key: "notice.addedMany", count });
    await load();
  }

  const visible = (rows || [])
    .filter((row) => (view === "mine" ? row.confirmedByMe : true))
    .slice()
    .sort((a, b) => new Date(a.start) - new Date(b.start));
  const groups = groupByDay(visible);
  const isAdmin = session.user.role === "admin";
  const canSeeMembers = isAdmin || session.user.role === "trainer";
  const roleKey = session.user.role === "admin" || session.user.role === "trainer" ? "role." + session.user.role : "role.member";

  return (
    <main className="page">
      <header className="top">
        <div className="mast">
          <div className="mast-id">
            <div className="brand">
              <span className="mark" aria-hidden="true">
                <IconMark />
              </span>
              <h1>{t("app.title")}</h1>
            </div>
            <p className="lede">
              {session.user.name}
              <span className="dot"> · </span>
              {t(roleKey)}
            </p>
            {isMember && pass ? (
              <div className="pass-chip">
                <span>{pass.issued > 0 ? t("pass.line", { count: pass.remaining }) : t("pass.empty")}</span>
                <button className="button button-quiet" type="button" onClick={openOwnHistory}>
                  {t("pass.history")}
                </button>
              </div>
            ) : null}
          </div>
          <div className="mast-tools">
            <button className="button button-quiet" type="button" onClick={signOut}>
              {t("board.logout")}
            </button>
            <LanguageSwitch />
          </div>
        </div>
        <div className="toolbar">
          {isAdmin || canSeeMembers ? (
            <div className="toolbar-actions">
              {isAdmin ? (
                <button className="button button-add tool tool-new" type="button" onClick={() => setCreating(true)}>
                  <IconPlus />
                  <span className="tool-text">{t("board.new")}</span>
                </button>
              ) : null}
              {canSeeMembers ? (
                <button className="button tool" type="button" onClick={onOpenMembers}>
                  <span className="tool-text">{t("members.title")}</span>
                </button>
              ) : null}
            </div>
          ) : null}
          <div className="switch" role="group" aria-label={t("board.which")}>
            <button type="button" aria-pressed={view === "all"} onClick={() => setView("all")}>
              <IconRows />
              <span className="tool-text tool-long">{t("board.all")}</span>
              <span className="tool-text tool-short">{t("board.allShort")}</span>
            </button>
            <button type="button" aria-pressed={view === "mine"} onClick={() => setView("mine")}>
              <IconPerson />
              <span className="tool-text tool-long">{t("board.mine")}</span>
              <span className="tool-text tool-short">{t("board.mineShort")}</span>
            </button>
            <button type="button" aria-pressed={showPast} onClick={() => setShowPast((current) => !current)}>
              <span className="tool-text tool-long">{t("board.previous")}</span>
              <span className="tool-text tool-short">{t("board.previousShort")}</span>
            </button>
          </div>
        </div>
      </header>

      {notice ? (
        <p className="banner banner-ok" role="status">
          {notice.key === "notice.addedMany"
            ? t(notice.key, { count: notice.count, unit: sessionUnit(t, locale, notice.count) })
            : t(notice.key, notice)}
        </p>
      ) : null}
      {error ? (
        <p className="banner" role="alert">
          {translateError(t, error)}
        </p>
      ) : null}

      {rows === null && !error ? <p className="hint">{t("board.loading")}</p> : null}

      {rows && visible.length === 0 ? (
        <p className="empty">
          {view === "mine" ? t("board.emptyMine") : showPast ? t("board.emptyAll") : t("board.emptyUpcoming")}
        </p>
      ) : null}

      {groups.length > 0 ? (
        <>
          <nav className="days" aria-label={t("board.list")}>
            {groups.map((group) => {
              const date = new Date(group.start);
              const today = dayKey(new Date().toISOString());
              return (
                <button
                  key={group.key}
                  type="button"
                  className={group.key === today ? "is-today" : ""}
                  aria-current={group.key === today ? "date" : undefined}
                  onClick={() => document.getElementById("day-" + group.key)?.scrollIntoView({ behavior: "smooth", block: "start" })}
                >
                  <span className="day-wd">{t("day.short." + date.getDay())}</span>
                  <span className="day-num">{date.getDate()}</span>
                </button>
              );
            })}
          </nav>
          <div className="board">
            {groups.map((group) => {
              const date = new Date(group.start);
              return (
                <section key={group.key} className="day" id={"day-" + group.key} aria-label={t("board.list")}>
                  <h2 className="day-title">
                    <span>{t("day.long." + date.getDay())}</span>
                    <span className="day-date">
                      {date.getDate()}. {date.getMonth() + 1}.
                    </span>
                  </h2>
                  <div className="day-list">
                    {group.rows.map((row) => (
                      <ClassRow
                        key={row.id}
                        session={row}
                        user={session.user}
                        token={session.token}
                        pending={pendingId === row.id}
                        onConfirm={onConfirm}
                        onGuests={onGuests}
                        onLeave={onLeave}
                        onDelete={onDelete}
                        onUpdated={replaceRow}
                        onPassChanged={loadPass}
                        onUnauthorized={clear}
                      />
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        </>
      ) : null}

      <CreateDialog open={creating} token={session.token} onDismiss={() => setCreating(false)} onCreated={onCreated} />
      {historyOpen ? (
        <DialogFrame title={t("pass.history")} titleId={historyTitleId} onDismiss={() => setHistoryOpen(false)}>
          <PassHistory events={ownEvents} />
        </DialogFrame>
      ) : null}
    </main>
  );
}
