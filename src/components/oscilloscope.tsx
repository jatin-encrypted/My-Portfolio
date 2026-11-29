"use client";

import { useEffect, useRef } from "react";
import { beamStrokes, beamWidth, type BeamLine, type Stroke } from "@/lib/beam-font";
import {
  canTrigger,
  risingCrossing,
  scopeStore,
  SHAPE_NORM,
  TRIGGER_X,
} from "@/lib/scope-store";
import { cn } from "@/lib/utils";
import { BOOT_DONE_EVENT } from "./boot-loader";

/*
 * The hero is an oscilloscope. A beam writes the name in vector strokes and
 * keeps refreshing it; the cursor acts like a magnet held to the tube; a
 * click degausses it; the bottom trace is a live signal held still by a
 * trigger the visitor can drag. Every line is drawn as an instanced quad
 * with a gaussian cross-section, so the glow is analytic: no feedback
 * buffers, no post-processing, one pass per frame.
 */

const DEFLECT = /* glsl */ `
uniform vec2 u_mouse;
uniform float u_mag;
uniform float u_magR;
uniform vec4 u_degauss;
uniform vec4 u_power;

vec2 deflect(vec2 p) {
  vec2 d = p - u_mouse;
  float f = exp(-dot(d, d) / (u_magR * u_magR)) * u_mag;
  float a = f * 0.72;
  float c = cos(a);
  float s = sin(a);
  vec2 r = vec2(c * d.x - s * d.y, s * d.x + c * d.y);
  float dl = max(length(d), 0.001);
  p = u_mouse + r + (d / dl) * f * u_magR * 0.14;

  float amp = u_degauss.x * exp(-u_degauss.y * 3.0);
  if (amp > 0.002) {
    vec2 q = p - u_degauss.zw;
    float ang = amp * sin(u_degauss.y * 24.0) * 0.07 * clamp(length(q) / 600.0, 0.0, 1.5);
    float ca = cos(ang);
    float sa = sin(ang);
    q = vec2(ca * q.x - sa * q.y, sa * q.x + ca * q.y);
    q *= 1.0 + amp * 0.03 * sin(u_degauss.y * 19.0 + 1.3);
    p = u_degauss.zw + q
      + vec2(sin(u_degauss.y * 33.0 + p.y * 0.015), cos(u_degauss.y * 29.0 + p.x * 0.015)) * amp * 6.0;
  }
  return u_power.zw + (p - u_power.zw) * u_power.xy;
}
`;

const VARYINGS = /* glsl */ `
out vec2 v_local;
flat out float v_len;
flat out float v_i0;
flat out float v_i1;
`;

const NAME_VERT = /* glsl */ `#version 300 es
precision highp float;
layout(location = 0) in vec2 a_corner;
layout(location = 1) in vec4 a_seg;
layout(location = 2) in vec4 a_meta;

uniform vec2 u_res;
uniform float u_half;
uniform float u_head;
uniform float u_tail;
uniform float u_steady;
uniform float u_pulse;
uniform float u_pulseTail;
uniform float u_retrace;
uniform vec2 u_headPos;
uniform float u_headI;
${DEFLECT}
${VARYINGS}

float beamI(float s) {
  float written = step(s, u_head);
  float I = written * (u_steady + 0.95 * exp(-max(u_head - s, 0.0) / u_tail));
  float dp = u_pulse - s;
  I += written * step(0.0, dp) * step(0.0, u_pulse) * 0.9 * exp(-dp / u_pulseTail);
  return I;
}

void main() {
  float kind = a_meta.z;
  vec2 pos;
  if (kind < 1.5) {
    vec2 p0 = deflect(a_seg.xy);
    vec2 p1 = deflect(a_seg.zw);
    vec2 dv = p1 - p0;
    float len = max(length(dv), 0.001);
    vec2 dir = dv / len;
    vec2 nrm = vec2(-dir.y, dir.x);
    float along = a_corner.x * (len + 2.0 * u_half) - u_half;
    pos = p0 + dir * along + nrm * (a_corner.y * u_half);
    v_local = vec2(along, a_corner.y * u_half);
    v_len = len;
    float k = (kind < 0.5 ? 1.0 : u_retrace) * a_meta.w;
    v_i0 = beamI(a_meta.x) * k;
    v_i1 = beamI(a_meta.y) * k;
  } else {
    vec2 c = kind < 2.5 ? deflect(a_seg.xy) : deflect(u_headPos);
    vec2 off = vec2(a_corner.x * 2.0 - 1.0, a_corner.y) * u_half;
    pos = c + off;
    v_local = off;
    v_len = 0.0;
    float I = kind < 2.5 ? beamI(a_meta.x) * a_meta.w : u_headI;
    v_i0 = I;
    v_i1 = I;
  }
  vec2 clip = pos / u_res * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
}
`;

