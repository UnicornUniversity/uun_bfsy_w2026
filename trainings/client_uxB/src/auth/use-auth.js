import { useContext } from "react";
import { AuthContext } from "./provider.jsx";

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider.");
  return value;
}
