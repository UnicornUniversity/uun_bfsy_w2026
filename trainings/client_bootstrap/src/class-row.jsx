import { useState } from "react";
import { Alert, Badge, Button, Card, ListGroup, Modal, Stack } from "react-bootstrap";
import * as api from "./api.js";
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

function statusVariant(status) {
  if (status === "full") return "danger";
  if (status === "confirmed") return "primary";
  return "success";
}

export function ClassRow({ session, user, token, pending, onConfirm, onGuests, onLeave, onDelete, onUpdated, onPassChanged, onUnauthorized }) {
  const { locale, t } = useI18n();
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
  if (canChange && session.confirmedByMe) {
    const mine = session.myGuestCount || 0;
    action = (
      <>
        <Button variant="outline-secondary" disabled={busy} onClick={() => onLeave(session)}>
          {t("row.stay")}
        </Button>
        <GuestMenu
          value={mine}
          max={Math.min(4, mine + session.free)}
          disabled={busy}
          label={t("row.extraHint")}
          onPick={(count) => onGuests(session, count)}
        />
      </>
    );
  } else if (canChange && session.status === "full") {
    action = (
      <Button variant="outline-secondary" disabled>
        {t("row.full")}
      </Button>
    );
  } else if (canChange) {
    action = (
      <Button disabled={busy} onClick={() => onConfirm(session)}>
        {t("row.go")}
      </Button>
    );
  }

  return (
    <Card className="mb-3">
      <Card.Body>
        <Stack direction="horizontal" gap={3} className="align-items-start flex-wrap">
          <div>
            <div className="fw-semibold">{when.time}</div>
            <div className="text-secondary">{when.day}</div>
          </div>
          <div className="me-auto">
            <Card.Title className="h5 mb-1">{session.name}</Card.Title>
            <Card.Text className="mb-0 text-secondary">
              {session.trainer} · {session.room} · {t("row.minutes", { count: session.durationMin })}
            </Card.Text>
          </div>
          <div className="text-end">
            <Badge bg={statusVariant(session.status)}>
              {session.taken}/{session.capacity}
            </Badge>
            <div>
              {t("status." + (session.status === "full" || session.status === "confirmed" ? session.status : "open"))}
              {session.confirmedByMe && session.myGuestCount > 0 ? " +" + session.myGuestCount : ""}
            </div>
            {session.myPayment === "pass" || session.myPayment === "door" ? (
              <div className="text-secondary">{t(session.myPayment === "pass" ? "pass.used" : "pass.door")}</div>
            ) : null}
          </div>
        </Stack>
        <Stack direction="horizontal" gap={2} className="mt-3 flex-wrap">
          {action}
          {canSee ? (
            <Button variant="outline-secondary" onClick={openAttendance}>
              {t("row.attendance")}
            </Button>
          ) : null}
          {canDelete ? (
            <Button variant="outline-danger" disabled={busy} onClick={() => setConfirmingDelete(true)}>
              {t("row.delete")}
            </Button>
          ) : null}
        </Stack>
      </Card.Body>

      <Modal show={open} onHide={() => setOpen(false)}>
        <Modal.Header closeButton>
          <Modal.Title>{t("row.attendance")}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Stack direction="horizontal" className="mb-3">
            <div className="me-auto">
              <div>{session.name}</div>
              <div className="text-secondary">
                {when.day} · {when.time}
              </div>
            </div>
            <div>
              {session.taken}/{session.capacity}
            </div>
          </Stack>
          {rosterError ? <Alert variant="danger">{translateError(t, rosterError)}</Alert> : null}
          {people === null ? <p>{t("row.loadingAttendance")}</p> : null}
          {people && people.length === 0 ? <p>{t("row.nobody")}</p> : null}
          {people && people.length > 0 ? (
            <ListGroup>
              {people.map((item) => {
                const guest = item.guestCount > 0 ? extraLabel(t, locale, item.guestCount) : "";
                const payment = seesPasses && item.user && item.user.role === "member" ? (item.payment === "pass" ? "pass" : "door") : "";
                return (
                  <ListGroup.Item key={item.id} className="d-flex justify-content-between align-items-center gap-3">
                    <div>
                      <div>{item.user ? item.user.name : t("row.unknown")}</div>
                      {guest || payment ? (
                        <div className="text-secondary">
                          {guest}
                          {guest && payment ? " · " : null}
                          {payment ? t(payment === "pass" ? "pass.used" : "pass.noEntries") : null}
                        </div>
                      ) : null}
                    </div>
                    {canManage ? (
                      <Button variant="outline-secondary" size="sm" disabled={removingId === item.id} onClick={() => remove(item.id)}>
                        {removingId === item.id ? t("row.removing") : t("row.remove")}
                      </Button>
                    ) : null}
                  </ListGroup.Item>
                );
              })}
            </ListGroup>
          ) : null}
          {people && session.othersCount > 0 ? <p className="text-secondary mt-3">{t("row.anonymous", { count: session.othersCount })}</p> : null}
        </Modal.Body>
      </Modal>

      <Modal show={confirmingDelete} onHide={() => { if (!deleting) setConfirmingDelete(false); }}>
        <Modal.Header closeButton>
          <Modal.Title>{t("row.confirmDeleteTitle")}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {t(session.recurrence === "none" ? "row.confirmDelete" : "row.confirmDeleteSeries", {
            name: session.name,
            when: when.day + " · " + when.time,
          })}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="outline-secondary" disabled={deleting} onClick={() => setConfirmingDelete(false)}>
            {t("dialog.cancel")}
          </Button>
          <Button variant="danger" disabled={deleting} onClick={confirmDelete}>
            {deleting ? t("row.deleting") : t("row.delete")}
          </Button>
        </Modal.Footer>
      </Modal>
    </Card>
  );
}
