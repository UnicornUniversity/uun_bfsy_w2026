import { createVisualComponent } from "uu5g05";
import Uu5Elements from "uu5g05-elements";
import { useAuth } from "../../auth/use-auth.js";
import { useAppLsi } from "../../lsi/import-lsi.js";
import {
  canChangeOwnAttendance,
  occupancyColor,
  seesAttendance,
} from "../../utils/session.js";
import { sessionOf } from "../row.js";
import { SessionActions, useSessionActions } from "./actions.jsx";

function endsAt(session) {
  const start = new Date(session.start);
  if (Number.isNaN(start.getTime())) return null;
  return new Date(start.getTime() + (Number(session.durationMin) || 0) * 60000);
}

function OccupancyBadge(props) {
  return (
    <Uu5Elements.Badge
      colorScheme={props.colorScheme}
      significance="highlighted"
      size="xl"
    >
      {props.children}
    </Uu5Elements.Badge>
  );
}

const Tile = createVisualComponent({
  uu5Tag: "Gym.Session.List.Tile",
  render(props) {
    const actionsLsi = useAppLsi(["session", "actions"]);
    const { session: auth } = useAuth();
    const actions = useSessionActions() || {};
    const session = sessionOf(props.data) || {};
    const user = auth && auth.user;
    const showFooter = canChangeOwnAttendance(user, session);
    const end = endsAt(session);
    const actionList = [
      {
        component: OccupancyBadge,
        children: (session.taken || 0) + "/" + (session.capacity || 0),
        colorScheme: occupancyColor(session),
        collapsed: false,
      },
    ];
    if (seesAttendance(user, session)) {
      actionList.push({
        children: actionsLsi.attendance,
        collapsed: true,
        onClick: () => actions.onAttendance && actions.onAttendance(session),
      });
    }
    if (user && user.role === "admin") {
      actionList.push({
        children: actionsLsi.delete,
        collapsed: true,
        colorScheme: "negative",
        significance: "common",
        onClick: () => actions.onDelete && actions.onDelete(session),
      });
    }

    return (
      <Uu5Elements.Block
        card="full"
        header={session.name}
        headerType="title"
        displayActionList
        actionList={actionList}
        footerHorizontalAlignment="end"
        footer={
          showFooter ? (
            <div className="gym-tile-actions">
              <SessionActions session={session} />
            </div>
          ) : undefined
        }
        elementAttrs={props.elementAttrs}
      >
        <div>
          <Uu5Elements.Text>
            <Uu5Elements.DateTime
              value={session.start}
              format={"ddd DD.MM.YYYY"}
            />
            ,&nbsp;
            <Uu5Elements.DateTime value={session.start} dateFormat="none" />
            {end ? " – " : null}
            {end ? (
              <Uu5Elements.DateTime value={end} dateFormat="none" />
            ) : null}
          </Uu5Elements.Text>
        </div>
        <div>
          <Uu5Elements.Text segment="content">
            {session.trainer} · {session.room}
          </Uu5Elements.Text>
        </div>
      </Uu5Elements.Block>
    );
  },
});

export { Tile };
