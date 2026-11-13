import { useEffect, useRef } from "react";
import { Button, Container, Navbar } from "react-bootstrap";
import { useAuth } from "../auth/use-auth.js";
import { useI18n } from "../i18n.jsx";
import { LanguageSwitch } from "./language-switch.jsx";
import { ThemeSwitch } from "./theme-switch.jsx";

export function AppNavbar({ identity, toolbar }) {
  const { signOut } = useAuth();
  const { t } = useI18n();
  const ref = useRef(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    const write = () => {
      document.documentElement.style.setProperty("--uxb-navbar-height", node.offsetHeight + "px");
    };
    write();
    const observer = new ResizeObserver(write);
    observer.observe(node);
    return () => {
      observer.disconnect();
      document.documentElement.style.setProperty("--uxb-navbar-height", "0px");
    };
  }, []);

  return (
    <Navbar ref={ref} fixed="top" className="border-bottom">
      <Container className="flex-column align-items-stretch">
        <div className="d-flex flex-wrap align-items-start justify-content-between gap-3 py-1">
          <div>
            <Navbar.Brand className="mb-0">{t("app.title")}</Navbar.Brand>
            {identity}
          </div>
          <div className="d-flex flex-wrap align-items-center gap-2" style={{ minWidth: 0 }}>
            <ThemeSwitch />
            <LanguageSwitch />
            <Button variant="outline-secondary" type="button" onClick={signOut}>
              {t("board.logout")}
            </Button>
          </div>
        </div>
        {toolbar ? <div className="d-flex flex-wrap gap-2 pb-2">{toolbar}</div> : null}
      </Container>
    </Navbar>
  );
}
