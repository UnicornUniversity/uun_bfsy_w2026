import { useEffect, useId, useRef, useState } from "react";

const OPTIONS = [0, 1, 2, 3, 4];

export function GuestMenu({ value, max, disabled, label, onPick }) {
  const [open, setOpen] = useState(false);
  const root = useRef(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return undefined;
    function onPointer(event) {
      if (!root.current || root.current.contains(event.target)) return;
      setOpen(false);
    }
    function onKey(event) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="guest-menu" ref={root}>
      <button
        className="button guest-chip"
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={label}
        disabled={disabled}
        onClick={() => setOpen((current) => !current)}
      >
        {value > 0 ? "+" + value : "+"}
      </button>
      {open ? (
        <div className="guest-list" id={menuId} role="menu" aria-label={label}>
          {OPTIONS.map((count) => (
            <button
              key={count}
              type="button"
              role="menuitemradio"
              aria-checked={count === value}
              disabled={count > max}
              onClick={() => {
                setOpen(false);
                if (count !== value) onPick(count);
              }}
            >
              {"+" + count}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
