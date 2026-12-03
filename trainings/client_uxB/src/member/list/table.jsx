import { Button, Card } from "react-bootstrap";
import { useI18n } from "../../i18n.jsx";
import { useSettings } from "../../settings/provider.jsx";
import { canRevokePass } from "../can-revoke-pass.js";

function entryWord(t, locale, count) {
  if (locale === "cs") {
    if (count === 1) return t("unit.entry");
    if (count >= 2 && count <= 4) return t("unit.entries");
    return t("unit.entriesMany");
  }
  return count === 1 ? t("unit.entry") : t("unit.entries");
}

export function Table({ members, onHistory, onGrant, onRevoke }) {
  const { locale, t } = useI18n();
  const { settings } = useSettings();

  return (
    <div className="d-flex flex-column gap-2">
      {members.map((member) => (
        <Card key={member.id}>
          <Card.Body>
            <div className="d-flex justify-content-between align-items-baseline gap-3">
              <div className="fw-semibold">{member.name}</div>
              {settings.passesEnabled ? (
                <div className="text-secondary text-nowrap">
                  {member.issued > 0
                    ? t("pass.balance", { count: member.remaining, unit: entryWord(t, locale, member.remaining) })
                    : t("pass.noneShort")}
                </div>
              ) : null}
            </div>
            {settings.passesEnabled ? (
              <div className="d-flex flex-wrap gap-2 mt-3">
                <Button type="button" variant="outline-secondary" size="sm" onClick={() => onHistory(member)}>
                  {t("pass.history")}
                </Button>
                <Button type="button" variant="primary" size="sm" onClick={() => onGrant(member)}>
                  {t("pass.add")}
                </Button>
                {canRevokePass(member) ? (
                  <Button type="button" variant="outline-danger" size="sm" onClick={() => onRevoke(member)}>
                    {t("pass.revoke")}
                  </Button>
                ) : null}
              </div>
            ) : null}
          </Card.Body>
        </Card>
      ))}
    </div>
  );
}
