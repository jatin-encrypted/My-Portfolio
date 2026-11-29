/**
 * Single-stroke vector capitals for the oscilloscope hero, drawn the way a
 * plotter or an XY scope would trace them: one continuous pass per stroke.
 * Units: cap height = 1, x grows right, y grows down (0 = cap line, 1 = baseline).
 */

export type Pt = readonly [number, number];
export type Stroke = Pt[];

interface Glyph {
  width: number;
  strokes: Stroke[];
}

const PI = Math.PI;

function arc(cx: number, cy: number, r: number, a0: number, a1: number, steps = 30): Pt[] {
  const pts: Pt[] = [];
  for (let i = 0; i <= steps; i++) {
    const a = a0 + ((a1 - a0) * i) / steps;
    pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  return pts;
}

const GLYPHS: Record<string, Glyph> = {
  J: {
    width: 0.68,
    strokes: [[[0.68, 0], [0.68, 0.66], ...arc(0.36, 0.66, 0.32, 0, PI).slice(1)]],
  },
  A: {
    width: 0.92,
    strokes: [
      [[0, 1], [0.46, 0], [0.92, 1]],
      [[0.184, 0.6], [0.736, 0.6]],
    ],
  },
  T: {
    width: 0.86,
    strokes: [
      [[0, 0], [0.86, 0]],
      [[0.43, 0], [0.43, 1]],
    ],
  },
  I: {
    width: 0,
    strokes: [[[0, 0], [0, 1]]],
  },
  N: {
    width: 0.82,
    strokes: [[[0, 1], [0, 0], [0.82, 1], [0.82, 0]]],
  },
  K: {
    width: 0.86,
    strokes: [
      [[0, 0], [0, 1]],
      [[0.84, 0], [0, 0.6]],
      [[0.3, 0.386], [0.86, 1]],
    ],
  },
  U: {
    width: 0.84,
    strokes: [[[0, 0], [0, 0.58], ...arc(0.42, 0.58, 0.42, PI, 0).slice(1), [0.84, 0]]],
  },
  R: {
    width: 0.84,
    strokes: [
      [[0, 1], [0, 0], [0.5, 0], ...arc(0.5, 0.27, 0.27, -PI / 2, PI / 2).slice(1), [0, 0.54]],
      [[0.44, 0.54], [0.84, 1]],
    ],
  },
  E: {
    width: 0.78,
    strokes: [
      [[0.78, 0], [0, 0], [0, 1], [0.78, 1]],
      [[0, 0.5], [0.66, 0.5]],
    ],
  },
};

const TRACKING = 0.2;
const SPACE = 0.55;
/** Extra air around the bare stem of an I so it doesn't crowd its neighbours. */
const STEM_AIR = 0.05;

/** Width of a line of text in cap-height units. */
export function beamWidth(text: string): number {
  let w = 0;
  let prev = false;
  for (const ch of text.toUpperCase()) {
    if (ch === " ") {
      w += SPACE;
      prev = false;
      continue;
    }
    const g = GLYPHS[ch];
    if (!g) continue;
    if (prev) w += TRACKING;
    w += g.width + (ch === "I" ? STEM_AIR * 2 : 0);
    prev = true;
  }
  return w;
}

export interface BeamLine {
  text: string;
  /** Left edge, in px. */
  x: number;
  /** Cap line, in px. */
  y: number;
  /** Cap height, in px. */
  cap: number;
}

/** Lays out text lines into strokes in px, in writing order. */
export function beamStrokes(lines: BeamLine[]): Stroke[] {
  const out: Stroke[] = [];
  for (const line of lines) {
    let x = 0;
    let prev = false;
    for (const ch of line.text.toUpperCase()) {
      if (ch === " ") {
        x += SPACE;
        prev = false;
        continue;
      }
      const g = GLYPHS[ch];
      if (!g) continue;
      if (prev) x += TRACKING;
      const ox = x + (ch === "I" ? STEM_AIR : 0);
      for (const s of g.strokes) {
        out.push(s.map(([gx, gy]) => [line.x + (ox + gx) * line.cap, line.y + gy * line.cap] as const));
      }
      x += g.width + (ch === "I" ? STEM_AIR * 2 : 0);
      prev = true;
    }
  }
  return out;
}
