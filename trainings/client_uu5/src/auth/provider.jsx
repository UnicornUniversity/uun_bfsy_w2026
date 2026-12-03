import { createComponent, useState } from "uu5g05";
import { login, logout } from "../calls.js";
import { AuthContext } from "./use-auth.js";
import { readSession, writeSession } from "./storage.js";

const AuthProvider = createComponent({
  uu5Tag: "Gym.Auth.Provider",
  render(props) {
    const [session, setSession] = useState(() => readSession(window.sessionStorage));

    async function signIn(username, password) {
      const result = await login(username, password);
      const next = { token: result.token, user: result.user };
      writeSession(window.sessionStorage, next);
      setSession(next);
    }

    async function signOut() {
      try {
        if (session) await logout(session.token);
      } finally {
        writeSession(window.sessionStorage, null);
        setSession(null);
      }
    }

    function clear() {
      writeSession(window.sessionStorage, null);
      setSession(null);
    }

    return (
      <AuthContext.Provider value={{ session, signIn, signOut, clear }}>
        {props.children}
      </AuthContext.Provider>
    );
  },
});

export { AuthProvider };
