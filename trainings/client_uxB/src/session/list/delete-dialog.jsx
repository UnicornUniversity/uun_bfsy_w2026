import { useState } from "react";
import { Button, Modal } from "react-bootstrap";
import { formatStart } from "../../format.js";
import { useI18n } from "../../i18n.jsx";
import { useSessionList } from "../use-session-list.js";

export function DeleteDialog({ session, onHide, onDeleted }) {
  const { t } = useI18n();
  const { handlerMap } = useSessionList();
  const [deleting, setDeleting] = useState(false);
  const when = formatStart(session.start, t);
  const copyKey = session.recurrence !== "none" ? "row.confirmDeleteSeries" : "row.confirmDelete";

  async function confirm() {
    setDeleting(true);
    try {
      const result = await handlerMap.remove(session);
      onDeleted(result);
    } catch {
      setDeleting(false);
    }
  }

  return (
    <Modal
      show
      onHide={() => {
        if (!deleting) onHide();
      }}
    >
      <Modal.Header closeButton>
        <Modal.Title>{t("row.confirmDeleteTitle")}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {t(copyKey, {
          name: session.name,
          when: when.day + " · " + when.time,
        })}
      </Modal.Body>
      <Modal.Footer>
        <Button type="button" variant="outline-secondary" disabled={deleting} onClick={onHide}>
          {t("dialog.cancel")}
        </Button>
        <Button type="button" variant="danger" disabled={deleting} onClick={confirm}>
          {deleting ? t("row.deleting") : t("row.delete")}
        </Button>
      </Modal.Footer>
    </Modal>
  );
}
