import { createVisualComponent } from "uu5g05";
import Uu5Elements from "uu5g05-elements";
import Uu5Forms from "uu5g05-forms";
import { useAppLsi } from "../../lsi/import-lsi.js";

const View = createVisualComponent({
  uu5Tag: "Gym.Auth.Login.View",
  render(props) {
    const lsi = useAppLsi(["auth"]);
    const alertBus = Uu5Elements.useAlertBus();

    async function onSubmit(event) {
      const value = event.data.value;
      try {
        await props.onSignIn(value.username, value.password);
      } catch {
        alertBus.addAlert({ message: lsi.failed, priority: "error" });
      }
    }

    return (
      <Uu5Forms.Form.Provider onSubmit={onSubmit}>
        <Uu5Elements.Block
          header={lsi.title}
          headerType="heading"
          card="full"
          actionList={[{ component: <Uu5Elements.LanguageSelector languageList={["cs", "en"]} /> }]}
          footer={<Uu5Forms.SubmitButton significance="common">{lsi.submit}</Uu5Forms.SubmitButton>}
        >
          <Uu5Forms.Form.View gridLayout="username, password">
            <Uu5Forms.FormText name="username" label={lsi.username} required />
            <Uu5Forms.FormText name="password" label={lsi.password} type="password" required />
          </Uu5Forms.Form.View>
        </Uu5Elements.Block>
      </Uu5Forms.Form.Provider>
    );
  },
});

export default View;
