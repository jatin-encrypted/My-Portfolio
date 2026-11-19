import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

export const alt =
  "Jatin Kukreja. AI agents, Web3 and secure systems where the model proposes and deterministic rules decide.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  const [bold, medium] = await Promise.all([
    readFile(join(process.cwd(), "src/assets/mona-sans-800.woff")),
    readFile(join(process.cwd(), "src/assets/mona-sans-500.woff")),
  ]);

  const rings = Array.from({ length: 14 }, (_, i) => i);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "flex-end",
          padding: "72px 80px",
          background: "#0a0b0d",
          color: "#eceef0",
          position: "relative",
          fontFamily: "Mona Sans",
        }}
      >
        {/* Topographic rings, echoing the site's signal field */}
        {rings.map((i) => {
          const w = 220 + i * 70;
          const h = 160 + i * 52;
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: 930 - w / 2 + i * 6,
                top: 170 - h / 2 - i * 4,
                width: w,
                height: h,
                borderRadius: "50%",
                border: `1px solid ${i % 5 === 0 ? "rgba(196,240,74,0.55)" : "rgba(236,238,240,0.10)"}`,
                transform: `rotate(${-12 + i * 1.5}deg)`,
              }}
            />
          );
        })}

        <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 24, color: "#9aa0a8", fontWeight: 500 }}>
          <div style={{ width: 12, height: 12, borderRadius: 6, background: "#c4f04a" }} />
          Open to internships, full-time roles and collaborations
        </div>
        <div style={{ fontSize: 120, fontWeight: 800, letterSpacing: "-0.04em", lineHeight: 1, marginTop: 28 }}>
          Jatin Kukreja
        </div>
        <div style={{ fontSize: 34, fontWeight: 500, color: "#9aa0a8", marginTop: 28, maxWidth: 900, lineHeight: 1.3 }}>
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
