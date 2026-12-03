import { createVisualComponent, useMemo, useState } from "uu5g05";
import Uu5Elements from "uu5g05-elements";
import Uu5Tiles from "uu5tilesg02";
import Uu5TilesElements from "uu5tilesg02-elements";
import { InstanceHeader } from "../../instance-header.jsx";
import { useAuth } from "../../auth/use-auth.js";
import { useAppLsi } from "../../lsi/import-lsi.js";
import { Session, visibleSessions } from "../../utils/session.js";
import { sessionOf } from "../row.js";
import { useSessionList } from "../use-session-list.js";
import { SessionActionContext } from "./actions.jsx";
import { AttendanceModal } from "./attendance-modal.jsx";
import { CreateModal } from "./create-modal.jsx";
import { DeleteDialog } from "./delete-dialog.jsx";
import { Tile } from "./tile.jsx";

const View = createVisualComponent({
  uu5Tag: "Gym.Session.List.View",
  render(props) {
    const lsi = useAppLsi(["session", "list"]);
    const { session, signOut } = useAuth();
    const { state, data, error, scope, setScope, handlerMap } =
      useSessionList();
    const [sorterList, setSorterList] = useState([
      { key: Session.Keys.START, ascending: true },
    ]);
    const [attendance, openAttendance] = Uu5Elements.useModal();
    const [removeModal, openDelete] = Uu5Elements.useModal();
    const [createModal, openCreate] = Uu5Elements.useModal();
    const actionValue = {
      onAttendance: (row) => openAttendance({ session: row }),
      onDelete: (row) => openDelete({ session: row }),
    };
    const role = session && session.user.role;
    const staff = role === "admin" || role === "trainer";
    const rows = visibleSessions(data, scope);

    const sorterDefinitionList = useMemo(
      () => [
        {
          key: Session.Keys.START,
          label: lsi.start,
          sort: (a, b) =>
            new Date(sessionOf(a).start) - new Date(sessionOf(b).start),
        },
        {
          key: Session.Keys.NAME,
          label: lsi.name,
          sort: (a, b) =>
            sessionOf(a).name.localeCompare(sessionOf(b).name, "cs"),
        },
        {
          key: Session.Keys.TRAINER,
          label: lsi.trainer,
          sort: (a, b) =>
            sessionOf(a).trainer.localeCompare(sessionOf(b).trainer, "cs"),
        },
      ],
      [lsi],
    );

    const actionList = [
      scopeButton(lsi.all, Session.Scope.ALL, scope, setScope),
      scopeButton(lsi.mine, Session.Scope.MINE, scope, setScope),
      scopeButton(lsi.past, Session.Scope.PAST, scope, setScope),
    ];
    if (staff)
      actionList.push({
        children: lsi.members,
        collapsed: true,
        onClick: props.onOpenMembers,
      });
    if (role === "admin") {
      actionList.push({
        children: lsi.create,
        collapsed: false,
        colorScheme: "positive",
        significance: "common",
        onClick: () => openCreate(),
      });
    }
    actionList.push({
      children: lsi.signOut,
      collapsed: true,
      onClick: () => signOut(),
    });
    actionList.push({
      component: <Uu5Elements.LanguageSelector languageList={["cs", "en"]} />,
      collapsed: false,
    });

    return (
      <SessionActionContext.Provider value={actionValue}>
        <Uu5Tiles.ControllerProvider
          data={rows}
          itemIdentifier="id"
          sorterDefinitionList={sorterDefinitionList}
          sorterList={sorterList}
          onSorterChange={(event) => setSorterList(event.data.sorterList)}
        >
          <Uu5Elements.Block
            nestingLevel="route"
            header={<InstanceHeader subtitle={lsi.title} />}
            headerType="title"
            card="full"
            colorScheme="building"
            significance="distinct"
            actionList={actionList}
          >
            {state === "pending" ? <Uu5Elements.Pending /> : null}
            {state === "error" ? (
              <div>
                <Uu5Elements.Text>
                  {error && error.message ? error.message : lsi.loadFailed}
                </Uu5Elements.Text>
                <Uu5Elements.Button onClick={() => handlerMap.reload()}>
                  {lsi.retry}
                </Uu5Elements.Button>
              </div>
            ) : null}
            {state === "ready" ? (
              <Uu5TilesElements.Grid
                emptyState={lsi.empty}
                virtualization="none"
                tileMinWidth={280}
                tileMaxWidth={400}
                horizontalGap={8}
                verticalGap={8}
              >
                {(tileProps) => <Tile {...tileProps} />}
              </Uu5TilesElements.Grid>
            ) : null}
          </Uu5Elements.Block>
        </Uu5Tiles.ControllerProvider>
        {attendance.open ? (
          <AttendanceModal {...attendance} onCancel={attendance.onClose} />
        ) : null}
        {removeModal.open ? (
          <DeleteDialog
            {...removeModal}
            onCancel={removeModal.onClose}
            onConfirm={async () => {
              await handlerMap.remove(removeModal.session.id);
              removeModal.onClose();
            }}
          />
        ) : null}
        {createModal.open ? (
          <CreateModal {...createModal} onCancel={createModal.onClose} />
        ) : null}
      </SessionActionContext.Provider>
    );
  },
});

function scopeButton(children, value, scope, setScope) {
  const active = scope === value;
  return {
    children,
    significance: "common",
    collapsed: !active,
    onClick: () => setScope(value),
  };
}

export { View };
