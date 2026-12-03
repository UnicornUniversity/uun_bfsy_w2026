import { Button, ButtonGroup } from "react-bootstrap";
import { useAuth } from "../../auth/use-auth.js";
import { useI18n } from "../../i18n.jsx";
import { ReloadButton } from "../../ui/reload-button.jsx";
import { useSessionList } from "../use-session-list.js";

export function Toolbar({ onOpenMembers, onOpenLogs, onCreate }) {
  const { session } = useAuth();
  const { t } = useI18n();
  const { state, data, scope, setScope, handlerMap } = useSessionList();
  const role = session.user.role;

  return (
    <>
      <ButtonGroup role="group" aria-label={t("board.which")}>
        <Button
          type="button"
          variant={scope === "all" ? "primary" : "outline-secondary"}
          aria-pressed={scope === "all"}
          onClick={() => setScope("all")}
        >
          {t("board.all")}
        </Button>
        <Button
          type="button"
          variant={scope === "mine" ? "primary" : "outline-secondary"}
          aria-pressed={scope === "mine"}
          onClick={() => setScope("mine")}
        >
          {t("board.mine")}
        </Button>
        <Button
          type="button"
          variant={scope === "past" ? "primary" : "outline-secondary"}
          aria-pressed={scope === "past"}
          onClick={() => setScope("past")}
        >
          {t("board.previous")}
        </Button>
      </ButtonGroup>
      {role === "admin" ? (
        <Button type="button" variant="outline-secondary" onClick={onCreate}>
          {t("board.new")}
        </Button>
      ) : null}
      {role === "admin" || role === "trainer" ? (
        <Button type="button" variant="outline-secondary" onClick={onOpenMembers}>
          {t("members.title")}
        </Button>
      ) : null}
      {role === "admin" ? (
        <Button type="button" variant="outline-secondary" onClick={onOpenLogs}>
          {t("logs.open")}
        </Button>
      ) : null}
      <ReloadButton state={state} hasData={data != null} onReload={() => handlerMap.reload()} />
    </>
  );
}
