/**
 * One icon family: 15px box, 1.4 stroke, round caps. Drawn inline so they take
 * their colour from the button and stay consistent with each other. A parent
 * resizes them with [&_svg]: utilities.
 */
interface IconProps {
  label?: string;
}

function frame(children: React.ReactNode, label?: string) {
  return (
    <svg
      className="size-[15px] shrink-0"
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

/** Half-filled circle: light and dark paper. */
export function IconContrast({ label }: IconProps = {}) {
  return frame(
    <>
      <circle cx="8" cy="8" r="5.6" />
      <path d="M8 2.4a5.6 5.6 0 0 1 0 11.2z" fill="currentColor" />
    </>,
    label,
  );
}

export function IconPen({ label }: IconProps = {}) {
  return frame(
    <>
      <path d="M3 13h2.5L13 5.5 10.5 3 3 10.5z" />
      <path d="M9 4.5 11.5 7" />
    </>,
    label,
  );
}

export function IconKeyboard({ label }: IconProps = {}) {
  return frame(
    <>
      <rect x="1.8" y="4" width="12.4" height="8" rx="1.5" />
      <path d="M4.5 6.6h.01M7 6.6h.01M9.5 6.6h.01M12 6.6h.01M5 9.4h6" />
    </>,
    label,
  );
}

/** A stack of discs: what is stored in the browser. */
export function IconStorage({ label }: IconProps = {}) {
  return frame(
    <>
      <ellipse cx="8" cy="4" rx="5" ry="2" />
      <path d="M3 4v8c0 1.1 2.2 2 5 2s5-.9 5-2V4" />
      <path d="M3 8c0 1.1 2.2 2 5 2s5-.9 5-2" />
    </>,
    label,
  );
}

/** Lines of text with a spark: words offered as you type. */
export function IconSuggest({ label }: IconProps = {}) {
  return frame(
    <>
      <path d="M2.5 4.5h6M2.5 8h8M2.5 11.5h5" />
      <path d="M12.5 1.8v3M11 3.3h3" />
    </>,
    label,
  );
}

/** The return key's arrow. */
export function IconEnter({ label }: IconProps = {}) {
  return frame(
    <>
      <path d="M13 3v4.5a1.5 1.5 0 0 1-1.5 1.5H3.5" />
      <path d="M6 6.5 3.5 9 6 11.5" />
    </>,
    label,
  );
}

/** A sheet with its wide left margin ruled in: how the page is set. */
export function IconPage({ label }: IconProps = {}) {
  return frame(
    <>
      <rect x="3" y="1.8" width="10" height="12.4" rx="1" />
      <path d="M6 1.8v12.4" />
      <path d="M8 5h3M8 7.5h3M8 10h2" />
    </>,
    label,
  );
}

/** A globe: the language the interface speaks. */
export function IconGlobe({ label }: IconProps = {}) {
  return frame(
    <>
      <circle cx="8" cy="8" r="5.8" />
      <path d="M2.2 8h11.6" />
      <path d="M8 2.2c1.6 1.7 2.4 3.6 2.4 5.8S9.6 12.1 8 13.8C6.4 12.1 5.6 10.2 5.6 8S6.4 3.9 8 2.2z" />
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
      className="size-[22px] shrink-0 text-primary"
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

/** "Becomes": what you type, then what it turns into. */
export function IconArrowRight({ label }: IconProps = {}) {
  return frame(
    <>
      <path d="M3 8h9.5" />
      <path d="M9.5 4.8 12.7 8l-3.2 3.2" />
    </>,
    label,
  );
}

/** A target: the daily goal. */
export function IconTarget({ label }: IconProps = {}) {
  return frame(
    <>
      <circle cx="8" cy="8" r="5.8" />
      <circle cx="8" cy="8" r="2.6" />
      <path d="M8 8h.01" />
    </>,
    label,
  );
}
