import { Button, Spinner } from "react-bootstrap";
import { useI18n } from "../i18n.jsx";

export function ReloadButton({ state, hasData, onReload }) {
  const { t } = useI18n();
  const pending = state === "pending";
  const variant = state === "error" && hasData ? "danger" : "outline-secondary";
  return (
    <Button type="button" variant={variant} disabled={pending} onClick={onReload}>
      {pending && hasData ? <Spinner animation="border" size="sm" className="me-2" /> : null}
      {t("board.reload")}
    </Button>
  );
}
