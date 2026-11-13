import { useI18n } from "../../i18n.jsx";

export function DaySection({ group, children }) {
  const { t } = useI18n();
  const date = new Date(group.start);
  return (
    <section id={"day-" + group.key} className="uxb-day">
      <h2>
        {t("day.long." + date.getDay())} {date.getDate() + ". " + (date.getMonth() + 1) + "."}
      </h2>
      {children}
    </section>
  );
}
