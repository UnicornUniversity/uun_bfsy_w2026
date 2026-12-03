import { Button, ButtonGroup } from "react-bootstrap";
import { useI18n } from "./i18n.jsx";

export function LanguageSwitch() {
  const { locale, setLocale, t } = useI18n();
  return (
    <ButtonGroup aria-label={t("lang.label")} size="sm">
      <Button variant={locale === "cs" ? "primary" : "outline-primary"} aria-pressed={locale === "cs"} onClick={() => setLocale("cs")}>
        CS
      </Button>
      <Button variant={locale === "en" ? "primary" : "outline-primary"} aria-pressed={locale === "en"} onClick={() => setLocale("en")}>
        EN
      </Button>
    </ButtonGroup>
  );
}
