import { useState } from "react";
import { Button, Modal } from "react-bootstrap";
import { translateError, useI18n } from "../../i18n.jsx";
import { useToasts } from "../../ui/toasts.jsx";
import { useMemberList } from "../use-member-list.js";

export function RevokeDialog({ member, onHide, onRevoked }) {
  const { t } = useI18n();
  const { show } = useToasts();
  const { handlerMap } = useMemberList();
  const [pending, setPending] = useState(false);

  async function confirm() {
    setPending(true);
    try {
      const pass = await handlerMap.revoke(member.id);
      if (pass == null) return;
      onRevoked(pass);
    } catch (error) {
      show({ message: translateError(t, error), variant: "danger" });
      setPending(false);
    }
  }

  return (
    <Modal
      show
      onHide={() => {
        if (!pending) onHide();
      }}
    >
      <Modal.Header closeButton>
        <Modal.Title>{t("pass.confirmRevokeTitle")}</Modal.Title>
      </Modal.Header>
      <Modal.Body>{t("pass.confirmRevoke", { name: member.name })}</Modal.Body>
      <Modal.Footer>
        <Button type="button" variant="outline-secondary" disabled={pending} onClick={onHide}>
          {t("dialog.cancel")}
        </Button>
        <Button type="button" variant="danger" disabled={pending} onClick={confirm}>
          {pending ? t("pass.revoking") : t("pass.revoke")}
        </Button>
      </Modal.Footer>
    </Modal>
  );
}
