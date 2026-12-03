import { useCallback, useEffect, useState } from "uu5g05";
import { LanguageProvider } from "uu5g05";
import Uu5Elements from "uu5g05-elements";
import { AuthProvider } from "./auth/provider.jsx";
import { Login } from "./auth/login.jsx";
import { useAuth } from "./auth/use-auth.js";
import { MemberList } from "./member/list.jsx";
import { SessionList } from "./session/list.jsx";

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
  if (path === "/members" && staff) return <MemberList onBack={() => go("/")} />;
  return <SessionList onOpenMembers={() => go("/members")} />;
}

export function App() {
  const [language, setLanguage] = useState("cs");
  return (
    <LanguageProvider language={language} onChange={({ language: next }) => setLanguage(next)}>
      <Uu5Elements.AlertBus>
        <Uu5Elements.ModalBus>
          <AuthProvider>
            <Shell />
          </AuthProvider>
        </Uu5Elements.ModalBus>
      </Uu5Elements.AlertBus>
    </LanguageProvider>
  );
}
