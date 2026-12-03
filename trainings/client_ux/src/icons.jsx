function Icon({ children }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      {children}
    </svg>
  );
}

export function IconPlus() {
  return (
    <Icon>
      <path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </Icon>
  );
}

export function IconRows() {
  return (
    <Icon>
      <path d="M4 7h16M4 12h16M4 17h16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </Icon>
  );
}

export function IconX() {
  return (
    <Icon>
      <path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </Icon>
  );
}

export function IconMark() {
  return (
    <svg className="mark-svg" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M8 12h8" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      <rect x="2.5" y="6.5" width="5" height="11" rx="1.6" fill="currentColor" />
      <rect x="16.5" y="6.5" width="5" height="11" rx="1.6" fill="currentColor" />
    </svg>
  );
}

export function IconPerson() {
  return (
    <Icon>
      <circle cx="12" cy="8" r="3" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M6 19c1.2-2.6 3.2-4 6-4s4.8 1.4 6 4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </Icon>
  );
}
