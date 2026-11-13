import { useEffect, useRef } from "react";
import { Alert, Spinner } from "react-bootstrap";
import { translateError, useI18n } from "../i18n.jsx";
import { ReloadButton } from "./reload-button.jsx";
import { asyncView } from "./async-view.js";

export function AsyncRegion({ state, data, error, pendingLabel, onReload, onStaleError, children }) {
  const { t } = useI18n();
  const view = asyncView(state, data);
  const sent = useRef(null);

  useEffect(() => {
    if (view !== "stale-error") {
      sent.current = null;
      return;
    }
    if (!onStaleError || sent.current === error) return;
    sent.current = error;
    onStaleError(translateError(t, error));
  }, [view, error, onStaleError, t]);

  if (view === "pending") {
    return (
      <div className="d-flex align-items-center gap-2 py-4" role="status">
        <Spinner animation="border" size="sm" />
        <span>{pendingLabel}</span>
      </div>
    );
  }

  if (view === "error") {
    return (
      <Alert variant="danger">
        <p className={onReload ? "mb-2" : "mb-0"}>{translateError(t, error)}</p>
        {onReload ? <ReloadButton state={state} hasData={false} onReload={onReload} /> : null}
      </Alert>
    );
  }

  return children;
}
