import { useEffect, useId, useRef, useState } from "react";
import * as api from "./api.js";
import { DialogFrame } from "./dialog-frame.jsx";
import { WEEKDAY_VALUES, formatStart } from "./format.js";
import { sessionUnit, translateError, useI18n } from "./i18n.jsx";
import { planDates, stampDate } from "./plan-dates.js";
import { planFromThisWeek } from "./week.js";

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

export function CreateDialog({ open, token, onDismiss, onCreated }) {
  const { locale, t } = useI18n();
  const titleId = useId();
  const panelRef = useRef(null);
  const [form, setForm] = useState(EMPTY);
  const [trainers, setTrainers] = useState([]);
  const [error, setError] = useState(null);
  const [pending, setPending] = useState(false);
  const [skipped, setSkipped] = useState(() => new Set());
  const [carry, setCarry] = useState(null);
  const [carrySkipped, setCarrySkipped] = useState(() => new Set());
  const [carryPending, setCarryPending] = useState(false);

  useEffect(() => {
    if (!open) return undefined;
    let cancelled = false;
    setForm(EMPTY);
    setError(null);
    setSkipped(new Set());
    setCarry(null);
    setCarrySkipped(new Set());
    api
      .listTrainers(token)
      .then((data) => {
        if (cancelled) return;
        const itemList = data.itemList || [];
        setTrainers(itemList);
        setForm((current) => ({ ...current, trainerId: itemList[0] ? itemList[0].id : "" }));
      })
      .catch((err) => {
        if (!cancelled) setError(err);
      });
    return () => {
      cancelled = true;
    };
  }, [open, token]);

  useEffect(() => {
    if (!open) return undefined;
    const narrow = window.matchMedia("(max-width: 720px)").matches;
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    if (!narrow && !coarse) panelRef.current?.querySelector("input")?.focus();
  }, [open]);

  if (!open) return null;

  function setField(name, value) {
    setForm((current) => ({ ...current, [name]: value }));
    if (name === "trainerId") {
      setCarry(null);
      setCarrySkipped(new Set());
    }
  }

  async function loadCarry() {
    setCarryPending(true);
    setError(null);
    try {
      const data = await api.listSessions(token, { past: true });
      const trainer = trainers.find((item) => item.id === form.trainerId);
      setCarry({ ...planFromThisWeek(data.itemList, form.trainerId), trainerName: trainer ? trainer.name : "" });
      setCarrySkipped(new Set());
    } catch (err) {
      setError(err);
    } finally {
      setCarryPending(false);
    }
  }

  async function planCarry() {
    if (!carry) return;
    const kept = carry.items.filter((item) => !carrySkipped.has(item.start));
    if (kept.length === 0) return;
    setCarryPending(true);
    setError(null);
    try {
      for (const item of kept) {
        await api.createSessions(token, {
          name: item.name,
          trainerId: item.trainerId,
          room: item.room,
          durationMin: item.durationMin,
          capacity: item.capacity,
          recurrence: "none",
          start: item.start,
        });
      }
      onCreated(kept.length);
    } catch (err) {
      setError(err);
      setCarryPending(false);
    }
  }

  function toggleWeekday(value) {
    setForm((current) => {
      const has = current.weekdays.includes(value);
      const weekdays = has ? current.weekdays.filter((day) => day !== value) : current.weekdays.concat(value);
      return { ...current, weekdays };
    });
  }

  async function onSubmit(event) {
    event.preventDefault();
    if (form.recurrence === "weekly" && form.weekdays.length === 0) {
      setError({ code: "needWeekday" });
      return;
    }
    if (form.recurrence !== "none" && !form.until) {
      setError({ code: "needUntil" });
      return;
    }
    const durationMin = Number(form.durationMin);
    const capacity = Number(form.capacity);
    if (!Number.isInteger(durationMin) || !Number.isInteger(capacity)) {
      setError({ code: "needIntegers" });
      return;
    }

    setPending(true);
    setError(null);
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
      const created = await api.createSessions(token, body);
      onCreated(created.itemList.length);
    } catch (err) {
      setError(err.message);
    } finally {
      setPending(false);
    }
  }

  const repeats = form.recurrence !== "none";
  const carryKept = carry ? carry.items.filter((item) => !carrySkipped.has(item.start)) : [];
  const plan = planDates(form);
  const kept = plan.dates.filter((date) => !skipped.has(stampDate(date)));
  const droppedAll = repeats && form.until && kept.length === 0 && (form.recurrence !== "weekly" || form.weekdays.length > 0);

  return (
    <DialogFrame title={t("create.title")} titleId={titleId} onDismiss={onDismiss}>
      <form ref={panelRef} onSubmit={onSubmit}>
        <p className="hint">{t("create.hint")}</p>
        {error ? (
          <p className="banner" role="alert">
            {translateError(t, error)}
          </p>
        ) : null}
        <div className="fields">
          <label className="wide">
            {t("create.name")}
            <input value={form.name} onChange={(event) => setField("name", event.target.value)} maxLength={80} required />
          </label>
          <label>
            {t("create.trainer")}
            <select value={form.trainerId} onChange={(event) => setField("trainerId", event.target.value)} required>
              {trainers.length === 0 ? <option value="">{t("create.noTrainer")}</option> : null}
              {trainers.map((trainer) => (
                <option key={trainer.id} value={trainer.id}>
                  {trainer.name}
                </option>
              ))}
            </select>
          </label>
          <div className="wide carry">
            <button className="button" type="button" disabled={carryPending || !form.trainerId} onClick={loadCarry}>
              {t("create.copyWeek")}
            </button>
            {carry && carry.items.length === 0 && carry.already === 0 ? (
              <p className="hint">{t("create.copyEmpty", { name: carry.trainerName })}</p>
            ) : null}
            {carry && carry.already > 0 ? (
              <p className="hint">
                {t("create.copyAlready", { count: carry.already, unit: sessionUnit(t, locale, carry.already) })}
              </p>
            ) : null}
            {carry && carry.items.length > 0 ? (
              <div className="date-plan">
                <p>{t("create.copyReady", { count: carryKept.length, unit: sessionUnit(t, locale, carryKept.length) })}</p>
                <ul>
                  {carryKept.map((item) => {
                    const when = formatStart(item.start, t);
                    const label = item.name + " · " + when.day + " " + when.time;
                    return (
                      <li key={item.start}>
                        <span>{label}</span>
                        <button
                          className="button button-quiet"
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
                        </button>
                      </li>
                    );
                  })}
                </ul>
                {carryKept.length === 0 ? <p className="hint">{t("create.noDates")}</p> : null}
                <button className="button button-add" type="button" disabled={carryPending || carryKept.length === 0} onClick={planCarry}>
                  {carryPending ? t("create.planning") : t("create.copySubmit")}
                </button>
              </div>
            ) : null}
          </div>
          <label>
            {t("create.room")}
            <input value={form.room} onChange={(event) => setField("room", event.target.value)} maxLength={40} required />
          </label>
          <label>
            {t("create.duration")}
            <input
              type="number"
              min={15}
              max={180}
              step={1}
              value={form.durationMin}
              onChange={(event) => setField("durationMin", event.target.value)}
              required
            />
          </label>
          <label>
            {t("create.capacity")}
            <input
              type="number"
              min={1}
              max={40}
              step={1}
              value={form.capacity}
              onChange={(event) => setField("capacity", event.target.value)}
              required
            />
          </label>
          <label>
            {t("create.starts")}
            <input type="datetime-local" value={form.start} onChange={(event) => setField("start", event.target.value)} required />
          </label>
          <label>
            {t("create.repeats")}
            <select value={form.recurrence} onChange={(event) => setField("recurrence", event.target.value)}>
              <option value="none">{t("create.none")}</option>
              <option value="daily">{t("create.daily")}</option>
              <option value="weekdays">{t("create.weekdays")}</option>
              <option value="weekly">{t("create.weekly")}</option>
            </select>
          </label>
          {repeats ? (
            <label>
              {t("create.lastDate")}
              <input type="date" value={form.until} onChange={(event) => setField("until", event.target.value)} required />
            </label>
          ) : null}
          {form.recurrence === "weekly" ? (
            <fieldset className="wide">
              <legend>{t("create.days")}</legend>
              <div className="checks">
                {WEEKDAY_VALUES.map((value) => (
                  <label key={value} className="check">
                    <input
                      type="checkbox"
                      checked={form.weekdays.includes(value)}
                      onChange={() => toggleWeekday(value)}
                    />
                    {t("day.short." + value)}
                  </label>
                ))}
              </div>
            </fieldset>
          ) : null}
          {repeats && kept.length > 0 ? (
            <div className="wide date-plan">
              <p>{t("create.dates", { count: kept.length, unit: sessionUnit(t, locale, kept.length) })}</p>
              <ul>
                {kept.map((date) => {
                  const stamp = stampDate(date);
                  const when = formatStart(date.toISOString(), t);
                  const label = when.day + " " + when.time;
                  return (
                    <li key={stamp}>
                      <span>{label}</span>
                      <button
                        className="button button-quiet"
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
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null}
          {droppedAll ? <p className="hint wide">{t("create.noDates")}</p> : null}
        </div>
        <div className="dialog-actions">
          <button className="button" type="button" onClick={onDismiss}>
            {t("create.cancel")}
          </button>
          <button className="button button-add" type="submit" disabled={pending || !form.trainerId || droppedAll}>
            {pending ? t("create.pending") : t("create.submit")}
          </button>
        </div>
      </form>
    </DialogFrame>
  );
}
