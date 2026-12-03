import { Dropdown } from "react-bootstrap";

const OPTIONS = [0, 1, 2, 3, 4];

export function GuestMenu({ value, max, disabled, label, onPick }) {
  return (
    <Dropdown>
      <Dropdown.Toggle variant="outline-secondary" disabled={disabled} aria-label={label}>
        {value > 0 ? "+" + value : "+"}
      </Dropdown.Toggle>
      <Dropdown.Menu>
        {OPTIONS.map((count) => (
          <Dropdown.Item
            key={count}
            active={count === value}
            disabled={count > max}
            onClick={() => {
              if (count !== value) onPick(count);
            }}
          >
            {"+" + count}
          </Dropdown.Item>
        ))}
      </Dropdown.Menu>
    </Dropdown>
  );
}
