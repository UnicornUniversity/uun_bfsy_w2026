import { Button, Card, Table as BsTable } from "react-bootstrap";
import { useI18n } from "../../i18n.jsx";
import { canRevokePass } from "../can-revoke-pass.js";

function entryWord(t, locale, count) {
  if (locale === "cs") {
    if (count === 1) return t("unit.entry");
    if (count >= 2 && count <= 4) return t("unit.entries");
    return t("unit.entriesMany");
  }
  return count === 1 ? t("unit.entry") : t("unit.entries");
}

function remainingOnPass(t, locale, count) {
  return t("pass.onPass", { count, unit: entryWord(t, locale, count) });
}

export function Table({ members, onHistory, onGrant, onRevoke }) {
  const { locale, t } = useI18n();

  return (
    <Card>
      <BsTable responsive className="mb-0 align-middle">
        <caption className="visually-hidden">{t("members.title")}</caption>
        <tbody>
          {members.map((member) => (
            <tr key={member.id}>
              <td>{member.name}</td>
              <td>
                <div>{member.issued > 0 ? member.remaining : "–"}</div>
                <div className="text-secondary">
                  {member.issued > 0 ? remainingOnPass(t, locale, member.remaining) : t("pass.noneShort")}
                </div>
              </td>
              <td>
                <div className="d-flex flex-wrap gap-2 justify-content-end">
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
              </td>
            </tr>
          ))}
        </tbody>
      </BsTable>
    </Card>
  );
}
