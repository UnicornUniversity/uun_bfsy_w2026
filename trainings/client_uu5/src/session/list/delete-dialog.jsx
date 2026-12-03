import { createVisualComponent, useState } from "uu5g05";
import Uu5Elements from "uu5g05-elements";
import { useAppLsi } from "../../lsi/import-lsi.js";
import { deleteCopy } from "../delete-copy.js";

function sentence(template, name, start) {
  const text = template.replace("{name}", name);
  const [before, after] = text.split("{when}");
  return (
    <>
      {before}
      <Uu5Elements.DateTime value={start} />
      {after}
    </>
  );
}

const DeleteDialog = createVisualComponent({
  uu5Tag: "Gym.Session.DeleteDialog",
  render(props) {
    const lsi = useAppLsi(["session", "delete"]);
    const [busy, setBusy] = useState(false);
    const copy = deleteCopy(props.session);
    const template = copy.series ? lsi.series : lsi.one;

    async function confirm(event) {
      event.preventDefault();
      setBusy(true);
      try {
        await props.onConfirm();
      } catch {
        setBusy(false);
      }
    }

    return (
      <Uu5Elements.Dialog
        open={props.open}
        header={lsi.header}
        info={sentence(template, copy.name, copy.start)}
        actionDirection="horizontal"
        onClose={busy ? undefined : props.onCancel}
        actionList={[
          { children: lsi.keep, disabled: busy, onClick: props.onCancel },
          {
            children: busy ? <Uu5Elements.Pending size="xs" /> : lsi.confirm,
            colorScheme: "negative",
            significance: "common",
            disabled: busy,
            onClick: confirm,
          },
        ]}
      />
    );
  },
});

export { DeleteDialog };
