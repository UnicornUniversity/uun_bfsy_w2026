import { createContext, useContext } from "react";

export const SessionListContext = createContext(null);

export function useSessionList() {
  const value = useContext(SessionListContext);
  if (!value) throw new Error("useSessionList must be used inside SessionListProvider.");
  return value;
}
