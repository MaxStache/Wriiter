/**
 * One icon family: 15px box, 1.4 stroke, round caps. Drawn inline so they take
 * their colour from the button and stay consistent with each other.
 */
interface IconProps {
  label?: string;
}

function frame(children: React.ReactNode, label?: string) {
  return (
    <svg
      className="glyph"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden={label ? undefined : true}
      role={label ? 'img' : undefined}
      aria-label={label}
    >
      {children}
    </svg>
  );
}

export function IconHome({ label }: IconProps = {}) {
  return frame(
    <>
      <path d="M2.5 7 8 2.5 13.5 7v6a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1z" />
      <path d="M6.5 14V9.5h3V14" />
    </>,
    label,
  );
}

export function IconPanel({ label }: IconProps = {}) {
  return frame(
    <>
      <rect x="2" y="3" width="12" height="10" rx="1.5" />
      <path d="M6.5 3v10" />
    </>,
    label,
  );
}

export function IconGear({ label }: IconProps = {}) {
  return frame(
    <>
      <circle cx="8" cy="8" r="2.1" />
      <path d="M8 1.8v1.6M8 12.6v1.6M14.2 8h-1.6M3.4 8H1.8M12.4 3.6l-1.1 1.1M4.7 11.3l-1.1 1.1M12.4 12.4l-1.1-1.1M4.7 4.7 3.6 3.6" />
    </>,
    label,
  );
}

export function IconMoon({ label }: IconProps = {}) {
  return frame(<path d="M13 9.6A5.6 5.6 0 0 1 6.4 3a5.6 5.6 0 1 0 6.6 6.6z" />, label);
}

export function IconSun({ label }: IconProps = {}) {
  return frame(
    <>
      <circle cx="8" cy="8" r="2.8" />
      <path d="M8 1.6v1.3M8 13.1v1.3M14.4 8h-1.3M2.9 8H1.6M12.5 3.5l-.9.9M4.4 11.6l-.9.9M12.5 12.5l-.9-.9M4.4 4.4l-.9-.9" />
    </>,
    label,
  );
}

export function IconDocument({ label }: IconProps = {}) {
  return frame(
    <>
      <path d="M4 2h5l3 3v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1z" />
      <path d="M9 2v3.5h3" />
    </>,
    label,
  );
}

/**
 * The Wriiter mark: the ii of the name read as two voices, stems of unequal
 * length hanging from a common line. Same drawing as the favicon.
 */
export function Mark({ label }: IconProps = {}) {
  return (
    <svg
      className="mark"
      viewBox="0 0 256 256"
      fill="currentColor"
      aria-hidden={label ? undefined : true}
      role={label ? 'img' : undefined}
      aria-label={label}
    >
      <circle cx="79" cy="61" r="24" />
      <rect x="56" y="99" width="46" height="116" />
      <circle cx="183" cy="61" r="24" />
      <rect x="160" y="99" width="46" height="84" />
    </svg>
  );
}
