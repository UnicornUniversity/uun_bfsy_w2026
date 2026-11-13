import { MemberListContext } from "./use-member-list.js";
import { useListProvider } from "./use-list-provider.js";

export function ListProvider({ children }) {
  const value = useListProvider();
  return <MemberListContext.Provider value={value}>{children}</MemberListContext.Provider>;
}
