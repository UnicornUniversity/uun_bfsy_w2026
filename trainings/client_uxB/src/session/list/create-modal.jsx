import { useEffect, useRef, useState } from "react";
import { Button, Form, ListGroup, Modal, Stack } from "react-bootstrap";
import { WEEKDAY_VALUES, formatStart } from "../../format.js";
import { sessionUnit, translateError, useI18n } from "../../i18n.jsx";
import { planDates, stampDate } from "../../plan-dates.js";
import { planFromTemplate, readWeekTemplate } from "../../week.js";
import { useToasts } from "../../ui/toasts.jsx";
import { useSessionList } from "../use-session-list.js";
import { useSettings } from "../../settings/provider.jsx";
import { logReporter } from "../../log/report.js";

const EMPTY = {
  name: "",
  trainerId: "",
  room: "",
  durationMin: "60",
  capacity: "12",
  recurrence: "none",
  weekdays: [],
  start: "",
  until: "",
};

export function CreateModal({ onHide, onCreated }) {
  const { locale, t } = useI18n();
  const { show } = useToasts();
  const { handlerMap } = useSessionList();
  const { settings } = useSettings();
  const [form, setForm] = useState(() => ({
    ...EMPTY,
    room: settings.defaultRoom || "",
    capacity: String(settings.defaultCapacity || 12),
  }));
  const [trainers, setTrainers] = useState([]);
  const [pending, setPending] = useState(false);
  const [skipped, setSkipped] = useState(() => new Set());
  const [carry, setCarry] = useState(null);
  const [carrySkipped, setCarrySkipped] = useState(() => new Set());
  const [carryPending, setCarryPending] = useState(false);
  const [mode, setMode] = useState("form");
  const [templateSkipped, setTemplateSkipped] = useState(() => new Set());
  const loadTrainersRef = useRef(handlerMap.loadTrainers);
  const showRef = useRef(show);
  const tRef = useRef(t);
  const startedAt = useRef(Date.now());
  loadTrainersRef.current = handlerMap.loadTrainers;
  showRef.current = show;
  tRef.current = t;

  useEffect(() => {
    if (mode !== "template") return;
    const template = readWeekTemplate(settings.weekTemplate);
    setForm((current) => ({
      ...current,
      name: template.name,
      room: template.room || current.room,
      durationMin: String(template.durationMin),
    }));
  }, [mode, settings.weekTemplate]);

  useEffect(() => {
    let cancelled = false;
    loadTrainersRef
      .current()
      .then((itemList) => {
        if (cancelled) return;
        const list = itemList || [];
        setTrainers(list);
        setForm((current) => ({ ...current, trainerId: list[0] ? list[0].id : "" }));
      })
      .catch((err) => {
        if (!cancelled) showRef.current({ message: translateError(tRef.current, err), variant: "danger" });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  function setField(name, value) {
    setForm((current) => ({ ...current, [name]: value }));
    if (name === "trainerId") {
      setCarry(null);
      setCarrySkipped(new Set());
    }
  }

  async function loadCarry() {
    setCarryPending(true);
    try {
      const next = await handlerMap.planWeek(form.trainerId);
      if (!next) return;
      setCarry(next);
      setCarrySkipped(new Set());
    } catch (err) {
      show({ message: translateError(t, err), variant: "danger" });
    } finally {
      setCarryPending(false);
    }
  }

  async function planCarry() {
    if (!carry) return;
    const keptItems = carry.items.filter((item) => !carrySkipped.has(item.start));
    if (keptItems.length === 0) return;
    setCarryPending(true);
    try {
      for (const item of keptItems) {
        const created = await handlerMap.create({
          name: item.name,
          trainerId: item.trainerId,
          room: item.room,
          durationMin: item.durationMin,
          capacity: item.capacity,
          recurrence: "none",
          start: item.start,
        });
        if (created == null) return;
      }
      finish(keptItems.length);
    } catch (err) {
      show({ message: translateError(t, err), variant: "danger" });
    } finally {
      setCarryPending(false);
    }
  }

  async function onTemplateSubmit(event) {
    event.preventDefault();
    const keptItems = templatePlan.filter((item) => !templateSkipped.has(item.start));
    if (keptItems.length === 0) return;
    const durationMin = Number(form.durationMin);
    const capacity = Number(form.capacity);
    if (!Number.isInteger(durationMin) || !Number.isInteger(capacity)) {
      show({ message: translateError(t, { code: "needIntegers" }), variant: "danger" });
      return;
    }
    setPending(true);
    try {
      for (const item of keptItems) {
        const created = await handlerMap.create({
          name: form.name.trim(),
          trainerId: form.trainerId,
          room: form.room.trim(),
          durationMin,
          capacity,
          recurrence: "none",
          start: item.start,
        });
        if (created == null) return;
      }
      finish(keptItems.length);
    } catch (err) {
      show({ message: translateError(t, err), variant: "danger" });
    } finally {
      setPending(false);
    }
  }

  function toggleWeekday(value) {
    setForm((current) => {
      const has = current.weekdays.includes(value);
      const weekdays = has ? current.weekdays.filter((day) => day !== value) : current.weekdays.concat(value);
      return { ...current, weekdays };
    });
  }

  function finish(count) {
    void logReporter.report({
      kind: "measure",
      name: "session.create",
      durationMs: Math.max(0, Date.now() - startedAt.current),
    });
    onCreated(count);
  }

  async function onSubmit(event) {
    event.preventDefault();
    if (form.recurrence === "weekly" && form.weekdays.length === 0) {
      show({ message: translateError(t, { code: "needWeekday" }), variant: "danger" });
      return;
    }
    if (form.recurrence !== "none" && !form.until) {
      show({ message: translateError(t, { code: "needUntil" }), variant: "danger" });
      return;
    }
    const durationMin = Number(form.durationMin);
    const capacity = Number(form.capacity);
    if (!Number.isInteger(durationMin) || !Number.isInteger(capacity)) {
      show({ message: translateError(t, { code: "needIntegers" }), variant: "danger" });
      return;
    }

    setPending(true);
    try {
      const body = {
        name: form.name.trim(),
        trainerId: form.trainerId,
        room: form.room.trim(),
        durationMin,
        capacity,
        recurrence: form.recurrence,
        start: form.start.slice(0, 16),
      };
      if (form.recurrence === "weekly") body.weekdays = form.weekdays;
      if (form.recurrence !== "none") {
        body.until = form.until;
        if (skipped.size > 0) body.starts = kept.map((date) => stampDate(date));
      }
      const count = await handlerMap.create(body);
      if (count == null) return;
      finish(count);
    } catch (err) {
      show({ message: translateError(t, err), variant: "danger" });
    } finally {
      setPending(false);
    }
  }

  const repeats = form.recurrence !== "none";
  const carryKept = carry ? carry.items.filter((item) => !carrySkipped.has(item.start)) : [];
  const plan = planDates(form);
  const kept = plan.dates.filter((date) => !skipped.has(stampDate(date)));
  const droppedAll = repeats && form.until && kept.length === 0 && (form.recurrence !== "weekly" || form.weekdays.length > 0);
  const templatePlan = planFromTemplate(settings.weekTemplate || []);
  const templateKept = templatePlan.filter((item) => !templateSkipped.has(item.start));

  return (
    <Modal show onHide={onHide} size="lg" scrollable dialogClassName="uxb-modal-screen">
      <Modal.Header closeButton>
        <Modal.Title>{t("create.title")}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <div className="d-flex flex-wrap gap-2 mb-3" role="group" aria-label={t("create.mode")}>
          {["form", "copy", "template"].map((id) => (
            <Button key={id} type="button" variant={mode === id ? "primary" : "outline-secondary"} onClick={() => setMode(id)}>
              {t("create.mode." + id)}
            </Button>
          ))}
        </div>
        {mode === "form" ? (
        <Form id="create-session" onSubmit={onSubmit}>
          <p className="text-secondary">{t("create.hint")}</p>
          <Form.Group className="mb-3" controlId="create-name">
            <Form.Label>{t("create.name")}</Form.Label>
            <Form.Control value={form.name} onChange={(event) => setField("name", event.target.value)} maxLength={80} required />
          </Form.Group>
          <Form.Group className="mb-3" controlId="create-trainer">
            <Form.Label>{t("create.trainer")}</Form.Label>
            <Form.Select value={form.trainerId} onChange={(event) => setField("trainerId", event.target.value)} required>
              {trainers.length === 0 ? <option value="">{t("create.noTrainer")}</option> : null}
              {trainers.map((trainer) => (
                <option key={trainer.id} value={trainer.id}>
                  {trainer.name}
                </option>
              ))}
            </Form.Select>
          </Form.Group>
          <Form.Group className="mb-3" controlId="create-room">
            <Form.Label>{t("create.room")}</Form.Label>
            <Form.Control value={form.room} onChange={(event) => setField("room", event.target.value)} maxLength={40} required />
          </Form.Group>
          <Form.Group className="mb-3" controlId="create-duration">
            <Form.Label>{t("create.duration")}</Form.Label>
            <Form.Control
              type="number"
              min={15}
              max={180}
              step={1}
              value={form.durationMin}
              onChange={(event) => setField("durationMin", event.target.value)}
              required
            />
          </Form.Group>
          <Form.Group className="mb-3" controlId="create-capacity">
            <Form.Label>{t("create.capacity")}</Form.Label>
            <Form.Control
              type="number"
              min={1}
              max={40}
              step={1}
              value={form.capacity}
              onChange={(event) => setField("capacity", event.target.value)}
              required
            />
          </Form.Group>
          <Form.Group className="mb-3" controlId="create-start">
            <Form.Label>{t("create.starts")}</Form.Label>
            <Form.Control type="datetime-local" value={form.start} onChange={(event) => setField("start", event.target.value)} required />
          </Form.Group>
          <Form.Group className="mb-3" controlId="create-recurrence">
            <Form.Label>{t("create.repeats")}</Form.Label>
            <Form.Select value={form.recurrence} onChange={(event) => setField("recurrence", event.target.value)}>
              <option value="none">{t("create.none")}</option>
              <option value="daily">{t("create.daily")}</option>
              <option value="weekdays">{t("create.weekdays")}</option>
              <option value="weekly">{t("create.weekly")}</option>
            </Form.Select>
          </Form.Group>
          {repeats ? (
            <Form.Group className="mb-3" controlId="create-until">
              <Form.Label>{t("create.lastDate")}</Form.Label>
              <Form.Control type="date" value={form.until} onChange={(event) => setField("until", event.target.value)} required />
            </Form.Group>
          ) : null}
          {form.recurrence === "weekly" ? (
            <fieldset className="mb-3">
              <legend className="fs-6">{t("create.days")}</legend>
              <Stack direction="horizontal" gap={3} className="flex-wrap">
                {WEEKDAY_VALUES.map((value) => (
                  <Form.Check
                    key={value}
                    type="checkbox"
                    id={"weekday-" + value}
                    label={t("day.short." + value)}
                    checked={form.weekdays.includes(value)}
                    onChange={() => toggleWeekday(value)}
                  />
                ))}
              </Stack>
            </fieldset>
          ) : null}
          {repeats && kept.length > 0 ? (
            <div className="mb-3">
              <p>{t("create.dates", { count: kept.length, unit: sessionUnit(t, locale, kept.length) })}</p>
              <ListGroup>
                {kept.map((date) => {
                  const stamp = stampDate(date);
                  const when = formatStart(date.toISOString(), t);
                  const label = when.day + " " + when.time;
                  return (
                    <ListGroup.Item key={stamp} className="d-flex justify-content-between align-items-center gap-2">
                      <span>{label}</span>
                      <Button
                        variant="outline-secondary"
                        size="sm"
                        type="button"
                        aria-label={t("create.dropDate", { date: label })}
                        onClick={() =>
                          setSkipped((current) => {
                            const next = new Set(current);
                            next.add(stamp);
                            return next;
                          })
                        }
                      >
                        {t("create.drop")}
                      </Button>
                    </ListGroup.Item>
                  );
                })}
              </ListGroup>
            </div>
          ) : null}
          {droppedAll ? <p className="text-secondary">{t("create.noDates")}</p> : null}
        </Form>
        ) : null}
        {mode === "copy" ? (
          <div>
            <Form.Group className="mb-3" controlId="copy-trainer">
              <Form.Label>{t("create.trainer")}</Form.Label>
              <Form.Select value={form.trainerId} onChange={(event) => setField("trainerId", event.target.value)}>
                {trainers.length === 0 ? <option value="">{t("create.noTrainer")}</option> : null}
                {trainers.map((trainer) => (
                  <option key={trainer.id} value={trainer.id}>
                    {trainer.name}
                  </option>
                ))}
              </Form.Select>
            </Form.Group>
            <Button variant="outline-secondary" type="button" disabled={carryPending || !form.trainerId} onClick={loadCarry}>
              {carryPending && !carry ? t("create.copying") : t("create.copyWeek")}
            </Button>
            {carry && carry.items.length === 0 && carry.already === 0 ? (
              <p className="text-secondary mt-2">{t("create.copyEmpty", { name: carry.trainerName })}</p>
            ) : null}
            {carry && carry.already > 0 ? (
              <p className="text-secondary mt-2">
                {t("create.copyAlready", { count: carry.already, unit: sessionUnit(t, locale, carry.already) })}
              </p>
            ) : null}
            {carry && carry.items.length > 0 ? (
              <div className="mt-3">
                <p>{t("create.copyReady", { count: carryKept.length, unit: sessionUnit(t, locale, carryKept.length) })}</p>
                <ListGroup>
                  {carryKept.map((item) => {
                    const when = formatStart(item.start, t);
                    const label = item.name + " · " + when.day + " " + when.time;
                    return (
                      <ListGroup.Item key={item.start} className="d-flex justify-content-between align-items-center gap-2">
                        <span>{label}</span>
                        <Button
                          variant="outline-secondary"
                          size="sm"
                          type="button"
                          aria-label={t("create.dropDate", { date: label })}
                          onClick={() =>
                            setCarrySkipped((current) => {
                              const next = new Set(current);
                              next.add(item.start);
                              return next;
                            })
                          }
                        >
                          {t("create.drop")}
                        </Button>
                      </ListGroup.Item>
                    );
                  })}
                </ListGroup>
                {carryKept.length === 0 ? <p className="text-secondary mt-2">{t("create.noDates")}</p> : null}
              </div>
            ) : null}
          </div>
        ) : null}
        {mode === "template" ? (
          templatePlan.length === 0 ? (
            <p className="text-secondary">{t("create.templateEmpty")}</p>
          ) : (
            <Form id="create-template" onSubmit={onTemplateSubmit}>
              <p>{t("create.templateReady", { count: templateKept.length, unit: sessionUnit(t, locale, templateKept.length) })}</p>
              <Form.Group className="mb-3" controlId="template-name">
                <Form.Label>{t("create.name")}</Form.Label>
                <Form.Control value={form.name} onChange={(event) => setField("name", event.target.value)} maxLength={80} required />
              </Form.Group>
              <Form.Group className="mb-3" controlId="template-trainer">
                <Form.Label>{t("create.trainer")}</Form.Label>
                <Form.Select value={form.trainerId} onChange={(event) => setField("trainerId", event.target.value)} required>
                  {trainers.length === 0 ? <option value="">{t("create.noTrainer")}</option> : null}
                  {trainers.map((trainer) => (
                    <option key={trainer.id} value={trainer.id}>
                      {trainer.name}
                    </option>
                  ))}
                </Form.Select>
              </Form.Group>
              <Form.Group className="mb-3" controlId="template-room">
                <Form.Label>{t("create.room")}</Form.Label>
                <Form.Control value={form.room} onChange={(event) => setField("room", event.target.value)} maxLength={40} required />
              </Form.Group>
              <Form.Group className="mb-3" controlId="template-duration">
                <Form.Label>{t("create.duration")}</Form.Label>
                <Form.Control
                  type="number"
                  min={15}
                  max={180}
                  step={1}
                  value={form.durationMin}
                  onChange={(event) => setField("durationMin", event.target.value)}
                  required
                />
              </Form.Group>
              <Form.Group className="mb-3" controlId="template-capacity">
                <Form.Label>{t("create.capacity")}</Form.Label>
                <Form.Control
                  type="number"
                  min={1}
                  max={40}
                  step={1}
                  value={form.capacity}
                  onChange={(event) => setField("capacity", event.target.value)}
                  required
                />
              </Form.Group>
              <ListGroup>
                {templateKept.map((item) => {
                  const when = formatStart(item.start, t);
                  const label = when.day + " " + when.time;
                  return (
                    <ListGroup.Item key={item.start} className="d-flex justify-content-between align-items-center gap-2">
                      <span>{label}</span>
                      <Button
                        variant="outline-secondary"
                        size="sm"
                        type="button"
                        aria-label={t("create.dropDate", { date: label })}
                        onClick={() =>
                          setTemplateSkipped((current) => {
                            const next = new Set(current);
                            next.add(item.start);
                            return next;
                          })
                        }
                      >
                        {t("create.drop")}
                      </Button>
                    </ListGroup.Item>
                  );
                })}
              </ListGroup>
              {templateKept.length === 0 ? <p className="text-secondary mt-2">{t("create.noDates")}</p> : null}
            </Form>
          )
        ) : null}
      </Modal.Body>
      <Modal.Footer>
        <Button variant="outline-secondary" type="button" onClick={onHide}>
          {t("create.cancel")}
        </Button>
        {mode === "form" ? (
          <Button type="submit" form="create-session" disabled={pending || !form.trainerId || droppedAll}>
            {pending ? t("create.pending") : t("create.submit")}
          </Button>
        ) : null}
        {mode === "copy" ? (
          <Button type="button" disabled={carryPending || carryKept.length === 0} onClick={planCarry}>
            {carryPending ? t("create.planning") : t("create.copySubmit")}
          </Button>
        ) : null}
        {mode === "template" && templatePlan.length > 0 ? (
          <Button type="submit" form="create-template" disabled={pending || !form.trainerId || templateKept.length === 0}>
            {pending ? t("create.pending") : t("create.submit")}
          </Button>
        ) : null}
      </Modal.Footer>
    </Modal>
  );
}
