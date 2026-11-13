import { Button, ButtonGroup } from "react-bootstrap";
import { useI18n } from "../i18n.jsx";

export function LanguageSwitch() {
  const { locale, setLocale, t } = useI18n();
  return (
    <ButtonGroup role="group" aria-label={t("lang.label")}>
      <Button
        variant={locale === "cs" ? "primary" : "outline-secondary"}
        aria-pressed={locale === "cs"}
        onClick={() => setLocale("cs")}
      >
        CS
      </Button>
      <Button
        variant={locale === "en" ? "primary" : "outline-secondary"}
        aria-pressed={locale === "en"}
        onClick={() => setLocale("en")}
      >
        EN
      </Button>
    </ButtonGroup>
  );
}
