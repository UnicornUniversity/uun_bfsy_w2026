import { createVisualComponent, useEffect, useState } from "uu5g05";
import Uu5Elements from "uu5g05-elements";
import { useAuth } from "../../auth/use-auth.js";
import { useAppLsi } from "../../lsi/import-lsi.js";
import { managesRoster, occupancyColor } from "../../utils/session.js";
import { useSessionList } from "../use-session-list.js";

const STATES = [
  { going: true, icon: "uugds-check", color: "positive", label: "join" },
  { going: false, icon: "uugds-close", color: "negative", label: "leave" },
];

const AttendanceModal = createVisualComponent({
  uu5Tag: "Gym.Session.AttendanceModal",
  render(props) {
    const lsi = useAppLsi(["session", "actions"]);
    const { session: auth } = useAuth();
    const { data, handlerMap } = useSessionList();
    const user = auth && auth.user;
    const opened = props.session;
    const current = (data || []).find((row) => row.id === opened.id) || opened;
    const [roster, setRoster] = useState(null);
    const [busyId, setBusyId] = useState("");
    const seesEveryone = managesRoster(user, current);

    useEffect(() => {
      let cancelled = false;
      setRoster(null);
      handlerMap
        .loadRoster(opened.id)
        .then((next) => {
          if (!cancelled) setRoster(next);
        })
        .catch(() => {
          if (!cancelled) setRoster({ includesAllMembers: false, canManage: false, itemList: [] });
        });
      return () => {
        cancelled = true;
      };
    }, [opened.id, handlerMap]);

    async function choose(row, going) {
      if (!roster || !roster.canManage || row.going === going || busyId) return;
      setBusyId(row.userId);
      try {
        const next = await handlerMap.setAttendance(opened.id, row.userId, going);
        if (next) setRoster(next);
      } catch {
        setRoster((currentRoster) => currentRoster);
      } finally {
        setBusyId("");
      }
    }

    const counts = roster || current;
    const people = roster && roster.itemList ? roster.itemList : [];
    const states = seesEveryone ? STATES : STATES.filter((state) => state.going);

    return (
      <Uu5Elements.Modal
        header={lsi.rosterTitle}
        actionList={[
          {
            component(badgeProps) {
              return (
                <Uu5Elements.Badge colorScheme={occupancyColor(counts)} significance="common" size="l">
                  {badgeProps.children}
                </Uu5Elements.Badge>
              );
            },
            children: (counts.taken || 0) + " / " + (counts.capacity || 0),
            collapsed: false,
          },
        ]}
        open={props.open}
        onClose={props.onCancel || props.onClose}
        collapsible={false}
        footerSeparator={false}
        width={520}
      >
        {roster === null ? <Uu5Elements.Pending /> : null}
        {roster && people.length === 0 ? <p>{lsi.nobody}</p> : null}
        {people.map((row) => (
          <div key={row.userId} className="gym-roster-row">
            <Uu5Elements.Text category="interface" segment="content" type="medium">
              {row.name || lsi.unknown}
              {row.guestCount > 0 ? " (+" + row.guestCount + ")" : ""}
            </Uu5Elements.Text>
            <span className="gym-roster-actions">
              {states.map((state) => {
                const active = row.going === state.going;
                return (
                  <Uu5Elements.Button
                    key={state.label}
                    icon={state.icon}
                    borderRadius="full"
                    size="m"
                    colorScheme={active ? state.color : "neutral"}
                    significance={active ? "highlighted" : "common"}
                    tooltip={lsi[state.label]}
                    disabled={!roster.canManage || busyId === row.userId}
                    elementAttrs={{ "aria-pressed": active }}
                    onClick={() => choose(row, state.going)}
                  />
                );
              })}
            </span>
          </div>
        ))}
      </Uu5Elements.Modal>
    );
  },
});

export { AttendanceModal };
