import { createVisualComponent, Utils } from "uu5g05";
import Uu5Elements from "uu5g05-elements";
import { useAuth } from "../../auth/use-auth.js";
import { useAppLsi } from "../../lsi/import-lsi.js";
import { canChangeOwnAttendance } from "../../utils/session.js";
import { useSessionList } from "../use-session-list.js";

export const [SessionActionContext, useSessionActions] = Utils.Context.create();

const GUEST_OPTIONS = [0, 1, 2, 3, 4];

const SessionActions = createVisualComponent({
  uu5Tag: "Gym.Session.List.Actions",
  render(props) {
    const lsi = useAppLsi(["session", "actions"]);
    const { session: auth } = useAuth();
    const { handlerMap } = useSessionList();
    const user = auth && auth.user;
    const row = props.session;
    if (!user || !row || !canChangeOwnAttendance(user, row)) return null;

    const going = Boolean(row.confirmedByMe);
    const guests = row.myGuestCount || 0;
    const roomForGuests = Math.min(4, guests + (row.free || 0));
    const full = !going && (row.free || 0) <= 0;

    return (
      <span className={props.className} style={{ display: "contents" }}>
        <Uu5Elements.Dropdown
          label={going ? lsi.join : lsi.leave}
          significance="common"
          colorScheme={going ? "primary" : "neutral"}
          itemList={[
            {
              children: lsi.join,
              disabled: full,
              onClick: () => {
                if (!going) handlerMap.confirm(row.id, 0);
              },
            },
            {
              children: lsi.leave,
              disabled: !going,
              onClick: () => {
                if (going) handlerMap.leave(row.id);
              },
            },
          ]}
        />
        {going ? (
          <Uu5Elements.Dropdown
            label={guests > 0 ? "+" + guests : "+"}
            significance="common"
            itemList={GUEST_OPTIONS.map((count) => ({
              children: "+" + count,
              disabled: count > roomForGuests,
              onClick: () => {
                if (count !== guests) handlerMap.setGuests(row.id, count);
              },
            }))}
          />
        ) : null}
      </span>
    );
  },
});

export { SessionActions };
