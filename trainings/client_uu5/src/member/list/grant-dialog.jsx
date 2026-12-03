import { createVisualComponent, useState } from "uu5g05";
import Uu5Elements from "uu5g05-elements";
import { useAppLsi } from "../../lsi/import-lsi.js";

const GrantDialog = createVisualComponent({
  uu5Tag: "Gym.Member.GrantDialog",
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
        header={lsi.grantTitle}
        info={lsi.grant.replace("{name}", member.name)}
        actionDirection="horizontal"
        onClose={busy ? undefined : props.onCancel}
        actionList={[
          { children: lsi.keep, disabled: busy, onClick: props.onCancel },
          {
            children: busy ? <Uu5Elements.Pending size="xs" /> : lsi.grantConfirm,
            colorScheme: "primary",
            significance: "common",
            disabled: busy,
            onClick: confirm,
          },
        ]}
      />
    );
  },
});

export { GrantDialog };
