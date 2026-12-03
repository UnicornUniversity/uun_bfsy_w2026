import { createComponent } from "uu5g05";
import { SessionListContext } from "./use-session-list.js";
import { useListProvider } from "./use-list-provider.js";

const ListProvider = createComponent({
  uu5Tag: "Gym.Session.ListProvider",
  render(props) {
    const value = useListProvider();
    return <SessionListContext.Provider value={value}>{props.children}</SessionListContext.Provider>;
  },
});

export { ListProvider };
