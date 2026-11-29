/**
 * Shared state between the oscilloscope renderer and its trigger control.
 * The signal shape lives here so the GPU trace and the trigger maths agree.
 */

export const LEVEL_MIN = -1.7;
export const LEVEL_MAX = 1.7;
/** Where the trigger point sits across the screen, 0 to 1. */
export const TRIGGER_X = 0.2;
/** Trace amplitude divisor: shape() peaks near ±1.4, so the trace stays inside its band. */
export const SHAPE_NORM = 1.42;

/** Keep in sync with `shape()` in the wave vertex shader. */
function shape(u: number) {
  const t = Math.PI * 2;
  return Math.sin(t * u) + 0.34 * Math.sin(t * 3 * u + 0.6) + 0.12 * Math.sin(t * 7 * u + 1.3);
}

const SAMPLES = 2048;
const table = new Float32Array(SAMPLES + 1);
let lo = Infinity;
let hi = -Infinity;
for (let i = 0; i <= SAMPLES; i++) {
  const v = shape(i / SAMPLES);
  table[i] = v;
  lo = Math.min(lo, v);
  hi = Math.max(hi, v);
}

const SHAPE_MIN = lo;
const SHAPE_MAX = hi;

/** A level inside the signal's swing can trigger; outside it the trace free-runs. */
export function canTrigger(level: number) {
  return level > SHAPE_MIN + 0.02 && level < SHAPE_MAX - 0.02;
}

/** Phase (in cycles) of the first rising crossing of `level`, or null if none. */
export function risingCrossing(level: number): number | null {
  for (let i = 0; i < SAMPLES; i++) {
    const a = table[i];
    const b = table[i + 1];
    if (a < level && b >= level) {
      return (i + (level - a) / (b - a)) / SAMPLES;
    }
  }
  return null;
}

type State = { level: number; touched: boolean };
let state: State = { level: 0.42, touched: false };
const listeners = new Set<() => void>();

export const scopeStore = {
  get: () => state,
  set(patch: Partial<State>) {
    state = { ...state, ...patch };
    listeners.forEach((l) => l());
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};
