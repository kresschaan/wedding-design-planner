export function TopDownChair({ accent }: { accent: string }) {
  return (
    <svg viewBox="0 0 48 48" className="pointer-events-none h-[78%] w-[78%]" aria-hidden>
      <ellipse cx="24" cy="17" rx="11" ry="10" fill="#fcd4a4" stroke="#172554" strokeWidth="2" />
      <path
        d="M10 30c0-6 6-10 14-10s14 4 14 10v6H10v-6z"
        fill={accent}
        stroke="#172554"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <ellipse cx="24" cy="15" rx="4" ry="3.5" fill="#1e293b" opacity="0.55" />
    </svg>
  );
}

export function MiniTree() {
  return (
    <svg viewBox="0 0 40 48" className="pointer-events-none h-[85%] w-[85%]" aria-hidden>
      <path
        d="M20 6 L32 22 L26 22 L34 34 L6 34 L14 22 L8 22 Z"
        fill="#4ade80"
        stroke="#14532d"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <rect
        x="17"
        y="32"
        width="6"
        height="12"
        rx="1"
        fill="#78350f"
        stroke="#422006"
        strokeWidth="1.5"
      />
    </svg>
  );
}

/** Bouquet-style flower on a stand — reads clearly as florals, not a tree. */
export function IconFlowerStand() {
  const petalAngles = [0, 72, 144, 216, 288] as const;
  return (
    <svg viewBox="0 0 40 48" className="pointer-events-none h-[88%] w-[88%]" aria-hidden>
      <path
        d="M11 38 L13.5 46 H26.5 L29 38 Q20 34.5 11 38 Z"
        fill="#92400e"
        stroke="#422006"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M20 37 V20" stroke="#166534" strokeWidth="2.25" strokeLinecap="round" />
      <path
        d="M20 30 Q11 28 9 20"
        fill="none"
        stroke="#15803d"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M20 32 Q29 29 31 21"
        fill="none"
        stroke="#15803d"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <g transform="translate(20 17)">
        {petalAngles.map((deg) => (
          <ellipse
            key={deg}
            cx="0"
            cy="-8"
            rx="6"
            ry="5"
            fill="#fbcfe8"
            stroke="#9d174d"
            strokeWidth="1.2"
            transform={`rotate(${deg})`}
          />
        ))}
        <circle cx="0" cy="0" r="4.5" fill="#fef08a" stroke="#854d0e" strokeWidth="1.2" />
      </g>
    </svg>
  );
}

export function IconGift() {
  return (
    <svg width="100%" height="100%" viewBox="0 0 32 32" aria-hidden>
      <rect
        x="4"
        y="12"
        width="24"
        height="16"
        rx="2"
        fill="#fda4af"
        stroke="#172554"
        strokeWidth="2"
      />
      <path
        d="M16 12V6h6a3 3 0 010 6H16zm0 0H10a3 3 0 110 6h6V12z"
        fill="#fb7185"
        stroke="#172554"
        strokeWidth="2"
      />
      <path d="M16 6v20" stroke="#172554" strokeWidth="2" />
    </svg>
  );
}

export function IconCake() {
  return (
    <svg viewBox="0 0 32 32" className="h-[70%] w-[70%]" aria-hidden>
      <rect
        x="6"
        y="18"
        width="20"
        height="10"
        rx="2"
        fill="#fef3c7"
        stroke="#1e293b"
        strokeWidth="1.5"
      />
      <rect
        x="9"
        y="12"
        width="14"
        height="8"
        rx="1.5"
        fill="#fce7f3"
        stroke="#1e293b"
        strokeWidth="1.5"
      />
      <rect
        x="12"
        y="6"
        width="8"
        height="8"
        rx="1"
        fill="#fff7ed"
        stroke="#1e293b"
        strokeWidth="1.5"
      />
      <circle cx="16" cy="5" r="2.5" fill="#f472b6" stroke="#1e293b" strokeWidth="1.2" />
    </svg>
  );
}

export function IconSpeaker() {
  return (
    <svg viewBox="0 0 32 32" className="h-[72%] w-[72%]" aria-hidden>
      <rect
        x="8"
        y="6"
        width="16"
        height="20"
        rx="3"
        fill="#334155"
        stroke="#0f172a"
        strokeWidth="1.5"
      />
      <circle cx="16" cy="14" r="5" fill="#64748b" stroke="#0f172a" strokeWidth="1.2" />
      <circle cx="16" cy="14" r="2" fill="#cbd5e1" />
      <rect x="12" y="22" width="8" height="2" rx="1" fill="#94a3b8" />
    </svg>
  );
}

export function IconScreen() {
  return (
    <svg viewBox="0 0 40 20" className="h-[55%] w-[80%]" aria-hidden>
      <rect
        x="2"
        y="3"
        width="36"
        height="12"
        rx="1.5"
        fill="#e2e8f0"
        stroke="#1e293b"
        strokeWidth="1.5"
      />
      <path d="M20 15v4M14 19h12" stroke="#1e293b" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function IconDoor({ tone }: { tone: "in" | "out" }) {
  const fill = tone === "in" ? "#34d399" : "#fbbf24";
  return (
    <svg viewBox="0 0 36 40" className="h-[70%] w-[60%]" aria-hidden>
      <rect
        x="6"
        y="4"
        width="24"
        height="32"
        rx="2"
        fill={fill}
        stroke="#1e293b"
        strokeWidth="1.8"
      />
      <circle cx="26" cy="22" r="2" fill="#1e293b" />
      <path d="M10 10 L10 30" stroke="#1e293b" strokeWidth="1.2" opacity="0.35" />
    </svg>
  );
}

export function IconSofa() {
  return (
    <svg viewBox="0 0 48 28" className="h-[65%] w-[85%]" aria-hidden>
      <path
        d="M4 18 Q4 10 12 10 L36 10 Q44 10 44 18 L44 22 Q44 24 42 24 L6 24 Q4 24 4 22 Z"
        fill="#a78bfa"
        stroke="#1e293b"
        strokeWidth="1.8"
      />
      <rect
        x="6"
        y="8"
        width="36"
        height="8"
        rx="2"
        fill="#c4b5fd"
        stroke="#1e293b"
        strokeWidth="1.5"
      />
    </svg>
  );
}

export function IconBar() {
  return (
    <svg viewBox="0 0 40 32" className="h-[70%] w-[70%]" aria-hidden>
      <rect
        x="4"
        y="10"
        width="32"
        height="16"
        rx="2"
        fill="#fde68a"
        stroke="#1e293b"
        strokeWidth="1.5"
      />
      <rect
        x="10"
        y="4"
        width="6"
        height="14"
        rx="1"
        fill="#38bdf8"
        stroke="#1e293b"
        strokeWidth="1.2"
      />
      <rect
        x="22"
        y="4"
        width="6"
        height="14"
        rx="1"
        fill="#f472b6"
        stroke="#1e293b"
        strokeWidth="1.2"
      />
    </svg>
  );
}

export function IconBooth() {
  return (
    <svg viewBox="0 0 36 36" className="h-[75%] w-[75%]" aria-hidden>
      <rect
        x="6"
        y="8"
        width="24"
        height="22"
        rx="3"
        fill="#c4b5fd"
        stroke="#1e293b"
        strokeWidth="1.6"
      />
      <circle cx="18" cy="16" r="5" fill="#e9d5ff" stroke="#1e293b" strokeWidth="1.3" />
      <path d="M10 30h16" stroke="#1e293b" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
