import { createContext, useContext } from "react";

export const PassContext = createContext(null);

export function usePass() {
  const value = useContext(PassContext);
  if (!value) throw new Error("usePass must be used inside PassProvider.");
  return value;
}
