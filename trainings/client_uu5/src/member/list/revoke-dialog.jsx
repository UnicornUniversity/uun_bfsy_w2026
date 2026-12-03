import { createVisualComponent, useState } from "uu5g05";
import Uu5Elements from "uu5g05-elements";
import { useAppLsi } from "../../lsi/import-lsi.js";

const RevokeDialog = createVisualComponent({
  uu5Tag: "Gym.Member.RevokeDialog",
  render(props) {
    const lsi = useAppLsi(["member", "list"]);
    const [busy, setBusy] = useState(false);
    const member = props.member;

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
        header={lsi.revokeTitle}
        info={lsi.revoke.replace("{name}", member.name)}
        actionDirection="horizontal"
        onClose={busy ? undefined : props.onCancel}
        actionList={[
          { children: lsi.keep, disabled: busy, onClick: props.onCancel },
          {
            children: busy ? <Uu5Elements.Pending size="xs" /> : lsi.revokeConfirm,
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

export { RevokeDialog };
