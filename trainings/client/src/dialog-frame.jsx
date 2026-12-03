import { useEffect, useRef } from "react";
import { IconX } from "./icons.jsx";
import { useI18n } from "./i18n.jsx";

export function DialogFrame({ title, titleId, onDismiss, focusClose = false, className = "", children }) {
  const { t } = useI18n();
  const closeRef = useRef(null);
  const dismissRef = useRef(onDismiss);
  dismissRef.current = onDismiss;

  useEffect(() => {
    function onKey(event) {
      if (event.key === "Escape") dismissRef.current();
    }
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    if (focusClose && !coarse) closeRef.current?.focus();
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
      if (window.scrollX !== 0) window.scrollTo(0, window.scrollY);
    };
  }, []);

  return (
    <div className="scrim" role="presentation" onClick={() => dismissRef.current()}>
      <div
        className={"panel dialog" + (className ? " " + className : "")}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="dialog-head">
          <h2 id={titleId}>{title}</h2>
          <button ref={closeRef} className="dialog-close" type="button" aria-label={t("dialog.close")} onClick={() => dismissRef.current()}>
            <IconX />
          </button>
        </div>
        <div className="dialog-body">{children}</div>
      </div>
    </div>
  );
}
