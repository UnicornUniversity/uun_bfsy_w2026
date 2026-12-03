import { createComponent } from "uu5g05";
import { MemberListContext } from "./use-member-list.js";
import { useMemberListProvider } from "./use-list-provider.js";

const MemberListProvider = createComponent({
  uu5Tag: "Gym.Member.ListProvider",
  render(props) {
    const value = useMemberListProvider();
    return <MemberListContext.Provider value={value}>{props.children}</MemberListContext.Provider>;
  },
});

export { MemberListProvider };
