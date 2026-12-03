import { useEffect, useRef, useState } from "react";
import { Button, Container, Navbar } from "react-bootstrap";
import { useAuth } from "../auth/use-auth.js";
import { useSettings, visibleTitle } from "../settings/provider.jsx";
import { useI18n } from "../i18n.jsx";
import { InstallButton } from "./install-button.jsx";
import { LanguageSwitch } from "./language-switch.jsx";
import { SettingsModal } from "./settings-modal.jsx";

export function AppNavbar({ identity, toolbar }) {
  const { session, signOut } = useAuth();
  const { settings } = useSettings();
  const { t } = useI18n();
  const ref = useRef(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const staff = session && (session.user.role === "admin" || session.user.role === "trainer");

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
    <>
    <Navbar ref={ref} fixed="top" expand="lg" className="border-bottom">
      <Container fluid className="uxb-shell align-items-start">
        <div className="d-flex align-items-start flex-grow-1 min-w-0 py-1">
          <div className="me-auto min-w-0">
            <Navbar.Brand className="mb-0 py-0">{visibleTitle(settings, t)}</Navbar.Brand>
            {identity}
          </div>
          <Navbar.Toggle aria-controls="uxb-nav" label={t("nav.menu")} className="ms-2" />
        </div>
        <Navbar.Collapse id="uxb-nav">
          <div className="d-flex flex-column gap-2 w-100 py-2 py-lg-1">
            <div className="d-flex flex-wrap align-items-center gap-2 justify-content-lg-end">
              {staff ? (
                <Button type="button" variant="outline-secondary" onClick={() => setSettingsOpen(true)}>
                  {t("settings.open")}
                </Button>
              ) : null}
              <InstallButton />
              <LanguageSwitch />
              <Button variant="outline-secondary" type="button" onClick={signOut}>
                {t("board.logout")}
              </Button>
            </div>
            {toolbar ? (
              <div className="d-flex flex-wrap align-items-center gap-2 justify-content-lg-end">{toolbar}</div>
            ) : null}
          </div>
        </Navbar.Collapse>
      </Container>
      </Navbar>
      {settingsOpen ? <SettingsModal onHide={() => setSettingsOpen(false)} /> : null}
    </>
  );
}
