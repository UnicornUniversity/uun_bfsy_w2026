import { useEffect, useState } from "react";
import * as api from "./api.js";
import { DialogFrame } from "./dialog-frame.jsx";
import { PassHistory, remainingOnPass } from "./pass-history.jsx";
import { translateError, useI18n } from "./i18n.jsx";
import { IconMark } from "./icons.jsx";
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
    <main className="page">
      <header className="top">
        <div className="mast">
          <div className="mast-id">
            <div className="brand">
              <span className="mark" aria-hidden="true">
                <IconMark />
              </span>
              <h1>{t("members.title")}</h1>
            </div>
            <p className="lede">
              {session.user.name}
              <span className="dot"> · </span>
              {t(roleKey)}
            </p>
          </div>
          <div className="mast-tools">
            <button className="button button-quiet" type="button" onClick={signOut}>
              {t("board.logout")}
            </button>
            <LanguageSwitch />
          </div>
        </div>
        <div className="toolbar">
          <button className="button" type="button" onClick={onBack}>
            {t("members.back")}
          </button>
        </div>
      </header>

      {notice ? (
        <p className="banner banner-ok" role="status">
          {t(notice.key, notice)}
        </p>
      ) : null}
      {error ? (
        <p className="banner" role="alert">
          {translateError(t, error)}
        </p>
      ) : null}
      {members === null && !error ? <p className="hint">{t("members.loading")}</p> : null}
      {members && members.length === 0 ? <p className="empty">{t("members.empty")}</p> : null}
      {members && members.length > 0 ? (
        <ul className="member-list">
          {members.map((member) => (
            <li key={member.id} className={"member-card" + (openId === member.id ? " is-open" : "")}>
              <div className="member-main">
                <p className={"member-count" + (member.issued > 0 ? "" : " is-empty")}>{member.issued > 0 ? member.remaining : "–"}</p>
                <div className="member-id">
                  <p className="member-name">{member.name}</p>
                  <p className="hint">{member.issued > 0 ? remainingOnPass(t, locale, member.remaining) : t("pass.noneShort")}</p>
                </div>
                <span className="member-actions">
                  <button className="button button-quiet" type="button" aria-expanded={openId === member.id} onClick={() => toggle(member)}>
                    {t("pass.history")}
                  </button>
                  <button
                    className="button button-primary"
                    type="button"
                    disabled={busy && busy.id === member.id}
                    onClick={() => setPending({ member, action: "add" })}
                  >
                    {busy && busy.id === member.id && busy.action === "add" ? t("pass.adding") : t("pass.add")}
                  </button>
                  {member.remaining >= 10 ? (
                    <button
                      className="button button-quiet"
                      type="button"
                      disabled={busy && busy.id === member.id}
                      onClick={() => setPending({ member, action: "revoke" })}
                    >
                      {busy && busy.id === member.id && busy.action === "revoke" ? t("pass.revoking") : t("pass.revoke")}
                    </button>
                  ) : null}
                </span>
              </div>
              {openId === member.id ? <PassHistory events={events} /> : null}
            </li>
          ))}
        </ul>
      ) : null}
      {pending ? (
        <DialogFrame
          title={t(pending.action === "add" ? "pass.confirmAddTitle" : "pass.confirmRevokeTitle")}
          titleId="pass-confirm-title"
          onDismiss={() => {
            if (!busy) setPending(null);
          }}
        >
          <p>{t(pending.action === "add" ? "pass.confirmAdd" : "pass.confirmRevoke", { name: pending.member.name })}</p>
          <div className="dialog-actions">
            <button className="button" type="button" disabled={Boolean(busy)} onClick={() => setPending(null)}>
              {t("dialog.cancel")}
            </button>
            <button
              className={"button " + (pending.action === "revoke" ? "button-danger" : "button-add")}
              type="button"
              disabled={Boolean(busy)}
              onClick={confirmPending}
            >
              {busy
                ? t(pending.action === "add" ? "pass.adding" : "pass.revoking")
                : t(pending.action === "add" ? "pass.add" : "pass.revoke")}
            </button>
          </div>
        </DialogFrame>
      ) : null}
    </main>
  );
}