const WAVE_VERT = /* glsl */ `#version 300 es
precision highp float;
layout(location = 0) in vec2 a_corner;

uniform vec2 u_res;
uniform float u_half;
uniform vec4 u_wave;
uniform vec4 u_sig;
uniform float u_segs;
uniform vec3 u_ghostPhase;
uniform vec3 u_ghostI;
uniform float u_on;
${DEFLECT}
${VARYINGS}

float hash11(float p) {
  p = fract(p * 0.1031);
  p *= p + 33.33;
  p *= p + p;
  return fract(p);
}
float vnoise(float x) {
  float i = floor(x);
  float f = fract(x);
  float u = f * f * (3.0 - 2.0 * f);
  return mix(hash11(i), hash11(i + 1.0), u);
}
// Keep in sync with shape() in src/lib/scope-store.ts.
float shape(float u) {
  return sin(6.2831853 * u) + 0.34 * sin(18.8495559 * u + 0.6) + 0.12 * sin(43.9822972 * u + 1.3);
}
float sig(float xn, float phase, float g) {
  float n1 = vnoise(xn * 46.0 + u_sig.w * 7.0 + g * 13.0) * 2.0 - 1.0;
  float n2 = vnoise(xn * 150.0 - u_sig.w * 11.0 + g * 5.0) * 2.0 - 1.0;
  return shape(xn * u_sig.x + phase) + (n1 * 0.16 + n2 * 0.07) * u_sig.z;
}
vec2 wavePoint(float xn, float phase, float g) {
  return vec2(mix(u_wave.x, u_wave.y, xn), u_wave.z - u_wave.w * u_on * sig(xn, phase, g) / ${SHAPE_NORM.toFixed(2)});
}
float edge(float xn) {
  return smoothstep(0.0, 0.07, xn) * smoothstep(1.0, 0.93, xn);
}

void main() {
  int segs = int(u_segs);
  int g = gl_InstanceID / segs;
  int i = gl_InstanceID - g * segs;
  float gf = float(g);
  float gp = g == 0 ? u_ghostPhase.x : (g == 1 ? u_ghostPhase.y : u_ghostPhase.z);
  float gi = g == 0 ? u_ghostI.x : (g == 1 ? u_ghostI.y : u_ghostI.z);
  float x0 = float(i) / u_segs;
  float x1 = float(i + 1) / u_segs;
  float ph = u_sig.y - gp;
  vec2 p0 = deflect(wavePoint(x0, ph, gf));
  vec2 p1 = deflect(wavePoint(x1, ph, gf));
  vec2 dv = p1 - p0;
  float len = max(length(dv), 0.001);
  vec2 dir = dv / len;
  vec2 nrm = vec2(-dir.y, dir.x);
  float along = a_corner.x * (len + 2.0 * u_half) - u_half;
  vec2 pos = p0 + dir * along + nrm * (a_corner.y * u_half);
  v_local = vec2(along, a_corner.y * u_half);
  v_len = len;
  float I = gi * u_on;
  v_i0 = I * edge(x0);
  v_i1 = I * edge(x1);
  vec2 clip = pos / u_res * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
}
`;

const FRAG = /* glsl */ `#version 300 es
precision highp float;
in vec2 v_local;
flat in float v_len;
flat in float v_i0;
flat in float v_i1;

uniform float u_sigC;
uniform float u_sigH;
uniform vec3 u_core;
uniform vec3 u_glow;
uniform float u_gain;
uniform float u_dark;

out vec4 outColor;

void main() {
  float d;
  float t;
  if (v_len > 0.0) {
    // Capsule: distance to the segment, so joints are seamless under MAX blending.
    t = clamp(v_local.x / v_len, 0.0, 1.0);
    d = length(vec2(v_local.x - t * v_len, v_local.y));
  } else {
    d = length(v_local);
    t = 0.0;
  }
  float I = mix(v_i0, v_i1, t) * u_gain;
  if (I <= 0.0004) discard;
  float core = exp(-d * d / (2.0 * u_sigC * u_sigC));
  float halo = exp(-d * d / (2.0 * u_sigH * u_sigH));
  if (u_dark > 0.5) {
    vec3 col = u_glow * (halo * 0.38 + core * 0.85) + u_core * core * 0.8;
    float a = clamp(halo * 0.38 + core, 0.0, 1.0);
    outColor = vec4(col * I, a * I);
  } else {
    float a = clamp(core * 1.2 + halo * 0.045, 0.0, 1.0) * min(0.3 + I * 0.95, 1.3);
    vec3 col = mix(u_glow, u_core, clamp(core * 1.25, 0.0, 1.0));
    outColor = vec4(col * a, a);
  }
}
`;

