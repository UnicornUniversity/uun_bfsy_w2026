import { sharesUnit } from "../game/rules";

type BoardProps = {
  values: readonly number[];
  givens: readonly boolean[];
  clashes: ReadonlySet<number>;
  selected: number | null;
  onSelect: (index: number) => void;
};

function cellLabel(index: number, value: number, given: boolean): string {
  const row = Math.floor(index / 9) + 1;
  const column = (index % 9) + 1;
  const place = `Row ${row}, column ${column}`;
  if (value === 0) return `${place}, empty`;
  if (given) return `${place}, given ${value}`;
  return `${place}, ${value}`;
}

export function Board({ values, givens, clashes, selected, onSelect }: BoardProps) {
  return (
    <div className="sheet">
      <div className="board" role="grid" aria-label="Sudoku">
        {Array.from({ length: 81 }, (_, index) => {
          const row = Math.floor(index / 9);
          const column = index % 9;
          const value = values[index];
          const given = givens[index];
          const selectedCell = selected === index;
          const className = [
            "cell",
            value !== 0 && given ? "given" : "",
            value !== 0 && !given ? "entry" : "",
            selectedCell ? "selected" : "",
            selected != null && !selectedCell && sharesUnit(selected, index) ? "peer" : "",
            clashes.has(index) ? "clash" : "",
          ]
            .filter(Boolean)
            .join(" ");

          return (
            <button
              key={index}
              id={`cell-${index}`}
              type="button"
              role="gridcell"
              className={className}
              aria-label={cellLabel(index, value, given)}
              aria-invalid={clashes.has(index) || undefined}
              aria-selected={selectedCell}
              aria-rowindex={row + 1}
              aria-colindex={column + 1}
              tabIndex={selected === index || (selected == null && index === 0) ? 0 : -1}
              onClick={() => onSelect(index)}
            >
              {value === 0 ? "" : value}
            </button>
          );
        })}
        <svg className="lines" viewBox="0 0 9 9" preserveAspectRatio="none" aria-hidden="true">
          <path
            d="M1 0V9 M2 0V9 M4 0V9 M5 0V9 M7 0V9 M8 0V9 M0 1H9 M0 2H9 M0 4H9 M0 5H9 M0 7H9 M0 8H9"
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
          />
          <path
            d="M3 0V9 M6 0V9 M0 3H9 M0 6H9"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </div>
    </div>
  );
}
