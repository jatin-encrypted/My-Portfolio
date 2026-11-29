import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

export const alt =
  "Jatin Kukreja on an oscilloscope screen: AI agents, Web3 and secure systems where the model proposes and deterministic rules decide.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const W = 1200;
const H = 630;
const DIV = 100;

/** The hero's signal, triggered: same shape as the live trace on the site. */
function wavePath(yc: number, amp: number, cycles: number) {
  const pts: string[] = [];
  for (let x = 0; x <= W; x += 4) {
    const u = (x / W) * cycles + 0.08;
    const v = Math.sin(Math.PI * 2 * u) + 0.34 * Math.sin(Math.PI * 6 * u + 0.6) + 0.12 * Math.sin(Math.PI * 14 * u + 1.3);
    pts.push(`${x === 0 ? "M" : "L"}${x} ${(yc - (amp * v) / 1.42).toFixed(1)}`);
  }
  return pts.join(" ");
}

export default async function Image() {
  const [bold, medium] = await Promise.all([
    readFile(join(process.cwd(), "src/assets/mona-sans-800.woff")),
    readFile(join(process.cwd(), "src/assets/mona-sans-500.woff")),
  ]);
  const wave = wavePath(500, 52, 4.2);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          padding: "64px 72px",
          background: "#0a0b0d",
          color: "#eceef0",
          position: "relative",
          fontFamily: "Mona Sans",
        }}
      >
        {/* Graticule */}
        {Array.from({ length: Math.floor(W / DIV) + 1 }, (_, i) => (
          <div
            key={`v${i}`}
            style={{ position: "absolute", left: i * DIV, top: 0, width: 1, height: H, background: "rgba(236,238,240,0.06)" }}
          />
        ))}
        {Array.from({ length: Math.floor(H / DIV) + 1 }, (_, i) => (
          <div
            key={`h${i}`}
            style={{ position: "absolute", left: 0, top: i * DIV + 15, width: W, height: 1, background: "rgba(236,238,240,0.06)" }}
          />
        ))}

        {/* Signal and trigger */}
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", left: 0, top: 0 }}>
          <line x1="0" y1="485" x2={W} y2="485" stroke="rgba(196,240,74,0.45)" strokeWidth="1.5" strokeDasharray="7 7" />
          <path d={wave} fill="none" stroke="rgba(196,240,74,0.16)" strokeWidth="16" strokeLinejoin="round" />
          <path d={wave} fill="none" stroke="rgba(196,240,74,0.45)" strokeWidth="6" strokeLinejoin="round" />
          <path d={wave} fill="none" stroke="#eaffc4" strokeWidth="2.4" strokeLinejoin="round" />
        </svg>

        <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 24, color: "#9aa0a8", fontWeight: 500 }}>
          <div style={{ width: 12, height: 12, borderRadius: 6, background: "#c4f04a" }} />
          Open to internships, full-time roles and collaborations
        </div>
        <div
          style={{
            fontSize: 104,
            fontWeight: 500,
            letterSpacing: "0.04em",
            lineHeight: 1,
            marginTop: 34,
            color: "#eaffc4",
            textShadow: "0 0 18px rgba(196,240,74,0.55), 0 0 2px rgba(234,255,196,0.9)",
          }}
        >
          JATIN KUKREJA
        </div>
        <div style={{ fontSize: 32, fontWeight: 500, color: "#9aa0a8", marginTop: 26, maxWidth: 880, lineHeight: 1.3 }}>
          AI agents, Web3 and secure systems where the model proposes and deterministic rules decide.
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Mona Sans", data: bold, weight: 800, style: "normal" },
        { name: "Mona Sans", data: medium, weight: 500, style: "normal" },
      ],
    }
  );
}