/* ------------------------------------------------------------------ */

const MAX_SEG = 7; // px; subdivision keeps magnet bends smooth
const RETRACE_COST = 0.3; // blanked moves are fast
const WRITE_SECONDS = 2.7;
const PULSE_EVERY = 7;
const PULSE_SECONDS = 1.15;
const WAVE_SEGS = 420;

type NameGeometry = {
  data: Float32Array;
  count: number;
  length: number;
  /** Beam path for locating the head: x, y, s, visible (1 stroke, 0 retrace). */
  path: Float32Array;
};

function buildName(strokes: Stroke[]): NameGeometry {
  const data: number[] = [];
  const path: number[] = [];
  let s = 0;
  let prev: readonly [number, number] | null = null;
  const seg = (ax: number, ay: number, bx: number, by: number, s0: number, s1: number, kind: number, gain: number) =>
    data.push(ax, ay, bx, by, s0, s1, kind, gain);

  for (const stroke of strokes) {
    if (prev) {
      const [ax, ay] = prev;
      const [bx, by] = stroke[0];
      const len = Math.hypot(bx - ax, by - ay) * RETRACE_COST;
      const n = Math.max(1, Math.ceil(len / MAX_SEG));
      for (let i = 0; i < n; i++) {
        const t0 = i / n;
        const t1 = (i + 1) / n;
        seg(ax + (bx - ax) * t0, ay + (by - ay) * t0, ax + (bx - ax) * t1, ay + (by - ay) * t1, s + len * t0, s + len * t1, 1, 1);
      }
      path.push(ax, ay, s, 0);
      s += len;
    }
    seg(stroke[0][0], stroke[0][1], 0, 0, s, s, 2, 1.28);
    for (let j = 0; j < stroke.length - 1; j++) {
      const [ax, ay] = stroke[j];
      const [bx, by] = stroke[j + 1];
      const len = Math.hypot(bx - ax, by - ay);
      const n = Math.max(1, Math.ceil(len / MAX_SEG));
      path.push(ax, ay, s, 1);
      for (let i = 0; i < n; i++) {
        const t0 = i / n;
        const t1 = (i + 1) / n;
        seg(ax + (bx - ax) * t0, ay + (by - ay) * t0, ax + (bx - ax) * t1, ay + (by - ay) * t1, s + len * t0, s + len * t1, 0, 1);
      }
      s += len;
      if (j + 2 < stroke.length) {
        const [cx, cy] = stroke[j + 2];
        let turn = Math.abs(Math.atan2(cy - by, cx - bx) - Math.atan2(by - ay, bx - ax));
        if (turn > Math.PI) turn = Math.PI * 2 - turn;
        if (turn > 0.5) seg(bx, by, 0, 0, s, s, 2, 1.2);
      }
    }
    const end = stroke[stroke.length - 1];
    seg(end[0], end[1], 0, 0, s, s, 2, 1.28);
    path.push(end[0], end[1], s, 1);
    prev = end;
  }
  // The beam head rides on its own instance.
  seg(0, 0, 0, 0, 0, 0, 3, 1);
  return { data: new Float32Array(data), count: data.length / 8, length: s, path: new Float32Array(path) };
}

/** Point on the beam path at arc length `s`, and whether the beam is lit there. */
function headAt(path: Float32Array, s: number): [number, number, boolean] {
  const n = path.length / 4;
  if (n === 0) return [0, 0, false];
  let lo = 0;
  let hi = n - 1;
  if (s <= path[2]) return [path[0], path[1], path[3] > 0.5];
  if (s >= path[hi * 4 + 2]) return [path[hi * 4], path[hi * 4 + 1], false];
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (path[mid * 4 + 2] <= s) lo = mid;
    else hi = mid;
  }
  const a = lo * 4;
  const b = hi * 4;
  const span = path[b + 2] - path[a + 2] || 1;
  const t = (s - path[a + 2]) / span;
  return [path[a] + (path[b] - path[a]) * t, path[a + 1] + (path[b + 1] - path[a + 1]) * t, path[a + 3] > 0.5];
}

