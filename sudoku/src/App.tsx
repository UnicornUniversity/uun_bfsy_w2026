import { useEffect, useRef, useState } from "react";
import { Board } from "./components/Board";
import { NumberPad } from "./components/NumberPad";
import { generate, type Level } from "./game/generate";
import { clashIndexes, isCompleteAndValid } from "./game/rules";

const LEVELS: { id: Level; label: string }[] = [
  { id: "simple", label: "Simple" },
  { id: "medium", label: "Medium" },
  { id: "difficult", label: "Difficult" },
];

function moveSelection(current: number | null, key: string): number {
  if (current == null) return 0;
  const row = Math.floor(current / 9);
  const column = current % 9;
  if (key === "ArrowLeft") return row * 9 + ((column + 8) % 9);
  if (key === "ArrowRight") return row * 9 + ((column + 1) % 9);
  if (key === "ArrowUp") return ((row + 8) % 9) * 9 + column;
  if (key === "ArrowDown") return ((row + 1) % 9) * 9 + column;
  return current;
}

export default function App() {
  const [level, setLevel] = useState<Level>("simple");
  const [gameId, setGameId] = useState(0);
  const [values, setValues] = useState<number[]>(() => Array(81).fill(0));
  const [givens, setGivens] = useState<boolean[]>(() => Array(81).fill(false));
  const [selected, setSelected] = useState<number | null>(null);
  const [digit, setDigit] = useState<number | null>(null);
  const [dealing, setDealing] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(() => {
      try {
        const puzzle = generate(level);
        if (cancelled) return;
        setValues(puzzle.puzzle.slice());
        setGivens(puzzle.puzzle.map((value) => value !== 0));
        setError(null);
        setDealing(false);
      } catch {
        if (cancelled) return;
        setError("Could not deal a grid.");
        setDealing(false);
      }
    }, 0);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [gameId, level]);

  useEffect(() => {
    if (selected == null) return;
    const cell = document.getElementById(`cell-${selected}`);
    if (cell && document.activeElement !== cell) cell.focus();
  }, [selected]);

  function deal(next: Level) {
    setLevel(next);
    setDealing(true);
    setError(null);
    setSelected(null);
    setDigit(null);
    setGameId((current) => current + 1);
  }

  function selectCell(index: number) {
    if (dealing || error) return;
    setSelected(index);
    if (digit != null && !givens[index] && values[index] === 0) {
      setValues((current) => {
        const next = current.slice();
        next[index] = digit;
        return next;
      });
    }
  }

  function chooseDigit(nextDigit: number) {
    if (dealing || error) return;
    setDigit(nextDigit);
    if (selected == null || givens[selected]) return;
    setValues((current) => {
      if (current[selected] === nextDigit) return current;
      const next = current.slice();
      next[selected] = nextDigit;
      return next;
    });
  }

  function erase() {
    if (dealing || error || selected == null || givens[selected]) return;
    setValues((current) => {
      if (current[selected] === 0) return current;
      const next = current.slice();
      next[selected] = 0;
      return next;
    });
  }

  const onKeyDown = useRef<(event: KeyboardEvent) => void>(() => {});
  onKeyDown.current = (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey || dealing || error) return;
    if (event.key >= "1" && event.key <= "9") {
      event.preventDefault();
      chooseDigit(Number(event.key));
      return;
    }
    if (event.key === "Backspace" || event.key === "Delete") {
      event.preventDefault();
      erase();
      return;
    }
    if (event.key.startsWith("Arrow")) {
      event.preventDefault();
      setSelected((current) => moveSelection(current, event.key));
    }
  };

  useEffect(() => {
    const listener = (event: KeyboardEvent) => onKeyDown.current(event);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);

  const solved = !dealing && error == null && isCompleteAndValid(values);
  const clashes = clashIndexes(values);
  const playing = !dealing && error == null;
  const canErase =
    playing && selected != null && !givens[selected] && values[selected] !== 0;

  return (
    <main className="app">
      <h1>Sudoku</h1>
      <div className="levels" role="group" aria-label="New game">
        {LEVELS.map((item) => (
          <button
            key={item.id}
            type="button"
            className="level"
            aria-pressed={item.id === level}
            onClick={() => deal(item.id)}
            onMouseOver={() => console.log(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>
      {solved ? (
        <p className="solved" role="status">
          Solved
        </p>
      ) : null}
      <div className="board-slot">
        {dealing ? (
          <p className="dealing" role="status">
            Dealing a new grid…
          </p>
        ) : error ? (
          <p className="dealing" role="alert">
            {error}
          </p>
        ) : (
          <Board
            values={values}
            givens={givens}
            clashes={clashes}
            selected={selected}
            onSelect={selectCell}
          />
        )}
      </div>
      <NumberPad
        digit={digit}
        disabled={!playing}
        eraseDisabled={!canErase}
        onDigit={chooseDigit}
        onErase={erase}
      />
    </main>
  );
}
