import { useState } from "react";
import { Alert, Button, Col, Container, Form, Row, Stack } from "react-bootstrap";
import { useAuth } from "./auth.jsx";
import { translateError, useI18n } from "./i18n.jsx";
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
    <Container className="py-4">
      <Row className="justify-content-center">
        <Col md={6} lg={4}>
      <Stack direction="horizontal" className="mb-4" gap={3}>
        <h1 className="h3 mb-0 me-auto">{t("app.title")}</h1>
        <LanguageSwitch />
      </Stack>
      <Form onSubmit={onSubmit}>
        <p>{t("login.lede")}</p>
        {error ? <Alert variant="danger">{translateError(t, error)}</Alert> : null}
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
        <Button type="submit" disabled={pending}>
          {pending ? t("login.pending") : t("login.submit")}
        </Button>
        <Form.Text className="d-block mt-3">{t("login.hint")}</Form.Text>
      </Form>
        </Col>
      </Row>
    </Container>
  );
}
