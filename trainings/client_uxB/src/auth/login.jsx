import { useState } from "react";
import { Button, Card, Container, Form } from "react-bootstrap";
import { translateError, useI18n } from "../i18n.jsx";
import { useSettings, visibleTitle } from "../settings/provider.jsx";
import { InstallButton } from "../ui/install-button.jsx";
import { LanguageSwitch } from "../ui/language-switch.jsx";
import { useToasts } from "../ui/toasts.jsx";
import { useAuth } from "./use-auth.js";

export function Login() {
  const { signIn } = useAuth();
  const { settings } = useSettings();
  const { t } = useI18n();
  const { show } = useToasts();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event) {
    event.preventDefault();
    setPending(true);
    try {
      await signIn(username, password);
    } catch (err) {
      show({ message: translateError(t, err), variant: "danger" });
    } finally {
      setPending(false);
    }
  }

  return (
    <Container className="min-vh-100 d-flex align-items-center">
      <Card style={{ maxWidth: "26rem" }} className="w-100 mx-auto">
        <Card.Header className="d-flex align-items-center gap-2">
          <h1 className="h5 mb-0 me-auto">{visibleTitle(settings, t)}</h1>
          <InstallButton />
          <LanguageSwitch />
        </Card.Header>
        <Card.Body>
          <Form onSubmit={onSubmit}>
            <p>{t("login.lede")}</p>
            <Form.Group className="mb-3" controlId="username">
              <Form.Label>{t("login.name")}</Form.Label>
              <Form.Control
                name="username"
                autoComplete="username"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                required
              />
            </Form.Group>
            <Form.Group className="mb-3" controlId="password">
              <Form.Label>{t("login.password")}</Form.Label>
              <Form.Control
                name="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
            </Form.Group>
            <Button type="submit" variant="primary" disabled={pending}>
              {pending ? t("login.pending") : t("login.submit")}
            </Button>
            <p className="mt-3 mb-0">{t("login.hint")}</p>
          </Form>
        </Card.Body>
      </Card>
    </Container>
  );
}
