import { createVisualComponent, useEffect, useState } from "uu5g05";
import Uu5Elements from "uu5g05-elements";
import Uu5Forms from "uu5g05-forms";
import { useAppLsi } from "../../lsi/import-lsi.js";
import { createBody } from "../create-body.js";
import { useSessionList } from "../use-session-list.js";

const WEEKDAYS = [
  ["1", "mon"],
  ["2", "tue"],
  ["3", "wed"],
  ["4", "thu"],
  ["5", "fri"],
  ["6", "sat"],
  ["0", "sun"],
];

const CreateModal = createVisualComponent({
  uu5Tag: "Gym.Session.CreateModal",
  render(props) {
    const lsi = useAppLsi(["session", "create"]);
    const alertBus = Uu5Elements.useAlertBus();
    const { handlerMap } = useSessionList();
    const [trainers, setTrainers] = useState(null);
    const [trainerId, setTrainerId] = useState("");
    const [recurrence, setRecurrence] = useState("none");
    const [preview, setPreview] = useState(null);
    const [dropped, setDropped] = useState([]);
    const [planning, setPlanning] = useState(false);

    useEffect(() => {
      let cancelled = false;
      handlerMap
        .loadTrainers()
        .then((list) => {
          if (cancelled) return;
          setTrainers(list);
          setTrainerId(list[0] ? list[0].id : "");
        })
        .catch(() => {
          if (!cancelled) setTrainers([]);
        });
      return () => {
        cancelled = true;
      };
    }, []);

    async function onSubmit(event) {
      await handlerMap.create(createBody({ ...event.data.value, trainerId: event.data.value.trainerId || trainerId }));
      return true;
    }

    async function copyWeek() {
      setPlanning(true);
      try {
        const plan = await handlerMap.planWeek(trainerId);
        setPreview(plan);
        setDropped([]);
      } catch {
        setPreview(null);
      } finally {
        setPlanning(false);
      }
    }

    async function planKept() {
      if (!preview) return;
      const kept = preview.items.filter((item) => !dropped.includes(item.start));
      setPlanning(true);
      try {
        for (const item of kept) {
          await handlerMap.create({
            name: item.name,
            trainerId: item.trainerId,
            room: item.room,
            durationMin: item.durationMin,
            capacity: item.capacity,
            recurrence: "none",
            start: item.start,
          });
        }
        if (props.onClose) props.onClose();
      } catch (err) {
        alertBus.addAlert({ message: err && err.message ? err.message : lsi.failed, priority: "error" });
      } finally {
        setPlanning(false);
      }
    }

    const kept = preview ? preview.items.filter((item) => !dropped.includes(item.start)) : [];
    const layout = ["name", "trainerId", "room", "durationMin", "capacity", "start", "recurrence"];
    if (recurrence === "weekly") layout.push("weekdays");
    if (recurrence !== "none") layout.push("until");

    return (
      <Uu5Forms.Form.Provider
        initialValue={{
          durationMin: 60,
          capacity: 12,
          recurrence: "none",
          trainerId: trainers && trainers[0] ? trainers[0].id : "",
          weekdays: [],
        }}
        onSubmit={onSubmit}
        onSubmitted={(event) => {
          if (event.data.submitResult && props.onClose) props.onClose();
        }}
      >
        <Uu5Elements.Modal
          open={props.open}
          header={lsi.title}
          onClose={props.onCancel || props.onClose}
          footer={<Uu5Forms.SubmitButton significance="common" disabled={!trainerId}>{lsi.submit}</Uu5Forms.SubmitButton>}
        >
          {trainers === null ? <Uu5Elements.Pending /> : null}
          {trainers ? (
            <Uu5Forms.Form.View gridLayout={layout.join(", ")}>
              <Uu5Forms.FormText name="name" label={lsi.name} required />
              <Uu5Forms.FormSelect
                name="trainerId"
                label={lsi.trainer}
                required
                itemList={trainers.map((trainer) => ({ value: trainer.id, children: trainer.name }))}
                onChange={(event) => {
                  setTrainerId(event.data.value);
                  setPreview(null);
                  setDropped([]);
                }}
              />
              <Uu5Forms.FormText name="room" label={lsi.room} required />
              <Uu5Forms.FormNumber name="durationMin" label={lsi.duration} min={15} max={180} required />
              <Uu5Forms.FormNumber name="capacity" label={lsi.capacity} min={1} required />
              <Uu5Forms.FormDateTime name="start" label={lsi.start} required />
              <Uu5Forms.FormSelect
                name="recurrence"
                label={lsi.recurrence}
                itemList={[
                  { value: "none", children: lsi.none },
                  { value: "daily", children: lsi.daily },
                  { value: "weekdays", children: lsi.weekdays },
                  { value: "weekly", children: lsi.weekly },
                ]}
                onChange={(event) => setRecurrence(event.data.value)}
              />
              {recurrence === "weekly" ? (
                <Uu5Forms.FormCheckboxes
                  name="weekdays"
                  label={lsi.days}
                  itemList={WEEKDAYS.map(([value, key]) => ({ value, children: lsi[key] }))}
                  required
                />
              ) : null}
              {recurrence !== "none" ? <Uu5Forms.FormDate name="until" label={lsi.until} required /> : null}
            </Uu5Forms.Form.View>
          ) : null}
          <Uu5Elements.Button disabled={planning || !trainerId} onClick={copyWeek}>
            {lsi.copy}
          </Uu5Elements.Button>
          {preview && preview.items.length === 0 && preview.already === 0 ? (
            <p>{lsi.empty.replace("{name}", preview.trainerName)}</p>
          ) : null}
          {preview && preview.already > 0 ? <p>{lsi.already.replace("{count}", String(preview.already))}</p> : null}
          {preview && preview.items.length > 0 ? (
            <div>
              <p>{lsi.ready.replace("{count}", String(kept.length))}</p>
              {kept.map((item) => (
                <div key={item.start}>
                  <span>
                    {item.name} <Uu5Elements.DateTime value={item.start} />
                  </span>
                  <Uu5Elements.Button
                    onClick={() => setDropped((current) => current.concat(item.start))}
                  >
                    {lsi.drop}
                  </Uu5Elements.Button>
                </div>
              ))}
              <Uu5Elements.Button disabled={planning || kept.length === 0} onClick={planKept}>
                {lsi.plan}
              </Uu5Elements.Button>
            </div>
          ) : null}
        </Uu5Elements.Modal>
      </Uu5Forms.Form.Provider>
    );
  },
});

export { CreateModal };
