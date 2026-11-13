import { useEffect, useRef } from "react";
import { Button } from "react-bootstrap";
import { useI18n } from "../../i18n.jsx";

export function DayNav({ groups }) {
  const { t } = useI18n();
  const ref = useRef(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    const write = () => {
      document.documentElement.style.setProperty("--uxb-daynav-height", node.offsetHeight + "px");
    };
    write();
    const observer = new ResizeObserver(write);
    observer.observe(node);
    return () => {
      observer.disconnect();
      document.documentElement.style.setProperty("--uxb-daynav-height", "0px");
    };
  }, [groups.length]);

  if (!groups.length) return null;

  const now = new Date();
  const today =
    now.getFullYear() +
    "-" +
    String(now.getMonth() + 1).padStart(2, "0") +
    "-" +
    String(now.getDate()).padStart(2, "0");

  return (
    <nav ref={ref} className="uxb-days d-flex gap-2 overflow-auto" aria-label={t("board.list")}>
      {groups.map((group) => {
        const date = new Date(group.start);
        return (
          <Button
            key={group.key}
            type="button"
            variant={group.key === today ? "primary" : "light"}
            onClick={() =>
              document.getElementById("day-" + group.key)?.scrollIntoView({ behavior: "smooth", block: "start" })
            }
          >
            {t("day.short." + date.getDay())} {date.getDate()}
          </Button>
        );
      })}
    </nav>
  );
}
