import { useCallback, useEffect, useState } from "react";
import { AuthProvider, useAuth } from "./auth.jsx";
import { Board } from "./board.jsx";
import { LocaleProvider } from "./i18n.jsx";
import { Login } from "./login.jsx";
import { MembersPage } from "./members-page.jsx";

function currentPath() {
  const path = window.location.pathname.replace(/\/+$/, "");
  return path || "/";
}

function useRoute() {
  const [path, setPath] = useState(currentPath);

  useEffect(() => {
    const onPop = () => setPath(currentPath());
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const go = useCallback((next) => {
    if (currentPath() !== next) window.history.pushState(null, "", next);
    setPath(next);
  }, []);

  return [path, go];
}

function Shell() {
  const { session, signOut, clear } = useAuth();
  const [path, go] = useRoute();
  const staff = session && (session.user.role === "admin" || session.user.role === "trainer");

  useEffect(() => {
    if (session && path === "/members" && !staff) go("/");
  }, [session, path, staff, go]);

  if (!session) return <Login />;
  if (path === "/members" && staff) {
    return <MembersPage session={session} signOut={signOut} onUnauthorized={clear} onBack={() => go("/")} />;
  }
  return <Board onOpenMembers={() => go("/members")} />;
}

export function App() {
  return (
    <LocaleProvider>
      <AuthProvider>
        <Shell />
      </AuthProvider>
    </LocaleProvider>
  );
}
