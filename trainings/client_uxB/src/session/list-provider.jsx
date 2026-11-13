import { SessionListContext } from "./use-session-list.js";
import { useListProvider } from "./use-list-provider.js";

export function ListProvider({ children }) {
  const value = useListProvider();
  return <SessionListContext.Provider value={value}>{children}</SessionListContext.Provider>;
}
