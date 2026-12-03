import { useState } from "react";
import { useAuth } from "./auth.jsx";
import { translateError, useI18n } from "./i18n.jsx";
import { IconMark } from "./icons.jsx";
import { LanguageSwitch } from "./language-switch.jsx";

export function Login() {
  const { signIn } = useAuth();
  const { t } = useI18n();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      await signIn(username, password);
    } catch (err) {
      setError(err);
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="page">
      <header className="top">
        <div className="mast">
          <div className="brand">
            <span className="mark" aria-hidden="true">
              <IconMark />
            </span>
            <h1>{t("app.title")}</h1>
          </div>
          <LanguageSwitch />
        </div>
      </header>
      <form className="panel login" onSubmit={onSubmit}>
        <p className="lede">{t("login.lede")}</p>
        {error ? (
          <p className="banner" role="alert">
            {translateError(t, error)}
          </p>
        ) : null}
        <label>
          {t("login.name")}
          <input
            name="username"
            autoComplete="username"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            required
          />
        </label>
        <label>
          {t("login.password")}
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </label>
        <button className="button button-primary" type="submit" disabled={pending}>
          {pending ? t("login.pending") : t("login.submit")}
        </button>
        <p className="hint">{t("login.hint")}</p>
      </form>
    </main>
  );
}
