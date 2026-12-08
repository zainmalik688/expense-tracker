// Simple line icons (2 px stroke) and the rounded-square icon tile from the design.
// Pure SVG attributes, no inline styles, so they are allowed by the strict CSP.
const PATHS = {
  medicine: (
    <>
      <rect x="3" y="9" width="18" height="6" rx="3" transform="rotate(-45 12 12)" />
      <path d="M9.2 9.2l5.6 5.6" />
    </>
  ),
  food: <path d="M7 3v8a2 2 0 0 0 2 2v8M5 3v5M9 3v5M17 3c-2 2-2.5 5-2.5 8h3v10" />,
  outing: <path d="M3 20h18M6 20V10l6-5 6 5v10M10 20v-5h4v5" />,
  subscription: (
    <>
      <rect x="4" y="5" width="16" height="15" rx="2" />
      <path d="M4 10h16M8 3v4M16 3v4M9 15l2 2 4-4" />
    </>
  ),
  savings: <path d="M5 11a7 6 0 0 1 13-2h2v4h-2a7 6 0 0 1-3 3v3h-3v-2h-2v2H7v-3a6 6 0 0 1-2-5z" />,
  goals: (
    <>
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="12" r="4" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </>
  ),
  check: <path d="M5 12l5 5 9-10" />,
  chevron: <path d="M9 6l6 6-6 6" />,
  today: <path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z" />,
  history: <path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" />,
  chat: <path d="M4 5h16v11H9l-5 4z" />,
  settings: (
    <>
      <path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
      <circle cx="16" cy="7" r="2" />
      <circle cx="10" cy="17" r="2" />
    </>
  ),
};

export function Icon({ name, className = "h-5 w-5" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {PATHS[name]}
    </svg>
  );
}

// Tile colours per bucket. Mustard is light, so its icon is dark.
export const TILE = {
  medicine: "bg-plum text-cream",
  food: "bg-terra text-cream",
  outing: "bg-mustard text-ink",
  subscription: "bg-ink text-cream",
  savings: "bg-forest text-cream",
  goals: "bg-forest text-cream",
};

export function IconTile({ name, tone = TILE[name], small = false }) {
  const size = small ? "h-9 w-9 rounded-[11px]" : "h-[42px] w-[42px] rounded-[13px]";
  return (
    <span className={`flex shrink-0 items-center justify-center ${size} ${tone}`}>
      <Icon name={name} className={small ? "h-[18px] w-[18px]" : "h-[22px] w-[22px]"} />
    </span>
  );
}
