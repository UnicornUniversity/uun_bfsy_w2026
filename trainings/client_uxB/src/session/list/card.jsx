import { Card as BsCard } from "react-bootstrap";
import { formatStart } from "../../format.js";
import { useI18n } from "../../i18n.jsx";

export function Card({ session }) {
  const { t } = useI18n();
  const start = formatStart(session.start, t);
  return (
    <BsCard className="mb-2">
      <BsCard.Body className="d-flex justify-content-between gap-3">
        <div>
          <div className="fw-semibold">{start.time}</div>
          <div>{session.name}</div>
          <div className="text-secondary">
            {session.trainer} · {session.room}
          </div>
        </div>
        <div className="text-nowrap">
          {session.taken}/{session.capacity}
        </div>
      </BsCard.Body>
    </BsCard>
  );
}
