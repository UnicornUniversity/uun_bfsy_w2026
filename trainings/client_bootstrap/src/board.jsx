import { useCallback, useEffect, useState } from "react";
import { Alert, Button, ButtonGroup, Container, Modal, Stack } from "react-bootstrap";
import * as api from "./api.js";
import { useAuth } from "./auth.jsx";
import { ClassRow } from "./class-row.jsx";
import { CreateDialog } from "./create-dialog.jsx";
import { PassHistory } from "./pass-history.jsx";
import { sessionUnit, translateError, useI18n } from "./i18n.jsx";
import { LanguageSwitch } from "./language-switch.jsx";

function noticeText(t, locale, notice) {
  if (notice.key === "notice.addedMany") {
    return t(notice.key, { count: notice.count, unit: sessionUnit(t, locale, notice.count) });
  }
  return t(notice.key, notice);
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

  const visible = (rows || []).filter((row) => (view === "mine" ? row.confirmedByMe : true));
  const isAdmin = session.user.role === "admin";
  const canSeeMembers = isAdmin || session.user.role === "trainer";
  const roleKey = session.user.role === "admin" || session.user.role === "trainer" ? "role." + session.user.role : "role.member";

  return (
    <Container className="py-3">
      <Stack direction="horizontal" gap={3} className="mb-3 flex-wrap">
        <div className="me-auto">
          <h1 className="h3 mb-1">{t("app.title")}</h1>
          <div>
            {session.user.name} · {t(roleKey)}
          </div>
          {isMember && pass ? (
            <div>
              {pass.issued > 0 ? t("pass.line", { count: pass.remaining }) : t("pass.empty")}{" "}
              <Button variant="link" className="p-0 align-baseline" onClick={openOwnHistory}>
                {t("pass.history")}
              </Button>
            </div>
          ) : null}
        </div>
        <Button variant="outline-secondary" onClick={signOut}>
          {t("board.logout")}
        </Button>
        <LanguageSwitch />
      </Stack>

      <Stack direction="horizontal" gap={2} className="mb-3 flex-wrap">
        {isAdmin ? <Button onClick={() => setCreating(true)}>{t("board.new")}</Button> : null}
        {canSeeMembers ? (
          <Button variant="outline-primary" onClick={onOpenMembers}>
            {t("members.title")}
          </Button>
        ) : null}
        <ButtonGroup aria-label={t("board.which")}>
          <Button variant={view === "all" ? "primary" : "outline-primary"} onClick={() => setView("all")}>
            {t("board.all")}
          </Button>
          <Button variant={view === "mine" ? "primary" : "outline-primary"} onClick={() => setView("mine")}>
            {t("board.mine")}
          </Button>
          <Button variant={showPast ? "primary" : "outline-primary"} onClick={() => setShowPast((current) => !current)}>
            {t("board.previous")}
          </Button>
        </ButtonGroup>
      </Stack>

      {notice ? <Alert variant="success">{noticeText(t, locale, notice)}</Alert> : null}
      {error ? <Alert variant="danger">{translateError(t, error)}</Alert> : null}
      {rows === null && !error ? <p>{t("board.loading")}</p> : null}
      {rows && visible.length === 0 ? (
        <p>{view === "mine" ? t("board.emptyMine") : showPast ? t("board.emptyAll") : t("board.emptyUpcoming")}</p>
      ) : null}
      {visible.map((row) => (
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

      <CreateDialog open={creating} token={session.token} onDismiss={() => setCreating(false)} onCreated={onCreated} />
      <Modal show={historyOpen} onHide={() => setHistoryOpen(false)}>
        <Modal.Header closeButton>
          <Modal.Title>{t("pass.history")}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <PassHistory events={ownEvents} />
        </Modal.Body>
      </Modal>
    </Container>
  );
}
