import { Button } from "react-bootstrap";
import { useI18n } from "../../i18n.jsx";
import { ReloadButton } from "../../ui/reload-button.jsx";
import { useMemberList } from "../use-member-list.js";

export function Toolbar({ onBack }) {
  const { t } = useI18n();
  const { state, data, handlerMap } = useMemberList();

  return (
    <>
      <Button type="button" variant="outline-secondary" onClick={onBack}>
        {t("members.back")}
      </Button>
      <ReloadButton state={state} hasData={data != null} onReload={() => handlerMap.reload()} />
    </>
  );
}
