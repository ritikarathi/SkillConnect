/**
 * Decorative artwork for the authentication pages. It is purely visual and
 * hidden from assistive technology. The white translucent shapes are designed
 * for the deep gradient panel and therefore work in both themes.
 */
export function AuthArtwork() {
  return (
    <svg
      className="auth-artwork"
      viewBox="0 0 420 320"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
      preserveAspectRatio="xMidYMid slice"
    >
      <circle cx="330" cy="72" r="150" fill="#FFFFFF" fillOpacity="0.06" />
      <circle cx="70" cy="268" r="112" fill="#FFFFFF" fillOpacity="0.05" />
      <circle cx="196" cy="150" r="86" fill="#FFFFFF" fillOpacity="0.04" />

      <g fill="#FFFFFF" fillOpacity="0.14">
        {Array.from({ length: 36 }).map((_, index) => {
          const column = index % 9
          const row = Math.floor(index / 9)
          return (
            <circle
              key={index}
              cx={28 + column * 16}
              cy={40 + row * 16}
              r={1.6}
            />
          )
        })}
      </g>

      <g
        fill="none"
        stroke="#FFFFFF"
        strokeOpacity="0.22"
        strokeWidth="2.4"
        strokeLinejoin="round"
      >
        <path d="M250 214 L296 236 L250 258 L204 236 Z" />
        <path d="M224 247 L224 266 C224 274 236 280 250 280 C264 280 276 274 276 266 L276 247 L250 258 Z" />
        <path d="M296 236 L296 262" stroke="#FFD166" strokeOpacity="0.5" />
      </g>
      <circle cx="296" cy="267" r="4" fill="#FFD166" fillOpacity="0.7" />

      <g fill="#FFFFFF" fillOpacity="0.18">
        <path d="M112 96 L118 114 L136 120 L118 126 L112 144 L106 126 L88 120 L106 114 Z" />
        <path d="M348 176 L353 189 L366 194 L353 199 L348 212 L343 199 L330 194 L343 189 Z" />
      </g>
    </svg>
  )
}
