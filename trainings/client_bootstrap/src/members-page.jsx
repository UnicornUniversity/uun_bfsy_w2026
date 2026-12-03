import { useEffect, useState } from "react";
import { Alert, Button, Container, Modal, Stack } from "react-bootstrap";
import * as api from "./api.js";
import { PassHistory, remainingOnPass } from "./pass-history.jsx";
import { translateError, useI18n } from "./i18n.jsx";
import { LanguageSwitch } from "./language-switch.jsx";

export function MembersPage({ session, signOut, onUnauthorized, onBack }) {
  const { locale, t } = useI18n();
  const token = session.token;
  const [members, setMembers] = useState(null);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [openId, setOpenId] = useState("");
  const [events, setEvents] = useState(null);
  const [busy, setBusy] = useState(null);
  const [pending, setPending] = useState(null);

  async function load() {
    const data = await api.listMembers(token);
    setMembers(data.itemList);
  }

  useEffect(() => {
    let cancelled = false;
    setError(null);
    api
      .listMembers(token)
      .then((data) => {
        if (!cancelled) setMembers(data.itemList);
      })
      .catch((err) => {
        if (cancelled) return;
        if (err.status === 401) onUnauthorized();
        else setError(err);
      });
    return () => {
      cancelled = true;
    };
  }, [token, onUnauthorized]);

  async function refreshHistory(memberId) {
    if (openId !== memberId) return;
    const data = await api.listPassEvents(token, memberId);
    setEvents(data.itemList);
  }

  async function toggle(member) {
    if (openId === member.id) {
      setOpenId("");
      setEvents(null);
      return;
    }
    setOpenId(member.id);
    setEvents(null);
    setError(null);
    try {
      const data = await api.listPassEvents(token, member.id);
      setEvents(data.itemList);
    } catch (err) {
      if (err.status === 401) onUnauthorized();
      else setError(err);
    }
  }

  async function grant(member) {
    setBusy({ id: member.id, action: "add" });
    setError(null);
    setNotice(null);
    try {
      const pass = await api.addPass(token, member.id);
      setNotice({ key: "pass.added", name: member.name, count: pass.remaining });
      await load();
      await refreshHistory(member.id);
    } catch (err) {
      if (err.status === 401) onUnauthorized();
      else setError(err);
    } finally {
      setBusy(null);
    }
  }

  async function revoke(member) {
    setBusy({ id: member.id, action: "revoke" });
    setError(null);
    setNotice(null);
    try {
      const pass = await api.revokePass(token, member.id);
      setNotice({ key: "pass.revoked", name: member.name, count: pass.remaining });
      await load();
      await refreshHistory(member.id);
    } catch (err) {
      if (err.status === 401) onUnauthorized();
      else setError(err);
    } finally {
      setBusy(null);
    }
  }

  async function confirmPending() {
    const current = pending;
    if (!current) return;
    if (current.action === "add") await grant(current.member);
    else await revoke(current.member);
    setPending(null);
  }

  const roleKey = session.user.role === "admin" ? "role.admin" : "role.trainer";

  return (
    <Container className="py-3">
      <Stack direction="horizontal" gap={3} className="mb-3 flex-wrap">
        <div className="me-auto">
          <h1 className="h3 mb-1">{t("members.title")}</h1>
          <div>
            {session.user.name} · {t(roleKey)}
          </div>
        </div>
        <Button variant="outline-secondary" onClick={signOut}>
          {t("board.logout")}
        </Button>
        <LanguageSwitch />
      </Stack>
      <div className="mb-3">
        <Button variant="outline-primary" onClick={onBack}>
          {t("members.back")}
        </Button>
      </div>

      {notice ? <Alert variant="success">{t(notice.key, notice)}</Alert> : null}
      {error ? <Alert variant="danger">{translateError(t, error)}</Alert> : null}
      {members === null && !error ? <p>{t("members.loading")}</p> : null}
      {members && members.length === 0 ? <p>{t("members.empty")}</p> : null}
      {members && members.length > 0
        ? members.map((member) => (
            <div key={member.id} className="border-bottom py-3">
              <Stack direction="horizontal" gap={3} className="flex-wrap">
                <div className="fs-4">{member.issued > 0 ? member.remaining : "–"}</div>
                <div className="me-auto">
                  <div>{member.name}</div>
                  <div className="text-secondary">{member.issued > 0 ? remainingOnPass(t, locale, member.remaining) : t("pass.noneShort")}</div>
                </div>
                <Button variant="outline-secondary" aria-expanded={openId === member.id} onClick={() => toggle(member)}>
                  {t("pass.history")}
                </Button>
                <Button disabled={busy && busy.id === member.id} onClick={() => setPending({ member, action: "add" })}>
                  {busy && busy.id === member.id && busy.action === "add" ? t("pass.adding") : t("pass.add")}
                </Button>
                {member.remaining >= 10 ? (
                  <Button
                    variant="outline-danger"
                    disabled={busy && busy.id === member.id}
                    onClick={() => setPending({ member, action: "revoke" })}
                  >
                    {busy && busy.id === member.id && busy.action === "revoke" ? t("pass.revoking") : t("pass.revoke")}
                  </Button>
                ) : null}
              </Stack>
              {openId === member.id ? <PassHistory events={events} /> : null}
            </div>
          ))
        : null}

      <Modal
        show={Boolean(pending)}
        onHide={() => {
          if (!busy) setPending(null);
        }}
      >
        <Modal.Header closeButton>
          <Modal.Title>{pending ? t(pending.action === "add" ? "pass.confirmAddTitle" : "pass.confirmRevokeTitle") : ""}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {pending ? t(pending.action === "add" ? "pass.confirmAdd" : "pass.confirmRevoke", { name: pending.member.name }) : null}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="outline-secondary" disabled={Boolean(busy)} onClick={() => setPending(null)}>
            {t("dialog.cancel")}
          </Button>
          <Button variant={pending && pending.action === "revoke" ? "danger" : "primary"} disabled={Boolean(busy)} onClick={confirmPending}>
            {busy
              ? t(pending && pending.action === "add" ? "pass.adding" : "pass.revoking")
              : t(pending && pending.action === "add" ? "pass.add" : "pass.revoke")}
          </Button>
        </Modal.Footer>
      </Modal>
    </Container>
  );
}
