import { useCallback, useEffect, useState } from "react";
import { AuthProvider } from "./auth/provider.jsx";
import { useAuth } from "./auth/use-auth.js";
import { Login } from "./auth/login.jsx";
import { LocaleProvider } from "./i18n.jsx";
import { SessionList } from "./session/list.jsx";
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
  const staff = session && (session.user.role === "admin" || session.user.role === "trainer");

  useEffect(() => {
    if (session && path === "/members" && !staff) go("/");
  }, [session, path, staff, go]);

  if (!session) return <Login />;
  if (path === "/members" && staff) return <main className="uxb-page container py-3">members</main>;
  return (
    <main className="uxb-page container py-3">
      <SessionList onOpenMembers={() => go("/members")} />
    </main>
  );
}

export function App() {
  return (
    <LocaleProvider>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <Shell />
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </LocaleProvider>
  );
}
