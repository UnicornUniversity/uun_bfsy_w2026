import { useState } from "react";
import { Button, Spinner } from "react-bootstrap";
import { useAuth } from "../../auth/use-auth.js";
import { sessionUnit, useI18n } from "../../i18n.jsx";
import { AppNavbar } from "../../ui/navbar.jsx";
import { AsyncRegion } from "../../ui/async-region.jsx";
import { asyncView } from "../../ui/async-view.js";
import { useToasts } from "../../ui/toasts.jsx";
import { groupByDay } from "../group-by-day.js";
import { useSettings } from "../../settings/provider.jsx";
import { usePass } from "../use-pass.js";
import { useSessionList } from "../use-session-list.js";
import { AttendanceModal } from "./attendance-modal.jsx";
import { Card } from "./card.jsx";
import { CreateModal } from "./create-modal.jsx";
import { DayNav } from "./day-nav.jsx";
import { DaySection } from "./day-section.jsx";
import { DeleteDialog } from "./delete-dialog.jsx";
import { PassHistoryModal } from "./pass-history-modal.jsx";
import { Toolbar } from "./toolbar.jsx";

export function View({ onOpenMembers, onOpenLogs }) {
  const { session } = useAuth();
  const { locale, t } = useI18n();
  const { show } = useToasts();
  const { state, data, error, scope, handlerMap } = useSessionList();
  const pass = usePass();
  const { settings } = useSettings();
  const [dialog, setDialog] = useState(null);
  const [creating, setCreating] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);

  const rows = scope === "mine" && Array.isArray(data) ? data.filter((row) => row.confirmedByMe) : data || [];
  const visible = rows.slice().sort((a, b) => new Date(a.start) - new Date(b.start));
  const groups = groupByDay(visible);

  const role = session.user.role;
  const roleKey = role === "admin" || role === "trainer" ? "role." + role : "role.member";
  const passView = asyncView(pass.state, pass.data);
  let chip = null;
  if (role === "member" && settings.passesEnabled) {
    if (passView === "pending") {
      chip = <Spinner animation="border" size="sm" />;
    } else if (passView !== "error") {
      const text =
        pass.data && pass.data.issued > 0 ? t("pass.line", { count: pass.data.remaining }) : t("pass.empty");
      chip = (
        <span className="d-inline-flex align-items-center gap-2">
          {text}
          {passView === "stale-pending" ? <Spinner animation="border" size="sm" /> : null}
          <Button type="button" variant="outline-secondary" size="sm" onClick={() => setHistoryOpen(true)}>
            {t("pass.history")}
          </Button>
        </span>
      );
    }
  }

  const identity = (
    <div>
      <div>
        {session.user.name}
        <span> · {t(roleKey)}</span>
      </div>
      {chip}
    </div>
  );

  const emptyMessage =
    scope === "mine" ? t("board.emptyMine") : scope === "past" ? t("board.emptyAll") : t("board.emptyUpcoming");

  return (
    <>
      <AppNavbar identity={identity} toolbar={<Toolbar onOpenMembers={onOpenMembers} onOpenLogs={onOpenLogs} onCreate={() => setCreating(true)} />} />
      <main className="uxb-page">
        <div className="container uxb-shell py-3">
          <AsyncRegion
            state={state}
            data={data}
            error={error}
            pendingLabel={t("board.loading")}
            onReload={handlerMap.reload}
            onStaleError={(message) => show({ message, variant: "danger" })}
          >
            {visible.length === 0 ? <p>{emptyMessage}</p> : null}
            <DayNav groups={groups} />
            {groups.map((group) => (
              <DaySection key={group.key} group={group}>
                {group.rows.map((row) => (
                  <Card
                    key={row.id}
                    session={row}
                    onAttendance={(next) => setDialog({ kind: "attendance", session: next })}
                    onDelete={(next) => setDialog({ kind: "delete", session: next })}
                  />
                ))}
              </DaySection>
            ))}
          </AsyncRegion>
        </div>
      </main>
      {creating ? (
        <CreateModal
          onHide={() => setCreating(false)}
          onCreated={(count) => {
            setCreating(false);
            if (count == null) return;
            if (count === 1) {
              show({ message: t("notice.added") });
            } else {
              show({ message: t("notice.addedMany", { count, unit: sessionUnit(t, locale, count) }) });
            }
          }}
        />
      ) : null}
      {dialog && dialog.kind === "attendance" ? (
        <AttendanceModal session={dialog.session} onHide={() => setDialog(null)} />
      ) : null}
      {dialog && dialog.kind === "delete" ? (
        <DeleteDialog
          session={dialog.session}
          onHide={() => setDialog(null)}
          onDeleted={(result) => {
            setDialog(null);
            show({ message: t("notice.deleted", { name: result.name }) });
          }}
        />
      ) : null}
      {historyOpen ? <PassHistoryModal onHide={() => setHistoryOpen(false)} /> : null}
    </>
  );
}
