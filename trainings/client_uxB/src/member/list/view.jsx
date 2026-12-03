import { useState } from "react";
import { useAuth } from "../../auth/use-auth.js";
import { useI18n } from "../../i18n.jsx";
import { AppNavbar } from "../../ui/navbar.jsx";
import { AsyncRegion } from "../../ui/async-region.jsx";
import { useToasts } from "../../ui/toasts.jsx";
import { useMemberList } from "../use-member-list.js";
import { GrantDialog } from "./grant-dialog.jsx";
import { HistoryModal } from "./history-modal.jsx";
import { RevokeDialog } from "./revoke-dialog.jsx";
import { Table } from "./table.jsx";
import { Toolbar } from "./toolbar.jsx";

export function View({ onBack }) {
  const { session } = useAuth();
  const { t } = useI18n();
  const { show } = useToasts();
  const { state, data, error, handlerMap } = useMemberList();
  const [dialog, setDialog] = useState(null);
  const role = session.user.role;
  const roleKey = role === "admin" || role === "trainer" ? "role." + role : "role.member";

  const identity = (
    <div>
      {session.user.name}
      <span> · {t(roleKey)}</span>
    </div>
  );

  return (
    <>
      <AppNavbar identity={identity} toolbar={<Toolbar onBack={onBack} />} />
      <main className="uxb-page">
        <div className="container uxb-shell py-3">
          <AsyncRegion
            state={state}
            data={data}
            error={error}
            pendingLabel={t("members.loading")}
            onReload={handlerMap.reload}
            onStaleError={(message) => show({ message, variant: "danger" })}
          >
            {data && data.length === 0 ? <p>{t("members.empty")}</p> : null}
            {data && data.length > 0 ? (
              <Table
                members={data}
                onHistory={(member) => setDialog({ kind: "history", member })}
                onGrant={(member) => setDialog({ kind: "grant", member })}
                onRevoke={(member) => setDialog({ kind: "revoke", member })}
              />
            ) : null}
          </AsyncRegion>
        </div>
      </main>
      {dialog && dialog.kind === "grant" ? (
        <GrantDialog
          member={dialog.member}
          onHide={() => setDialog(null)}
          onGranted={(pass) => {
            setDialog(null);
            show({ message: t("pass.added", { name: dialog.member.name, count: pass.remaining }) });
          }}
        />
      ) : null}
      {dialog && dialog.kind === "revoke" ? (
        <RevokeDialog
          member={dialog.member}
          onHide={() => setDialog(null)}
          onRevoked={(pass) => {
            setDialog(null);
            show({ message: t("pass.revoked", { name: dialog.member.name, count: pass.remaining }) });
          }}
        />
      ) : null}
      {dialog && dialog.kind === "history" ? (
        <HistoryModal member={dialog.member} onHide={() => setDialog(null)} />
      ) : null}
    </>
  );
}