/** Lays the name into the h1's box: one line when it fits, two justified lines when the box is tall. */
function layoutName(box: { x: number; y: number; w: number; h: number }): { lines: BeamLine[]; cap: number } {
  const full = "Jatin Kukreja";
  const oneCap = Math.min(box.w / beamWidth(full), box.h * 0.9);
  if (oneCap >= box.h * 0.42) {
    return { lines: [{ text: full, x: box.x, y: box.y + (box.h - oneCap) / 2, cap: oneCap }], cap: oneCap };
  }
  let c1 = box.w / beamWidth("Jatin");
  let c2 = box.w / beamWidth("Kukreja");
  let gap = c2 * 0.34;
  const total = c1 + gap + c2;
  if (total > box.h) {
    const k = box.h / total;
    c1 *= k;
    c2 *= k;
    gap *= k;
  }
  const y0 = box.y + (box.h - (c1 + gap + c2)) / 2;
  return {
    lines: [
      { text: "Jatin", x: box.x, y: y0, cap: c1 },
      { text: "Kukreja", x: box.x, y: y0 + c1 + gap, cap: c2 },
    ],
    cap: c2,
  };
}

function compile(gl: WebGL2RenderingContext, type: number, src: string) {
  const sh = gl.createShader(type);
  if (!sh) return null;
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  // Status is checked after linking, so the compile can run in parallel.
  return sh;
}

function link(gl: WebGL2RenderingContext, vs: string, fs: string) {
  const v = compile(gl, gl.VERTEX_SHADER, vs);
  const f = compile(gl, gl.FRAGMENT_SHADER, fs);
  if (!v || !f) return null;
  const p = gl.createProgram();
  if (!p) return null;
  gl.attachShader(p, v);
  gl.attachShader(p, f);
  gl.linkProgram(p);
  gl.deleteShader(v);
  gl.deleteShader(f);
  return p;
}

