// A clown pirate who falls apart one part per wrong guess.
const PARTS: { id: string; away: string; el: React.ReactNode }[] = [
  {
    id: 'left-arm',
    away: 'translate(-45px, 15px) rotate(-50deg)',
    el: (
      <>
        <rect x="58" y="78" width="18" height="50" rx="8" fill="#dc2626" />
        <circle cx="67" cy="133" r="8" fill="#fcd9b6" />
      </>
    ),
  },
  {
    id: 'right-arm',
    away: 'translate(45px, 15px) rotate(50deg)',
    el: (
      <>
        <rect x="124" y="78" width="18" height="50" rx="8" fill="#dc2626" />
        <circle cx="133" cy="133" r="8" fill="#fcd9b6" />
      </>
    ),
  },
  {
    id: 'left-leg',
    away: 'translate(-40px, 20px) rotate(-30deg)',
    el: (
      <>
        <rect x="83" y="148" width="15" height="48" rx="5" fill="#1e3a8a" />
        <ellipse cx="88" cy="200" rx="12" ry="7" fill="#78350f" />
      </>
    ),
  },
  {
    id: 'right-leg',
    away: 'translate(40px, 20px) rotate(30deg)',
    el: (
      <>
        <rect x="102" y="148" width="15" height="48" rx="5" fill="#1e3a8a" />
        <ellipse cx="112" cy="200" rx="12" ry="7" fill="#78350f" />
      </>
    ),
  },
  {
    id: 'lower-body',
    away: 'translate(-30px, 45px) rotate(-20deg)',
    el: (
      <>
        <rect x="80" y="124" width="40" height="28" rx="6" fill="#1e3a8a" />
        <rect x="80" y="124" width="40" height="7" fill="#facc15" />
      </>
    ),
  },
  {
    id: 'upper-body',
    away: 'translate(35px, 30px) rotate(25deg)',
    el: (
      <>
        <rect x="76" y="72" width="48" height="54" rx="10" fill="#dc2626" />
        <path d="M100 72 L92 96 L100 104 L108 96 Z" fill="#fcd9b6" />
      </>
    ),
  },
  {
    id: 'head',
    away: 'translate(0, -20px) rotate(-25deg)',
    el: (
      <>
        <circle cx="100" cy="46" r="24" fill="#fcd9b6" />
        <path d="M74 38 Q100 0 126 38 Z" fill="#1f2937" />
        <path
          d="M76 44 Q66 58 72 70 M124 44 Q134 58 128 70"
          stroke="#2563eb"
          strokeWidth="6"
          fill="none"
          strokeLinecap="round"
        />
        <circle cx="91" cy="44" r="2.5" fill="#1f2937" />
        <circle cx="109" cy="44" r="2.5" fill="#1f2937" />
        <circle cx="100" cy="52" r="6" fill="#ef4444" />
        <path
          d="M88 60 Q100 68 112 60"
          stroke="#1f2937"
          strokeWidth="2"
          fill="none"
        />
      </>
    ),
  },
]

export default function ChopChopFigure({ lost }: { lost: number }) {
  return (
    <svg
      viewBox="-30 -10 260 240"
      className="w-48 h-44 mx-auto"
      role="img"
      aria-label={`${lost} of ${PARTS.length} parts chopped off`}
    >
      {PARTS.map((p, i) => (
        <g
          key={p.id}
          style={{
            transform: i < lost ? p.away : 'none',
            transformBox: 'fill-box',
            transformOrigin: 'center',
            opacity: i < lost ? 0.85 : 1,
            transition: 'transform 400ms ease-out, opacity 400ms',
          }}
        >
          {p.el}
        </g>
      ))}
    </svg>
  )
}
