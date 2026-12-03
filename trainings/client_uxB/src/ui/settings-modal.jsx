import { useState } from "react";
import { Button, Form, Modal } from "react-bootstrap";
import { saveSettings } from "../api.js";
import { useAuth } from "../auth/use-auth.js";
import { translateError, useI18n } from "../i18n.jsx";
import { useSettings } from "../settings/provider.jsx";
import { WEEKDAY_VALUES } from "../format.js";
import { readWeekTemplate } from "../week.js";
import { PALETTES, RADII } from "../theme/themes.js";
import { useToasts } from "./toasts.jsx";

const RADIUS_IDS = Object.keys(RADII);

function templateDraft(value) {
  const read = readWeekTemplate(value);
  if (!value || typeof value !== "object" || Array.isArray(value)) return read;
  return {
    ...read,
    name: typeof value.name === "string" ? value.name : read.name,
    room: typeof value.room === "string" ? value.room : read.room,
    durationMin: value.durationMin === undefined || value.durationMin === null ? read.durationMin : value.durationMin,
  };
}

export function SettingsModal({ onHide }) {
  const { session } = useAuth();
  const { settings, apply } = useSettings();
  const { t } = useI18n();
  const { show } = useToasts();
  const [draft, setDraft] = useState(settings);
  const [pending, setPending] = useState(false);
  const selected = PALETTES.find((item) => item.id === draft.themeId) || PALETTES[0];
  const template = templateDraft(draft.weekTemplate);

  function setTemplate(next) {
    setDraft((current) => ({ ...current, weekTemplate: next }));
  }

  async function onSubmit(event) {
    event.preventDefault();
    setPending(true);
    try {
      const saved = await saveSettings(session.token, {
        themeId: draft.themeId,
        radius: draft.radius,
        defaultRoom: draft.defaultRoom,
        defaultCapacity: Number(draft.defaultCapacity),
        passesEnabled: draft.passesEnabled,
        appTitle: draft.appTitle || "",
        weekTemplate: {
          name: template.name.trim(),
          room: template.room.trim(),
          durationMin: Number(template.durationMin),
          slots: template.slots.map((item) => ({ weekday: item.weekday, start: String(item.start).slice(0, 5) })),
        },
      });
      apply(saved);
      show({ message: t("settings.saved"), variant: "success" });
      onHide();
    } catch (error) {
      show({ message: translateError(t, error), variant: "danger" });
    } finally {
      setPending(false);
    }
  }

  return (
    <Modal show onHide={onHide} scrollable>
      <Form onSubmit={onSubmit} className="d-flex flex-column" style={{ maxHeight: "100%", minHeight: 0 }}>
        <Modal.Header closeButton className="flex-shrink-0">
          <Modal.Title>{t("settings.title")}</Modal.Title>
        </Modal.Header>
        <Modal.Body className="overflow-auto" style={{ minHeight: 0 }}>
          <Form.Group className="mb-3" controlId="settings-title">
            <Form.Label>{t("settings.appTitle")}</Form.Label>
            <Form.Control
              value={draft.appTitle || ""}
              maxLength={40}
              onChange={(event) => setDraft({ ...draft, appTitle: event.target.value })}
            />
            <div className="form-text">{t("settings.appTitleHelp")}</div>
          </Form.Group>
          <Form.Group className="mb-3" controlId="settings-scheme">
            <Form.Label>{t("settings.scheme")}</Form.Label>
            <div className="d-flex flex-wrap gap-2">
              {PALETTES.map((palette) => (
                <button
                  key={palette.id}
                  type="button"
                  className="btn p-0"
                  aria-pressed={draft.themeId === palette.id}
                  aria-label={t("theme." + palette.id)}
                  title={t("theme." + palette.id)}
                  onClick={() => setDraft({ ...draft, themeId: palette.id })}
                  style={{
                    width: "2.25rem",
                    height: "2.25rem",
                    borderRadius: "50%",
                    background: palette.primary,
                    border: draft.themeId === palette.id ? "3px solid " + palette.ink : "1px solid " + palette.border,
                  }}
                />
              ))}
            </div>
            <div className="form-text">{t("theme." + selected.id)}</div>
          </Form.Group>
          <Form.Group className="mb-3" controlId="settings-radius">
            <Form.Label>{t("settings.radius")}</Form.Label>
            <div className="d-flex flex-wrap gap-2">
              {RADIUS_IDS.map((id) => (
                <Button
                  key={id}
                  type="button"
                  variant={draft.radius === id ? "primary" : "outline-secondary"}
                  onClick={() => setDraft({ ...draft, radius: id })}
                >
                  {t("settings.radius." + id)}
                </Button>
              ))}
            </div>
          </Form.Group>
          <Form.Group className="mb-3" controlId="settings-room">
            <Form.Label>{t("settings.room")}</Form.Label>
            <Form.Control
              value={draft.defaultRoom}
              maxLength={80}
              onChange={(event) => setDraft({ ...draft, defaultRoom: event.target.value })}
            />
          </Form.Group>
          <Form.Group className="mb-3" controlId="settings-capacity">
            <Form.Label>{t("settings.capacity")}</Form.Label>
            <Form.Control
              type="number"
              min={1}
              max={100}
              required
              value={draft.defaultCapacity}
              onChange={(event) => setDraft({ ...draft, defaultCapacity: event.target.value })}
            />
          </Form.Group>
          <Form.Check
            type="switch"
            id="settings-passes"
            label={t("settings.passes")}
            checked={draft.passesEnabled}
            onChange={(event) => setDraft({ ...draft, passesEnabled: event.target.checked })}
          />
          <div className="form-text mb-3">{t("settings.passesHelp")}</div>
          <fieldset>
            <legend className="fs-6">{t("settings.template")}</legend>
            <div className="form-text mb-2">{t("settings.templateHelp")}</div>
            <Form.Group className="mb-3" controlId="template-name">
              <Form.Label>{t("create.name")}</Form.Label>
              <Form.Control
                value={template.name}
                maxLength={80}
                required={template.slots.length > 0}
                onChange={(event) => setTemplate({ ...template, name: event.target.value })}
              />
            </Form.Group>
            <Form.Group className="mb-3" controlId="template-room">
              <Form.Label>{t("create.room")}</Form.Label>
              <Form.Control
                value={template.room}
                maxLength={40}
                required={template.slots.length > 0}
                onChange={(event) => setTemplate({ ...template, room: event.target.value })}
              />
            </Form.Group>
            <Form.Group className="mb-3" controlId="template-duration">
              <Form.Label>{t("create.duration")}</Form.Label>
              <Form.Control
                type="number"
                min={15}
                max={180}
                step={1}
                required
                value={template.durationMin}
                onChange={(event) => setTemplate({ ...template, durationMin: event.target.value })}
              />
            </Form.Group>
            {WEEKDAY_VALUES.map((weekday) => {
              const slot = template.slots.find((item) => item.weekday === weekday);
              return (
                <div key={weekday} className="d-flex align-items-center gap-3 mb-2">
                  <Form.Check
                    type="checkbox"
                    id={"template-day-" + weekday}
                    className="mb-0"
                    label={t("day.long." + weekday)}
                    checked={Boolean(slot)}
                    onChange={() =>
                      setDraft((current) => {
                        const currentTemplate = readWeekTemplate(current.weekTemplate);
                        const slots = slot
                          ? currentTemplate.slots.filter((item) => item.weekday !== weekday)
                          : currentTemplate.slots.concat({ weekday, start: "18:00" });
                        return { ...current, weekTemplate: { ...currentTemplate, slots } };
                      })
                    }
                  />
                  {slot ? (
                    <Form.Control
                      type="time"
                      step={60}
                      aria-label={t("settings.templateStart", { day: t("day.long." + weekday) })}
                      value={slot.start}
                      required
                      style={{ maxWidth: "8rem" }}
                      onChange={(event) =>
                        setDraft((current) => {
                          const currentTemplate = readWeekTemplate(current.weekTemplate);
                          return {
                            ...current,
                            weekTemplate: {
                              ...currentTemplate,
                              slots: currentTemplate.slots.map((item) =>
                                item.weekday === weekday ? { weekday, start: event.target.value } : item,
                              ),
                            },
                          };
                        })
                      }
                    />
                  ) : null}
                </div>
              );
            })}
          </fieldset>
        </Modal.Body>
        <Modal.Footer className="flex-shrink-0">
          <Button type="button" variant="outline-secondary" onClick={onHide}>
            {t("dialog.cancel")}
          </Button>
          <Button type="submit" variant="primary" disabled={pending}>
            {t("settings.save")}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
}
