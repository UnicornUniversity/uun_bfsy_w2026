import { useEffect, useState } from "react";
import { Button } from "react-bootstrap";
import { useI18n } from "../i18n.jsx";
import { useToasts } from "./toasts.jsx";

export function isInstalledApp() {
  if (typeof window === "undefined") return false;
  const browser = window.matchMedia?.("(display-mode: browser)")?.matches;
  if (browser === false) return true;
  return window.navigator.standalone === true;
}

export function InstallButton() {
  const { t } = useI18n();
  const { show } = useToasts();
  const [installed, setInstalled] = useState(isInstalledApp);
  const [prompt, setPrompt] = useState(null);

  useEffect(() => {
    const onPrompt = (event) => {
      event.preventDefault();
      setPrompt(event);
    };
    const onInstalled = () => {
      setInstalled(true);
      setPrompt(null);
    };
    const media = window.matchMedia?.("(display-mode: browser)");
    const onMode = () => setInstalled(isInstalledApp());
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    media?.addEventListener("change", onMode);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
      media?.removeEventListener("change", onMode);
    };
  }, []);

  if (installed) return null;

  async function onClick() {
    if (!prompt) {
      show({ message: t("install.manual"), variant: "success" });
      return;
    }
    prompt.prompt();
    try {
      await prompt.userChoice;
    } finally {
      setPrompt(null);
    }
  }

  return (
    <Button type="button" variant="outline-secondary" onClick={onClick}>
      {t("install.action")}
    </Button>
  );
}
