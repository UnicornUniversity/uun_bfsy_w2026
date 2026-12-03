import { useAuth } from "./use-auth.js";
import View from "./login/view.jsx";

export function Login() {
  const { signIn } = useAuth();
  return <View onSignIn={signIn} />;
}
