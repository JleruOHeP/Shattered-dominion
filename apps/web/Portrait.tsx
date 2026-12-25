import type { Card } from "../../packages/game-content";
export function Portrait({ card: c }: { card: Card }) {
  const k = c.faction === "Kiln",
    z = c.faction === "Zenith";
  const id = c.id;
  return (
    <svg viewBox="0 0 300 220" width="100%" aria-hidden="true">
      <defs>
        <radialGradient id={id}>
          <stop stopColor="currentColor" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id + "s"} x2="0.8" y2="1">
          <stop stopColor="currentColor" />
          <stop offset=".4" stopColor="#334153" />
          <stop offset="1" stopColor="#0d121e" />
        </linearGradient>
      </defs>
      <rect width="300" height="220" fill={"url(#" + id + ")"} opacity=".55" />
      <g stroke="currentColor" fill="none" opacity=".55">
        <circle cx="150" cy="112" r="96" />
        <circle cx="150" cy="112" r="90" strokeDasharray="1 6" />
        <path d="M0 112H300M150 0V220" />
      </g>
      {[1, -1].map((d) => (
        <g
          key={d}
          transform={"translate(150 0) scale(" + d + " 1)"}
          fill="#0b101b"
          stroke="currentColor"
          strokeWidth=".7"
        >
          <path d="M0 220H148L137 191 67 160 42 124H0" />
          <path
            fill={"url(#" + id + "s)"}
            d="M32 220L64 162 103 151 136 172 150 220Z"
          />
          <path d="M42 220L68 176 100 164 130 179 76 187 56 220" />
          <path fill="currentColor" d="M85 193L138 183 91 199Z" />
          <path d="M0 194L52 161 67 115 50 48 0 27" />
          <path
            fill={"url(#" + id + "s)"}
            d={
              k
                ? "M0 25L36 32 56 55 63 104 0 88Z"
                : z
                  ? "M0 15L45 51 78 16 57 85 0 102Z"
                  : "M0 20L54 44 80 110 70 173 47 120 0 78Z"
            }
          />
          <path
            d={
              k
                ? "M20 42L45 53 53 87 35 73Z"
                : z
                  ? "M10 75L50 50 23 79Z"
                  : "M0 28L48 48 57 70 0 52Z"
            }
          />
          <path
            fill="currentColor"
            stroke="none"
            style={{ filter: "drop-shadow(0 0 5px currentColor)" }}
            d={
              z
                ? "M0 109L53 87 36 109 0 115Z"
                : k
                  ? "M6 104L56 108 42 117 15 114Z"
                  : "M4 98L41 91 27 104 7 108Z"
            }
          />
          <path
            fill={"url(#" + id + "s)"}
            d={
              k
                ? "M0 130L30 122 55 121 41 158 0 176Z"
                : z
                  ? "M0 123L23 119 53 103 31 154 0 181Z"
                  : "M0 115L40 110 30 148 0 172Z"
            }
          />
          <path d="M6 135L25 126 17 151 6 159Z" />
        </g>
      ))}
    </svg>
  );
}
