import { createContext, useContext } from "react";

export const MemberListContext = createContext(null);

export function useMemberList() {
  const value = useContext(MemberListContext);
  if (!value) throw new Error("useMemberList must be used inside MemberListProvider.");
  return value;
}
