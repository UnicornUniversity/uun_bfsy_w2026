import { createVisualComponent, useMemo, useState } from "uu5g05";
import Uu5Elements from "uu5g05-elements";
import Uu5Tiles from "uu5tilesg02";
import Uu5TilesElements from "uu5tilesg02-elements";
import Uu5TilesControls from "uu5tilesg02-controls";
import { InstanceHeader } from "../../instance-header.jsx";
import { useAuth } from "../../auth/use-auth.js";
import { useAppLsi } from "../../lsi/import-lsi.js";
import { canRevokePass, Member } from "../../utils/member.js";
import { passLabel } from "../pass-label.js";
import { useMemberList } from "../use-member-list.js";
import { GrantDialog } from "./grant-dialog.jsx";
import { HistoryModal } from "./history-modal.jsx";
import { RevokeDialog } from "./revoke-dialog.jsx";

function memberOf(data) {
  if (data && data.data && data.data.id) return data.data;
  return data;
}

function Remaining({ member, lsi }) {
  const label = passLabel(member);
  if (label.key === "none") return "– " + lsi.none;
  return lsi.remaining.replace("{count}", String(label.count));
}

const View = createVisualComponent({
  uu5Tag: "Gym.Member.List.View",
  render(props) {
    const lsi = useAppLsi(["member", "list"]);
    const { signOut } = useAuth();
    const { state, data, error, handlerMap } = useMemberList();
    const [view, setView] = useState();
    const [grantModal, openGrant] = Uu5Elements.useModal();
    const [revokeModal, openRevoke] = Uu5Elements.useModal();
    const [historyModal, openHistory] = Uu5Elements.useModal();

    const columnList = useMemo(
      () => [
        {
          value: Member.Keys.NAME,
          header: lsi.name,
          cell: ({ data: cell }) => memberOf(cell).name,
        },
        {
          value: Member.Keys.REMAINING,
          header: lsi.pass,
          cell: ({ data: cell }) => <Remaining member={memberOf(cell)} lsi={lsi} />,
        },
        {
          value: Member.Keys.ACTIONS,
          header: "",
          cell: ({ data: cell }) => {
            const member = memberOf(cell);
            return (
              <span>
                <Uu5Elements.Button onClick={() => openHistory({ member })}>{lsi.history}</Uu5Elements.Button>
                <Uu5Elements.Button colorScheme="primary" significance="common" onClick={() => openGrant({ member })}>
                  {lsi.add}
                </Uu5Elements.Button>
                {canRevokePass(member) ? (
                  <Uu5Elements.Button colorScheme="negative" onClick={() => openRevoke({ member })}>
                    {lsi.remove}
                  </Uu5Elements.Button>
                ) : null}
              </span>
            );
          },
        },
      ],
      [lsi, openGrant, openHistory, openRevoke],
    );

    return (
      <Uu5Tiles.ControllerProvider data={data} itemIdentifier="id">
        <Uu5Tiles.ViewProvider
          viewList={[
            { value: "table", label: lsi.table },
            { value: "grid", label: lsi.grid },
          ]}
          value={view}
          onChange={(event) => setView(event.data.value)}
        >
          <Uu5Elements.Block
            nestingLevel="route"
            header={<InstanceHeader subtitle={lsi.title} />}
            headerType="title"
            card="full"
            colorScheme="building"
            significance="distinct"
            actionList={[
              { component: <Uu5TilesControls.ViewButton />, collapsed: true },
              { children: lsi.back, collapsed: false, onClick: props.onBack },
              { children: lsi.signOut, collapsed: true, onClick: () => signOut() },
              { component: <Uu5Elements.LanguageSelector languageList={["cs", "en"]} />, collapsed: false },
            ]}
          >
            {state === "pending" ? <Uu5Elements.Pending /> : null}
            {state === "error" ? (
              <div>
                <Uu5Elements.Text>{error && error.message ? error.message : lsi.loadFailed}</Uu5Elements.Text>
                <Uu5Elements.Button onClick={() => handlerMap.reload()}>{lsi.retry}</Uu5Elements.Button>
              </div>
            ) : null}
            {state === "ready" ? (
              <Uu5TilesElements.List columnList={columnList} view={view} emptyState={lsi.empty}>
                {(tileProps) => {
                  const member = memberOf(tileProps.data);
                  return (
                    <Uu5Elements.Tile header={member.name} className={tileProps.className} elementAttrs={tileProps.elementAttrs}>
                      <Remaining member={member} lsi={lsi} />
                      <div>
                        <Uu5Elements.Button onClick={() => openHistory({ member })}>{lsi.history}</Uu5Elements.Button>
                        <Uu5Elements.Button colorScheme="primary" significance="common" onClick={() => openGrant({ member })}>
                          {lsi.add}
                        </Uu5Elements.Button>
                        {canRevokePass(member) ? (
                          <Uu5Elements.Button colorScheme="negative" onClick={() => openRevoke({ member })}>
                            {lsi.remove}
                          </Uu5Elements.Button>
                        ) : null}
                      </div>
                    </Uu5Elements.Tile>
                  );
                }}
              </Uu5TilesElements.List>
            ) : null}
          </Uu5Elements.Block>
        </Uu5Tiles.ViewProvider>
        {grantModal.open ? (
          <GrantDialog
            {...grantModal}
            onCancel={grantModal.onClose}
            onConfirm={async () => {
              await handlerMap.grant(grantModal.member.id);
              grantModal.onClose();
            }}
          />
        ) : null}
        {revokeModal.open ? (
          <RevokeDialog
            {...revokeModal}
            onCancel={revokeModal.onClose}
            onConfirm={async () => {
              await handlerMap.revoke(revokeModal.member.id);
              revokeModal.onClose();
            }}
          />
        ) : null}
        {historyModal.open ? <HistoryModal {...historyModal} onCancel={historyModal.onClose} /> : null}
      </Uu5Tiles.ControllerProvider>
    );
  },
});

export { View };
