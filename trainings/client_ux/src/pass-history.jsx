import { formatStart } from "./format.js";
import { useI18n } from "./i18n.jsx";

function entryWord(t, locale, count) {
  if (locale === "cs") {
    if (count === 1) return t("unit.entry");
    if (count >= 2 && count <= 4) return t("unit.entries");
    return t("unit.entriesMany");
  }
  return count === 1 ? t("unit.entry") : t("unit.entries");
}

function happened(iso, t) {
  if (!iso) return { date: "", time: "" };
  const date = new Date(iso);
  const when = formatStart(iso, t);
  return {
    date: date.getDate() + ". " + (date.getMonth() + 1) + ". " + date.getFullYear(),
    time: when.time,
    short: when.day + " " + when.time,
  };
}

function kindKey(type) {
  if (type === "issue") return "pass.event.issue";
  if (type === "refund") return "pass.event.refund";
  if (type === "revoke") return "pass.event.revoke";
  return "pass.event.use";
}

export function PassHistory({ events }) {
  const { locale, t } = useI18n();
  if (!events) return <p className="hint">{t("pass.historyLoading")}</p>;
  if (events.length === 0) return <p className="hint">{t("pass.historyEmpty")}</p>;
  return (
    <ol className="pass-history">
      {events.map((event) => {
        const when = happened(event.createdAt, t);
        const training = event.sessionStart ? happened(event.sessionStart, t) : null;
        const taken = event.delta < 0;
        const mark = taken ? "−" + Math.abs(event.delta) : "+" + event.delta;
        return (
          <li key={event.id} className={"pass-event is-" + event.type}>
            <span className="pass-mark" aria-hidden="true" />
            <div className="pass-body">
              <p className="pass-when">
                {when.date}
                <span className="pass-clock">{when.time}</span>
              </p>
              <p className="pass-kind">{t(kindKey(event.type))}</p>
              {event.sessionName ? (
                <p className="pass-detail">
                  {event.sessionName}
                  {training ? " · " + training.short : ""}
                </p>
              ) : null}
              <p className="pass-after">
                {t("pass.balance", { count: event.remainingAfter, unit: entryWord(t, locale, event.remainingAfter) })}
              </p>
            </div>
            <p className="pass-delta">{mark}</p>
          </li>
        );
      })}
    </ol>
  );
}

export function entryLabel(t, locale, count) {
  return count + " " + entryWord(t, locale, count);
}

export function remainingOnPass(t, locale, count) {
  return t("pass.onPass", { count, unit: entryWord(t, locale, count) });
}
