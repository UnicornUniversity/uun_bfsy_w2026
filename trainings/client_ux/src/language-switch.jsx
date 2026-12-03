import { useI18n } from "./i18n.jsx";

export function LanguageSwitch() {
  const { locale, setLocale, t } = useI18n();
  return (
    <div className="switch lang" role="group" aria-label={t("lang.label")}>
      <button type="button" aria-pressed={locale === "cs"} aria-label="Čeština" onClick={() => setLocale("cs")}>
        CS
      </button>
      <button type="button" aria-pressed={locale === "en"} aria-label="English" onClick={() => setLocale("en")}>
        EN
      </button>
    </div>
  );
}