/** Checks a program once linked; call only after compilation finished. */
function linked(gl: WebGL2RenderingContext, p: WebGLProgram) {
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    if (process.env.NODE_ENV !== "production") console.warn("Oscilloscope link:", gl.getProgramInfoLog(p));
    gl.deleteProgram(p);
    return false;
  }
  return true;
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export function Oscilloscope({ className }: { className?: string }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    const root = wrap?.closest<HTMLElement>("[data-scope-root]");
    const nameEl = root?.querySelector<HTMLElement>("[data-scope-name]");
    const waveEl = root?.querySelector<HTMLElement>("[data-scope-wave]");
    const contentEl = root?.querySelector<HTMLElement>("[data-scope-content]");
    const html = document.documentElement;
    const fail = () => {
      delete html.dataset.scope;
    };
    if (!wrap || !canvas || !root || !nameEl || !waveEl) return fail();

    const gl = canvas.getContext("webgl2", {
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: true,
      powerPreference: "high-performance",
    });
    if (!gl) return fail();

    type Loc = WebGLUniformLocation | null;
    type Prog = { p: WebGLProgram; u: Record<string, Loc> };
    let nameProg: Prog | null = null;
    let waveProg: Prog | null = null;
    let quad: WebGLBuffer | null = null;
    let inst: WebGLBuffer | null = null;
    let nameVao: WebGLVertexArrayObject | null = null;
    let waveVao: WebGLVertexArrayObject | null = null;

    const NAME_U = ["u_res", "u_half", "u_head", "u_tail", "u_steady", "u_pulse", "u_pulseTail", "u_retrace", "u_headPos", "u_headI", "u_mouse", "u_mag", "u_magR", "u_degauss", "u_power", "u_sigC", "u_sigH", "u_core", "u_glow", "u_gain", "u_dark"];
    const WAVE_U = ["u_res", "u_half", "u_wave", "u_sig", "u_segs", "u_ghostPhase", "u_ghostI", "u_on", "u_mouse", "u_mag", "u_magR", "u_degauss", "u_power", "u_sigC", "u_sigH", "u_core", "u_glow", "u_gain", "u_dark"];

    const uniforms = (p: WebGLProgram, names: string[]): Prog => {
      const u: Record<string, Loc> = {};
      for (const n of names) u[n] = gl.getUniformLocation(p, n);
      return { p, u };
    };

    let geo: NameGeometry = { data: new Float32Array(0), count: 0, length: 1, path: new Float32Array(0) };

    /** Validates linked programs and creates buffers. */
    const finish = (pn: WebGLProgram, pw: WebGLProgram) => {
      if (!linked(gl, pn) || !linked(gl, pw)) return false;
      nameProg = uniforms(pn, NAME_U);
      waveProg = uniforms(pw, WAVE_U);

      quad = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, quad);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, -1, 1, -1, 0, 1, 1, 1]), gl.STATIC_DRAW);

      nameVao = gl.createVertexArray();
      gl.bindVertexArray(nameVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, quad);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      inst = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, inst);
      gl.bufferData(gl.ARRAY_BUFFER, geo.data, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 0);
      gl.vertexAttribDivisor(1, 1);
      gl.enableVertexAttribArray(2);
      gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 32, 16);
      gl.vertexAttribDivisor(2, 1);

      waveVao = gl.createVertexArray();
      gl.bindVertexArray(waveVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, quad);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.bindVertexArray(null);

      // MAX keeps overlapping capsules from stacking into beads at every joint.
      gl.enable(gl.BLEND);
      gl.blendEquation(gl.MAX);
      gl.disable(gl.DEPTH_TEST);
      return true;
    };

    /** Blocking setup, used after a context restore. */
    const init = () => {
      const pn = link(gl, NAME_VERT, FRAG);
      const pw = link(gl, WAVE_VERT, FRAG);
      return Boolean(pn && pw && finish(pn, pw));
    };

    /*
     * First setup runs at idle time, after hydration, and never blocks on the
     * GPU: with KHR_parallel_shader_compile the link status is polled per frame
     * instead of read synchronously.
     */
    const parallel = gl.getExtension("KHR_parallel_shader_compile");
    let pollRaf = 0;
    const begin = (done: (ok: boolean) => void) => {
      const pn = link(gl, NAME_VERT, FRAG);
      const pw = link(gl, WAVE_VERT, FRAG);
      if (!pn || !pw) return done(false);
      const check = () => {
        pollRaf = 0;
        if (destroyed) return;
        if (
          parallel &&
          !(gl.getProgramParameter(pn, parallel.COMPLETION_STATUS_KHR) &&
            gl.getProgramParameter(pw, parallel.COMPLETION_STATUS_KHR))
        ) {
          pollRaf = requestAnimationFrame(check);
          return;
        }
        done(finish(pn, pw));
      };
      check();
    };

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

    // Layout, in root-local CSS px.
    let W = 1;
    let H = 1;
    let rootTop = 0;
    let wave = { x0: 0, x1: 1, yc: 0, amp: 1 };
    let cap = 100;

    const layout = () => {
      const r = root.getBoundingClientRect();
      W = Math.max(1, r.width);
      H = Math.max(1, r.height);
      rootTop = r.top + window.scrollY;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = Math.round(W * dpr);
      const ch = Math.round(H * dpr);
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);

      const n = nameEl.getBoundingClientRect();
      const laid = layoutName({ x: n.left - r.left, y: n.top - r.top, w: n.width, h: n.height });
      cap = laid.cap;
      geo = buildName(beamStrokes(laid.lines));
      if (inst) {
        gl.bindBuffer(gl.ARRAY_BUFFER, inst);
        gl.bufferData(gl.ARRAY_BUFFER, geo.data, gl.STATIC_DRAW);
      }

      const w = waveEl.getBoundingClientRect();
      wave = { x0: 0, x1: W, yc: w.top - r.top + w.height / 2, amp: w.height * 0.38 };
    };

    // Colours follow the theme.
    let dark = html.classList.contains("dark");
    const syncTheme = () => {
      dark = html.classList.contains("dark");
    };

    // ---- state ----
    let time = 0;
    let last = performance.now();
    let raf = 0;
    let onScreen = true;
    let destroyed = false;
    let lost = false;
    // While the first-visit loader is up, hold the beam; it writes as the screen opens.
    let booted = html.dataset.boot !== "on" || Boolean(window.__jkBooted);
    let writeStart = booted ? 0.35 : Infinity;
    // First refresh pulse lands a few seconds after the name is written.
    let lastPulse = writeStart + WRITE_SECONDS - PULSE_EVERY + 2.5;
    const mouse = { x: -9999, y: -9999, tx: -9999, ty: -9999 };
    let mag = 0;
    let magTarget = 0;
    let agitation = 0;
    let speed = 0;
    let kNorm = 0.5;
    let kTarget = 0.5;
    let phase = 0;
    let ghostMix = 0;
    let degaussAt = -100;
    let waveOn = 0;
    let contentKey = "";
    /** Fewer cycles on narrow screens so the trace stays readable. */
    const cycles = () => (3.4 + kNorm * 2.6) * Math.min(1.1, Math.max(0.42, W / 1280));

    const live = () => onScreen && !reduce.matches && document.visibilityState !== "hidden";

    const setCommon = (u: Record<string, Loc>, gain: number, power: [number, number, number, number]) => {
      gl.uniform2f(u.u_res, W, H);
      const sigH = Math.min(11, Math.max(4.5, cap * 0.065));
      gl.uniform1f(u.u_half, sigH * 3.2);
      gl.uniform1f(u.u_sigC, Math.min(1.9, Math.max(1.05, cap * 0.0115)) * (dark ? 1 : 1.18));
      gl.uniform1f(u.u_sigH, sigH);
      gl.uniform2f(u.u_mouse, mouse.x, mouse.y);
      gl.uniform1f(u.u_mag, mag);
      gl.uniform1f(u.u_magR, Math.max(110, Math.min(220, W * 0.12)));
      const dt = time - degaussAt;
      gl.uniform4f(u.u_degauss, dt < 2 ? 1 : 0, dt, W / 2, H / 2);
      gl.uniform4f(u.u_power, power[0], power[1], power[2], power[3]);
      if (dark) {
        gl.uniform3f(u.u_core, 0.94, 1.0, 0.84);
        gl.uniform3f(u.u_glow, 0.77, 0.94, 0.29);
      } else {
        gl.uniform3f(u.u_core, 0.047, 0.055, 0.067);
        gl.uniform3f(u.u_glow, 0.231, 0.392, 0.0);
      }
      gl.uniform1f(u.u_gain, gain);
      gl.uniform1f(u.u_dark, dark ? 1 : 0);
    };

    const lockedPhase = (k: number) => {
      const { level } = scopeStore.get();
      const u0 = risingCrossing(level);
      return u0 === null ? null : u0 - TRIGGER_X * k;
    };

    const draw = (still: boolean) => {
      if (!nameProg || !waveProg) return;
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      // Scroll: the whole screen powers down to a line, then a dot, like a CRT switching off.
      let power: [number, number, number, number] = [1, 1, W / 2, H / 2];
      let gain = 1;
      let fade = 1;
      if (!still) {
        const p = Math.min(1, Math.max(0, (window.scrollY - rootTop) / H));
        if (p > 0) {
          const sy = 1 - smooth(0.12, 0.42, p) * 0.995;
          const sx = 1 - smooth(0.42, 0.6, p) * 0.996;
          fade = 1 - smooth(0.55, 0.72, p);
          gain = (1 + smooth(0.24, 0.42, p) * 1.4) * fade;
          power = [sx, sy, W / 2, (H * (1 + p)) / 2];
        }
      }
      if (contentEl) {
        const key = `${power[0].toFixed(4)},${power[1].toFixed(4)},${power[3].toFixed(1)},${fade.toFixed(3)}`;
        if (key !== contentKey) {
          contentKey = key;
          const idle = power[0] === 1 && power[1] === 1;
          contentEl.style.transform = idle ? "" : `scale(${power[0]}, ${power[1]})`;
          contentEl.style.transformOrigin = idle ? "" : `50% ${power[3]}px`;
          contentEl.style.opacity = fade < 1 ? String(Math.min(1, fade * 1.6)) : "";
        }
      }
      if (gain <= 0.001) return;

      // --- name ---
      const N = nameProg.u;
      gl.useProgram(nameProg.p);
      setCommon(N, gain, power);
      const L = geo.length;
      let head = L + 1;
      let headI = 0;
      let headPos: [number, number] = [0, 0];
      if (!still) {
        const tw = time - writeStart;
        if (tw < WRITE_SECONDS) {
          head = Math.max(0, (tw / WRITE_SECONDS) * L);
          const [hx, hy, vis] = headAt(geo.path, head);
          headPos = [hx, hy];
          headI = vis && tw > 0 ? 1.6 : 0;
        }
      }
      const speedPx = L / WRITE_SECONDS;
      gl.uniform1f(N.u_head, head);
      gl.uniform1f(N.u_tail, speedPx * 0.42);
      gl.uniform1f(N.u_steady, 0.62);
      let pulse = -1;
      if (!still) {
        const tp = time - lastPulse;
        // Finite and started only: an infinite timestamp would turn into NaN on the GPU.
        if (tp >= 0 && tp < PULSE_SECONDS + 0.6) pulse = (tp / PULSE_SECONDS) * L;
      }
      gl.uniform1f(N.u_pulse, pulse);
      gl.uniform1f(N.u_pulseTail, L * 0.07);
      gl.uniform1f(N.u_retrace, dark ? 0.045 : 0.0);
      gl.uniform2f(N.u_headPos, headPos[0], headPos[1]);
      gl.uniform1f(N.u_headI, headI);
      gl.bindVertexArray(nameVao);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, geo.count);

      // --- signal ---
      const U = waveProg.u;
      gl.useProgram(waveProg.p);
      setCommon(U, gain * 0.82, power);
      gl.uniform4f(U.u_wave, wave.x0, wave.x1, wave.yc, wave.amp);
      const k = cycles();
      const ph = still ? (lockedPhase(k) ?? phase) : phase;
      gl.uniform4f(U.u_sig, k, ph, still ? 0 : 0.35 + agitation * 1.6, time);
      gl.uniform1f(U.u_segs, WAVE_SEGS);
      gl.uniform3f(U.u_ghostPhase, 0, 0.055, 0.11);
      gl.uniform3f(U.u_ghostI, 1 - ghostMix * 0.25, ghostMix * 0.55, ghostMix * 0.3);
      gl.uniform1f(U.u_on, still ? 1 : waveOn);
      gl.bindVertexArray(waveVao);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, WAVE_SEGS * (ghostMix > 0.01 ? 3 : 1));
      gl.bindVertexArray(null);
    };

    const tick = (now: number) => {
      raf = 0;
      if (destroyed || lost) return;
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      time += dt;

      const follow = 1 - Math.exp(-dt * 14);
      const px = mouse.x;
      const py = mouse.y;
      if (mouse.x < -9000) {
        mouse.x = mouse.tx;
        mouse.y = mouse.ty;
      } else {
        mouse.x += (mouse.tx - mouse.x) * follow;
        mouse.y += (mouse.ty - mouse.y) * follow;
      }
      speed += (Math.hypot(mouse.x - px, mouse.y - py) / Math.max(dt, 1e-3) - speed) * (1 - Math.exp(-dt * 5));
      agitation = Math.min(1, speed / 1600);
      mag += (magTarget - mag) * (1 - Math.exp(-dt * 5));
      kNorm += (kTarget - kNorm) * (1 - Math.exp(-dt * 3));
      if (booted) waveOn = Math.min(1, waveOn + dt / 0.7);

      // Trigger: locked inside the signal's swing, free-running outside it.
      const k = cycles();
      const { level } = scopeStore.get();
      const target = canTrigger(level) ? lockedPhase(k) : null;
      if (target === null) {
        phase += dt * 0.38;
        ghostMix += (1 - ghostMix) * (1 - Math.exp(-dt * 6));
      } else {
        let diff = target - phase;
        diff -= Math.round(diff);
        phase += diff * (1 - Math.exp(-dt * 9));
        ghostMix += (0 - ghostMix) * (1 - Math.exp(-dt * 8));
      }

      const doneWriting = time - writeStart > WRITE_SECONDS;
      if (doneWriting && time - lastPulse > PULSE_EVERY) lastPulse = time;

      draw(false);
      if (live()) raf = requestAnimationFrame(tick);
    };

    const wake = () => {
      if (raf || destroyed || lost || !nameProg) return;
      if (!live()) {
        draw(true);
        return;
      }
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };

    // ---- input ----
    const isControl = (t: EventTarget | null) =>
      t instanceof Element && Boolean(t.closest("a, button, input, textarea, [role='slider']"));

    const onMove = (e: PointerEvent) => {
      const r = root.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      const inside = x >= 0 && y >= 0 && x <= r.width && y <= r.height;
      if (e.pointerType === "touch" && e.buttons === 0) return;
      magTarget = inside ? 1 : 0;
      if (inside) {
        mouse.tx = x;
        mouse.ty = y;
        kTarget = Math.min(1, Math.max(0, x / r.width));
      }
    };
    const onLeave = () => {
      magTarget = 0;
    };
    let down: { x: number; y: number; t: number } | null = null;
    const onDown = (e: PointerEvent) => {
      if (isControl(e.target)) return;
      down = { x: e.clientX, y: e.clientY, t: performance.now() };
    };
    const onUp = (e: PointerEvent) => {
      if (!down) return;
      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
      const quick = performance.now() - down.t < 400;
      down = null;
      if (moved < 8 && quick && !reduce.matches && !isControl(e.target)) {
        degaussAt = time;
        lastPulse = time + 0.25;
      }
      if (e.pointerType === "touch") magTarget = 0;
    };

    const onLost = (e: Event) => {
      e.preventDefault();
      lost = true;
      cancelAnimationFrame(raf);
      raf = 0;
    };
    const onRestored = () => {
      if (destroyed || !init()) return fail();
      lost = false;
      layout();
      wake();
    };

    const ro = new ResizeObserver(() => {
      layout();
      if (!raf) draw(!live());
    });
    ro.observe(root);
    ro.observe(nameEl);
    const io = new IntersectionObserver(([entry]) => {
      onScreen = entry?.isIntersecting ?? true;
      wake();
    });
    io.observe(root);
    const mo = new MutationObserver(() => {
      syncTheme();
      if (!raf) draw(!live());
    });
    mo.observe(html, { attributes: true, attributeFilter: ["class"] });
    const unsub = scopeStore.subscribe(() => {
      if (!raf) draw(!live());
    });
    const onBoot = () => {
      if (booted) return;
      booted = true;
      writeStart = time + 0.2;
      lastPulse = writeStart + WRITE_SECONDS - PULSE_EVERY + 2.5;
    };
    window.addEventListener(BOOT_DONE_EVENT, onBoot);
    const onVisibility = () => wake();
    const onScroll = () => {
      if (!raf) wake();
    };

    document.addEventListener("visibilitychange", onVisibility);
    reduce.addEventListener("change", wake);
    window.addEventListener("pointermove", onMove, { passive: true });
    root.addEventListener("pointerleave", onLeave);
    root.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("scroll", onScroll, { passive: true });
    canvas.addEventListener("webglcontextlost", onLost);
    canvas.addEventListener("webglcontextrestored", onRestored);

    const go = (ok: boolean) => {
      if (destroyed) return;
      if (!ok) return fail();
      layout();
      syncTheme();
      if (reduce.matches) {
        writeStart = -WRITE_SECONDS;
        waveOn = 1;
      }
      html.dataset.scope = "live";
      canvas.dataset.ready = "true";
      wake();
    };
    let idleId = 0;
    let idleTimer = 0;
    if (typeof window.requestIdleCallback === "function") {
      idleId = window.requestIdleCallback(() => begin(go), { timeout: 300 });
    } else {
      idleTimer = window.setTimeout(() => begin(go), 40);
    }

    return () => {
      destroyed = true;
      if (idleId) window.cancelIdleCallback(idleId);
      window.clearTimeout(idleTimer);
      cancelAnimationFrame(pollRaf);
      if (contentEl) {
        contentEl.style.transform = "";
        contentEl.style.transformOrigin = "";
        contentEl.style.opacity = "";
      }
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      mo.disconnect();
      unsub();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener(BOOT_DONE_EVENT, onBoot);
      reduce.removeEventListener("change", wake);
      window.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerleave", onLeave);
      root.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("scroll", onScroll);
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
      if (nameProg) gl.deleteProgram(nameProg.p);
      if (waveProg) gl.deleteProgram(waveProg.p);
      gl.deleteBuffer(quad);
      gl.deleteBuffer(inst);
      gl.deleteVertexArray(nameVao);
      gl.deleteVertexArray(waveVao);
    };
  }, []);

  return (
    <div ref={wrapRef} aria-hidden className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}>
      <div className="scope-screen absolute inset-0">
        <div className="scope-graticule absolute inset-0" />
        <div className="scope-axis-x absolute inset-x-0 top-1/2 h-2 -translate-y-1/2" />
        <div className="scope-axis-y absolute inset-y-0 left-1/2 w-2 -translate-x-1/2" />
      </div>
      <canvas
        ref={canvasRef}
        className="absolute inset-0 size-full opacity-0 transition-opacity duration-500 data-[ready=true]:opacity-100"
      />
    </div>
  );
}
