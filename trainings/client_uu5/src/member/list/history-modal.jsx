import { createVisualComponent, useEffect, useMemo, useState } from "uu5g05";
import Uu5Elements from "uu5g05-elements";
import Uu5Tiles from "uu5tilesg02";
import Uu5TilesElements from "uu5tilesg02-elements";
import { useAppLsi } from "../../lsi/import-lsi.js";
import { useMemberList } from "../use-member-list.js";

function typeLabel(lsi, type) {
  if (type === "issue") return lsi.issue;
  if (type === "refund") return lsi.refund;
  if (type === "revoke") return lsi.revoke;
  return lsi.use;
}

const HistoryModal = createVisualComponent({
  uu5Tag: "Gym.Member.HistoryModal",
  render(props) {
    const lsi = useAppLsi(["member", "history"]);
    const { handlerMap } = useMemberList();
    const member = props.member;
    const [events, setEvents] = useState(null);

    useEffect(() => {
      let cancelled = false;
      handlerMap
        .history(member.id)
        .then((list) => {
          if (!cancelled) setEvents(list);
        })
        .catch(() => {
          if (!cancelled) setEvents([]);
        });
      return () => {
        cancelled = true;
      };
    }, [member.id, handlerMap]);

    const columnList = useMemo(
      () => [
        {
          value: "createdAt",
          header: lsi.time,
          cell: ({ data }) => <Uu5Elements.DateTime value={(data.data || data).createdAt} />,
        },
        {
          value: "type",
          header: lsi.type,
          cell: ({ data }) => typeLabel(lsi, (data.data || data).type),
        },
        {
          value: "delta",
          header: lsi.change,
          cell: ({ data }) => {
            const delta = (data.data || data).delta;
            return delta < 0 ? "−" + Math.abs(delta) : "+" + delta;
          },
        },
        {
          value: "remainingAfter",
          header: lsi.remaining,
          cell: ({ data }) => (data.data || data).remainingAfter,
        },
      ],
      [lsi],
    );

    return (
      <Uu5Elements.Modal header={member.name} open={props.open} onClose={props.onCancel || props.onClose}>
        {events === null ? <Uu5Elements.Pending /> : null}
        {events && events.length === 0 ? <p>{lsi.empty}</p> : null}
        {events && events.length > 0 ? (
          <Uu5Tiles.ControllerProvider data={events} itemIdentifier="id">
            <Uu5TilesElements.List columnList={columnList} view="table" />
          </Uu5Tiles.ControllerProvider>
        ) : null}
      </Uu5Elements.Modal>
    );
  },
});

export { HistoryModal };
