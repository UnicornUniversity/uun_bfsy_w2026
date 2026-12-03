import { Component, useState } from "react";
import { Button } from "react-bootstrap";
import { useI18n } from "../i18n.jsx";
import { logReporter } from "./report.js";

function CrashBody() {
  const { t } = useI18n();
  const [armed, setArmed] = useState(false);
  if (armed) throw new Error("The log panel crashed on purpose.");
  return (
    <Button type="button" variant="outline-danger" onClick={() => setArmed(true)}>
      {t("logs.crash")}
    </Button>
  );
}

function Fallback({ written, onReset }) {
  const { t } = useI18n();
  const key = written == null ? "logs.loading" : written ? "logs.crashed" : "logs.notWritten";
  return (
    <div>
      <p>{t(key)}</p>
      <Button type="button" variant="outline-secondary" onClick={onReset}>
        {t("logs.again")}
      </Button>
    </div>
  );
}

class PanelBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null, written: null };
    this.reset = this.reset.bind(this);
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error) {
    const entry = { kind: "error", name: "ui", message: error.message };
    if (typeof error.stack === "string") entry.stack = error.stack;
    logReporter.report(entry).then((written) => {
      this.setState({ written });
      if (written && this.props.onLogged) this.props.onLogged();
    });
  }

  reset() {
    this.setState({ error: null, written: null });
  }

  render() {
    if (this.state.error) return <Fallback written={this.state.written} onReset={this.reset} />;
    return this.props.children;
  }
}

export function CrashPanel({ onLogged }) {
  return (
    <PanelBoundary onLogged={onLogged}>
      <CrashBody />
    </PanelBoundary>
  );
}
