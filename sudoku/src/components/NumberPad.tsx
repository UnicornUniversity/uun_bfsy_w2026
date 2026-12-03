type NumberPadProps = {
  digit: number | null;
  disabled: boolean;
  eraseDisabled: boolean;
  onDigit: (digit: number) => void;
  onErase: () => void;
};

export function NumberPad({ digit, disabled, eraseDisabled, onDigit, onErase }: NumberPadProps) {
  return (
    <div className="pad">
      {Array.from({ length: 9 }, (_, offset) => {
        const value = offset + 1;
        return (
          <button
            key={value}
            type="button"
            className="digit"
            aria-pressed={digit === value}
            disabled={disabled}
            onClick={() => onDigit(value)}
          >
            {value}
          </button>
        );
      })}
      <button type="button" className="erase" disabled={disabled || eraseDisabled} onClick={onErase}>
        Erase
      </button>
    </div>
  );
}
