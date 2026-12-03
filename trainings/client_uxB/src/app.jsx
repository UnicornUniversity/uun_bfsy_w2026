import { useCallback, useEffect, useState } from "react";
import { AuthProvider } from "./auth/provider.jsx";
import { useAuth } from "./auth/use-auth.js";
import { Login } from "./auth/login.jsx";
import { LocaleProvider } from "./i18n.jsx";
import { MemberList } from "./member/list.jsx";
import { LogList } from "./log/list.jsx";
import { SessionList } from "./session/list.jsx";
import { SettingsProvider } from "./settings/provider.jsx";
import { ThemeProvider } from "./theme/provider.jsx";
import { ToastProvider } from "./ui/toasts.jsx";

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
  const { session } = useAuth();
  const [path, go] = useRoute();
  const staff =
    session &&
    (session.user.role === "admin" || session.user.role === "trainer");
  const admin = session && session.user.role === "admin";

  useEffect(() => {
    if (session && path === "/members" && !staff) go("/");
    if (session && path === "/logs" && !admin) go("/");
  }, [session, path, staff, admin, go]);

  if (!session) return <Login />;
  if (path === "/members" && staff)
    return <MemberList onBack={() => go("/")} />;
  if (path === "/logs" && admin) return <LogList onBack={() => go("/")} />;
  return (
    <SessionList
      onOpenMembers={() => go("/members")}
      onOpenLogs={() => go("/logs")}
    />
  );
}

export function App() {
  return (
    <LocaleProvider>
      <ThemeProvider>
        <SettingsProvider>
          <ToastProvider>
            <AuthProvider>
              <Shell />
            </AuthProvider>
          </ToastProvider>
        </SettingsProvider>
      </ThemeProvider>
    </LocaleProvider>
  );
}
