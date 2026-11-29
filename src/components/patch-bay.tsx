"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowUpRight } from "@phosphor-icons/react";
import { projects, stackUsage, techStackCategories, type Project } from "@/lib/data";
import { StackMark, STACK_LABELS } from "./stack-mark";
import { openProject } from "./work";
import { useMediaQuery } from "@/lib/use-media-query";
import { usePrefersReducedMotion } from "@/lib/use-reduced-motion";
import { cn } from "@/lib/utils";

/*
 * The stack as a modular-synth patch bay. Tools sit in category modules,
 * projects in the middle; a cable runs from a tool to every listed project
 * that used it (see `stackUsage`). Cables are verlet ropes: they sag, swing
 * when brushed, and can be grabbed. Hovering a tool, project or cable lights
 * its signal path.
 */

type Side = "left" | "right";
type Focus = { kind: "tool" | "project" | "cable"; id: string } | null;

const LEFT = ["Languages", "Frameworks / Libraries", "Databases"];
const RIGHT = ["AI / ML", "Security / Auth", "Web3 / Dev Tools"];

const byName = new Map(techStackCategories.map((c) => [c.category, c]));
const rack = (names: string[]) => names.map((n) => byName.get(n)).filter((c) => c !== undefined);
const LEFT_RACK = rack(LEFT);
const RIGHT_RACK = rack(RIGHT);
const sideOf = (tool: string): Side => (LEFT_RACK.some((c) => c.skills.includes(tool)) ? "left" : "right");

type Patch = { tool: string; project: string; side: Side; key: string };
const PATCHES: Patch[] = [...LEFT_RACK, ...RIGHT_RACK].flatMap((c) =>
  c.skills.flatMap((tool) =>
    (stackUsage[tool] ?? []).map((project) => ({ tool, project, side: sideOf(tool), key: `${tool}>${project}` }))
  )
);
const TOTAL_TOOLS = techStackCategories.reduce((n, c) => n + c.skills.length, 0);
const PATCHED_TOOLS = new Set(PATCHES.map((p) => p.tool)).size;

function inputs(project: string, side: Side) {
  return PATCHES.filter((p) => p.project === project && p.side === side).map((p) => p.tool);
}

type Lit = { tools: Set<string>; projects: Set<string>; cables: Set<string> };
const NONE: Lit = { tools: new Set(), projects: new Set(), cables: new Set() };

const litCache = new Map<string, Lit>();

function litFor(focus: Focus): Lit {
  if (!focus) return NONE;
  const cacheKey = `${focus.kind}:${focus.id}`;
  const cached = litCache.get(cacheKey);
  if (cached) return cached;
  const hits = PATCHES.filter((p) =>
    focus.kind === "tool" ? p.tool === focus.id : focus.kind === "project" ? p.project === focus.id : p.key === focus.id
  );
  const lit: Lit = {
    tools: new Set(hits.map((h) => h.tool)),
    projects: new Set(hits.map((h) => h.project)),
    cables: new Set(hits.map((h) => h.key)),
  };
  if (focus.kind === "tool") lit.tools.add(focus.id);
  if (focus.kind === "project") lit.projects.add(focus.id);
  litCache.set(cacheKey, lit);
  return lit;
}

/* ------------------------------------------------------------------ */
/* Cable engine                                                         */
/* ------------------------------------------------------------------ */

const N = 18; // points per rope
const STEP = 1 / 60;
const GRAVITY = 1500; // px/s²
const DAMP = 0.982;
const ITERATIONS = 14;
const PATCH_SECONDS = 0.7;

type Rope = {
  patch: Patch;
  x: Float32Array;
  y: Float32Array;
  px: Float32Array;
  py: Float32Array;
  ax: number;
  ay: number;
  bx: number;
  by: number;
  seg: number;
  slack: number;
  /** Patch-in start time; the plug travels from the tool to the project. */
  start: number;
};

function hash01(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return ((h >>> 0) % 1000) / 1000;
}

const easeOut = (t: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);

type Engine = { redraw: () => void; destroy: () => void };

function startEngine(
  panel: HTMLElement,
  canvas: HTMLCanvasElement,
  opts: {
    reduce: boolean;
    getLit: () => Lit;
    onCable: (key: string | null) => void;
    onView: (visible: boolean) => void;
  }
): Engine {
  const ctx = canvas.getContext("2d");
  if (!ctx) return { redraw() {}, destroy() {} };

  let W = 1;
  let H = 1;
  let time = 0;
  let raf = 0;
  let last = 0;
  let acc = 0;
  let visible = false;
  let patched = opts.reduce; // reduced motion starts fully patched
  let destroyed = false;
  const ropes: Rope[] = PATCHES.map((patch) => ({
    patch,
    x: new Float32Array(N),
    y: new Float32Array(N),
    px: new Float32Array(N),
    py: new Float32Array(N),
    ax: 0,
    ay: 0,
    bx: 0,
    by: 0,
    seg: 1,
    slack: 1.1 + hash01(patch.key) * 0.16,
    start: Infinity,
  }));

  let colors = { fg: "#eceef0", accent: "#c4f04a", surface: "#111316", bg: "#0a0b0d" };
  const readColors = () => {
    const css = getComputedStyle(panel);
    const v = (n: string, f: string) => css.getPropertyValue(n).trim() || f;
    colors = {
      fg: v("--foreground", colors.fg),
      accent: v("--accent-ink", colors.accent),
      surface: v("--surface", colors.surface),
      bg: v("--background", colors.bg),
    };
  };

  /** Lays a rope out as a settled sag between its pins. */
  const settle = (r: Rope, bx: number, by: number) => {
    const dist = Math.hypot(bx - r.ax, by - r.ay);
    const sag = 14 + dist * 0.22 * (r.slack - 1) * 4;
    for (let i = 0; i < N; i++) {
      const t = i / (N - 1);
      const x = r.ax + (bx - r.ax) * t;
      const y = r.ay + (by - r.ay) * t + sag * 4 * t * (1 - t);
      r.x[i] = r.px[i] = x;
      r.y[i] = r.py[i] = y;
    }
  };

  const layout = () => {
    const pr = panel.getBoundingClientRect();
    W = Math.max(1, pr.width);
    H = Math.max(1, pr.height);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const center = (sel: string) => {
      const el = panel.querySelector<HTMLElement>(`[data-socket="${CSS.escape(sel)}"]`);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: r.left - pr.left + r.width / 2, y: r.top - pr.top + r.height / 2 };
    };
    for (const r of ropes) {
      const a = center(`tool:${r.patch.tool}`);
      const b = center(`in:${r.patch.project}:${r.patch.tool}`);
      if (!a || !b) continue;
      r.ax = a.x;
      r.ay = a.y;
      r.bx = b.x;
      r.by = b.y;
      r.seg = (Math.hypot(b.x - a.x, b.y - a.y) * r.slack) / (N - 1);
      if (patched) settle(r, b.x, b.y);
      else {
        // Unpatched: the cable hangs loose from its tool socket.
        for (let i = 0; i < N; i++) {
          r.x[i] = r.px[i] = a.x;
          r.y[i] = r.py[i] = a.y + i * 2;
        }
      }
    }
  };

  const endOf = (r: Rope): [number, number] => {
    if (patched && r.start === Infinity) return [r.bx, r.by];
    const t = easeOut((time - r.start) / PATCH_SECONDS);
    return [r.ax + (r.bx - r.ax) * t, r.ay + (r.by - r.ay) * t];
  };

  let drag: { rope: Rope; i: number; x: number; y: number } | null = null;

  const step = () => {
    const g = GRAVITY * STEP * STEP;
    for (const r of ropes) {
      const [ex, ey] = endOf(r);
      for (let i = 1; i < N - 1; i++) {
        const vx = (r.x[i] - r.px[i]) * DAMP;
        const vy = (r.y[i] - r.py[i]) * DAMP;
        r.px[i] = r.x[i];
        r.py[i] = r.y[i];
        r.x[i] += vx;
        r.y[i] += vy + g;
      }
      for (let k = 0; k < ITERATIONS; k++) {
        r.x[0] = r.ax;
        r.y[0] = r.ay;
        r.x[N - 1] = ex;
        r.y[N - 1] = ey;
        if (drag && drag.rope === r) {
          r.x[drag.i] = drag.x;
          r.y[drag.i] = drag.y;
        }
        for (let i = 0; i < N - 1; i++) {
          const dx = r.x[i + 1] - r.x[i];
          const dy = r.y[i + 1] - r.y[i];
          const d = Math.hypot(dx, dy) || 1e-4;
          const diff = (d - r.seg) / d;
          const pinA = i === 0 || (drag?.rope === r && drag.i === i);
          const pinB = i + 1 === N - 1 || (drag?.rope === r && drag.i === i + 1);
          if (pinA && pinB) continue;
          const wa = pinA ? 0 : pinB ? 1 : 0.5;
          const wb = pinB ? 0 : pinA ? 1 : 0.5;
          r.x[i] += dx * diff * wa;
          r.y[i] += dy * diff * wa;
          r.x[i + 1] -= dx * diff * wb;
          r.y[i + 1] -= dy * diff * wb;
        }
      }
    }
  };

  const trace = (r: Rope) => {
    ctx.beginPath();
    ctx.moveTo(r.x[0], r.y[0]);
    for (let i = 1; i < N - 1; i++) {
      const mx = (r.x[i] + r.x[i + 1]) / 2;
      const my = (r.y[i] + r.y[i + 1]) / 2;
      ctx.quadraticCurveTo(r.x[i], r.y[i], mx, my);
    }
    ctx.lineTo(r.x[N - 1], r.y[N - 1]);
  };

  const plug = (x: number, y: number, tx: number, ty: number, lit: boolean, alpha: number) => {
    const a = Math.atan2(ty - y, tx - x);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    ctx.globalAlpha = Math.max(alpha, 0.55);
    ctx.fillStyle = colors.surface;
    ctx.strokeStyle = lit ? colors.accent : colors.fg;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(-3, -4.5, 13, 9, 2.5);
    ctx.fill();
    ctx.globalAlpha = lit ? 1 : alpha * 0.9;
    ctx.stroke();
    ctx.restore();
  };

  /** Point at arc length s along the rope polyline. */
  const along = (r: Rope, s: number): [number, number] => {
    for (let i = 0; i < N - 1; i++) {
      const d = Math.hypot(r.x[i + 1] - r.x[i], r.y[i + 1] - r.y[i]);
      if (s <= d) {
        const t = d ? s / d : 0;
        return [r.x[i] + (r.x[i + 1] - r.x[i]) * t, r.y[i] + (r.y[i + 1] - r.y[i]) * t];
      }
      s -= d;
    }
    return [r.x[N - 1], r.y[N - 1]];
  };
  const lengthOf = (r: Rope) => {
    let L = 0;
    for (let i = 0; i < N - 1; i++) L += Math.hypot(r.x[i + 1] - r.x[i], r.y[i + 1] - r.y[i]);
    return L;
  };

  const draw = () => {
    ctx.clearRect(0, 0, W, H);
    const lit = opts.getLit();
    const any = lit.cables.size > 0;
    const order = [...ropes].sort((a, b) => Number(lit.cables.has(a.patch.key)) - Number(lit.cables.has(b.patch.key)));
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const r of order) {
      const on = lit.cables.has(r.patch.key);
      const alpha = on ? 1 : any ? 0.16 : 0.42;
      // Body: a dark sleeve under the cable keeps crossings readable.
      trace(r);
      ctx.globalAlpha = on ? 0.9 : alpha;
      ctx.strokeStyle = colors.bg;
      ctx.lineWidth = 5.5;
      ctx.stroke();
      if (on) {
        ctx.globalAlpha = 0.22;
        ctx.strokeStyle = colors.accent;
        ctx.lineWidth = 9;
        ctx.stroke();
      }
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = on ? colors.accent : colors.fg;
      ctx.lineWidth = on ? 2.6 : 2.2;
      ctx.stroke();

      plug(r.x[0], r.y[0], r.x[1], r.y[1], on, alpha);
      plug(r.x[N - 1], r.y[N - 1], r.x[N - 2], r.y[N - 2], on, alpha);

      if (on && !opts.reduce) {
        const L = lengthOf(r);
        for (let k = 0; k < 3; k++) {
          const s = (time * 240 + (k * L) / 3) % L;
          const [sx, sy] = along(r, s);
          ctx.globalAlpha = 0.25;
          ctx.fillStyle = colors.accent;
          ctx.beginPath();
          ctx.arc(sx, sy, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
          ctx.beginPath();
          ctx.arc(sx, sy, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.globalAlpha = 1;
  };

  const frame = (now: number) => {
    raf = 0;
    if (destroyed) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    acc += dt;
    while (acc >= STEP) {
      time += STEP;
      step();
      acc -= STEP;
    }
    draw();
    if (visible && document.visibilityState !== "hidden") raf = requestAnimationFrame(frame);
  };

  const wake = () => {
    if (raf || destroyed || opts.reduce) return;
    if (!visible || document.visibilityState === "hidden") return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  };

  const patchIn = () => {
    if (patched) return;
    patched = true;
    ropes.forEach((r, i) => {
      r.start = time + 0.15 + i * 0.05;
    });
  };

  // ---- pointer: hover a cable, brush through cables, grab one ----
  let lastPointer: { x: number; y: number } | null = null;
  let hovered: string | null = null;
  const nearest = (x: number, y: number, max: number) => {
    let best: { rope: Rope; i: number; d: number } | null = null;
    for (const r of ropes) {
      for (let i = 1; i < N - 1; i++) {
        const d = Math.hypot(r.x[i] - x, r.y[i] - y);
        if (d < max && (!best || d < best.d)) best = { rope: r, i, d };
      }
    }
    return best;
  };
  const local = (e: PointerEvent) => {
    const pr = panel.getBoundingClientRect();
    return { x: e.clientX - pr.left, y: e.clientY - pr.top };
  };
  const onMove = (e: PointerEvent) => {
    const p = local(e);
    if (drag) {
      drag.x = p.x;
      drag.y = p.y;
      return;
    }
    if (!opts.reduce && lastPointer && e.pointerType !== "touch") {
      const vx = p.x - lastPointer.x;
      const vy = p.y - lastPointer.y;
      if (Math.abs(vx) + Math.abs(vy) > 1) {
        for (const r of ropes) {
          for (let i = 1; i < N - 1; i++) {
            const d = Math.hypot(r.x[i] - p.x, r.y[i] - p.y);
            if (d < 34) {
              const f = (1 - d / 34) * 0.32;
              r.x[i] += vx * f;
              r.y[i] += vy * f;
            }
          }
        }
      }
    }
    lastPointer = p;
    const overDom = e.target instanceof Element && e.target.closest("[data-tool], [data-project]");
    const hit = overDom ? null : nearest(p.x, p.y, 12);
    panel.style.cursor = hit && !opts.reduce ? "grab" : "";
    const key = hit?.rope.patch.key ?? null;
    if (key !== hovered) {
      hovered = key;
      opts.onCable(key);
    }
  };
  const onLeave = () => {
    lastPointer = null;
    if (hovered) {
      hovered = null;
      opts.onCable(null);
    }
  };
  const onDown = (e: PointerEvent) => {
    if (opts.reduce || (e.target instanceof Element && e.target.closest("button, a"))) return;
    const p = local(e);
    const hit = nearest(p.x, p.y, 14);
    if (!hit) return;
    e.preventDefault();
    drag = { rope: hit.rope, i: hit.i, x: p.x, y: p.y };
    panel.setPointerCapture(e.pointerId);
    panel.style.cursor = "grabbing";
  };
  const onUp = (e: PointerEvent) => {
    if (!drag) return;
    drag = null;
    if (panel.hasPointerCapture(e.pointerId)) panel.releasePointerCapture(e.pointerId);
    panel.style.cursor = "";
  };

  const ro = new ResizeObserver(() => {
    layout();
    draw();
  });
  ro.observe(panel);
  const io = new IntersectionObserver(
    ([entry]) => {
      visible = entry?.isIntersecting ?? false;
      opts.onView(visible);
      if (visible) {
        patchIn();
        wake();
      }
    },
    { threshold: 0.2 }
  );
  io.observe(panel);
  const mo = new MutationObserver(() => {
    readColors();
    draw();
  });
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  const onVisibility = () => wake();
  document.addEventListener("visibilitychange", onVisibility);
  panel.addEventListener("pointermove", onMove);
  panel.addEventListener("pointerleave", onLeave);
  panel.addEventListener("pointerdown", onDown);
  panel.addEventListener("pointerup", onUp);
  panel.addEventListener("pointercancel", onUp);
  void document.fonts?.ready.then(() => {
    if (!destroyed) {
      layout();
      draw();
    }
  });

  readColors();
  layout();
  draw();

  return {
    redraw: () => {
      if (!raf) draw();
    },
    destroy: () => {
      destroyed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      mo.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      panel.removeEventListener("pointermove", onMove);
      panel.removeEventListener("pointerleave", onLeave);
      panel.removeEventListener("pointerdown", onDown);
      panel.removeEventListener("pointerup", onUp);
      panel.removeEventListener("pointercancel", onUp);
      panel.style.cursor = "";
    },
  };
}

/* ------------------------------------------------------------------ */
/* Panel                                                                */
/* ------------------------------------------------------------------ */

function Screw() {
  return (
    <svg aria-hidden width="9" height="9" viewBox="0 0 9 9" className="shrink-0 text-faint">
      <circle cx="4.5" cy="4.5" r="3.6" fill="none" stroke="currentColor" strokeWidth="1" />
      <path d="M2.6 6.4 6.4 2.6" stroke="currentColor" strokeWidth="1" />
    </svg>
  );
}

function Socket({ id, lit, empty, small }: { id: string; lit: boolean; empty?: boolean; small?: boolean }) {
  return (
    <span
      data-socket={id}
      aria-hidden
      className={cn(
        "relative block shrink-0 rounded-full border-[1.5px] bg-background transition-colors duration-300",
        small ? "size-3" : "size-3.5",
        lit ? "border-accent-ink" : empty ? "border-dashed border-line-strong" : "border-foreground/35"
      )}
    >
      {!empty && <span className={cn("absolute inset-[2.5px] rounded-full", lit ? "bg-accent-ink/40" : "bg-foreground/15")} />}
    </span>
  );
}

function usedIn(tool: string) {
  const ids = stackUsage[tool] ?? [];
  return ids.map((id) => projects.find((p) => p.id === id)?.title).filter(Boolean) as string[];
}

function Rack({
  modules,
  side,
  lit,
  any,
  onFocus,
}: {
  modules: { category: string; skills: string[] }[];
  side: Side;
  lit: Lit;
  any: boolean;
  onFocus: (f: Focus) => void;
}) {
  return (
    <div className="space-y-4">
      {modules.map((m) => (
        <section
          key={m.category}
          aria-label={STACK_LABELS[m.category] ?? m.category}
          className="rounded-[5px] border border-line bg-background/70"
        >
          <header className="flex items-center gap-2.5 border-b border-line px-3 py-2">
            <Screw />
            <h3 className="flex-1 text-[12px] font-medium text-foreground">{STACK_LABELS[m.category] ?? m.category}</h3>
            <Screw />
          </header>
          <ul className="py-1.5">
            {m.skills.map((tool) => {
              const uses = usedIn(tool);
              const on = lit.tools.has(tool);
              return (
                <li
                  key={tool}
                  data-tool={tool}
                  onPointerEnter={() => onFocus({ kind: "tool", id: tool })}
                  onPointerLeave={() => onFocus(null)}
                  className={cn(
                    "relative flex h-[30px] items-center gap-2.5 text-[13.5px] transition-[color,opacity] duration-300",
                    side === "left" ? "pl-3 pr-10" : "pl-10 pr-3",
                    on ? "text-foreground" : any ? "text-faint" : uses.length ? "text-muted-foreground" : "text-faint"
                  )}
                >
                  <span className={cn("transition-colors duration-300", on ? "text-accent-ink" : "")}>
                    <StackMark skill={tool} />
                  </span>
                  <span className="truncate">{tool}</span>
                  <span className="sr-only">{uses.length ? `, used in ${uses.join(" and ")}` : ", used outside these projects"}</span>
                  <span className={cn("absolute top-1/2 -translate-y-1/2", side === "left" ? "right-3" : "left-3")}>
                    <Socket id={`tool:${tool}`} lit={on} empty={!uses.length} />
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

function Led({ on, building }: { on: boolean; building: boolean }) {
  return (
    <span className="relative grid size-2 shrink-0 place-items-center" aria-hidden>
      {building && <span className="status-ping absolute inset-0 rounded-full bg-accent-ink" />}
      <span
        className={cn(
          "relative size-2 rounded-full transition-[background-color,box-shadow] duration-300",
          on || building ? "bg-accent-ink" : "bg-foreground/25",
          on && "shadow-[0_0_10px_2px_color-mix(in_oklab,var(--accent-ink)_55%,transparent)]"
        )}
      />
    </span>
  );
}

function ProjectModule({
  project,
  lit,
  pinned,
  onFocus,
  onPin,
}: {
  project: Project;
  lit: Lit;
  pinned: boolean;
  onFocus: (f: Focus) => void;
  onPin: () => void;
}) {
  const left = inputs(project.id, "left");
  const right = inputs(project.id, "right");
  const on = lit.projects.has(project.id);
  const rows = Math.max(left.length, right.length, 1);
  const tools = [...left, ...right];
  return (
    <div
      data-project={project.id}
      onPointerEnter={() => onFocus({ kind: "project", id: project.id })}
      onPointerLeave={() => onFocus(null)}
      className={cn(
        "relative flex flex-col justify-center rounded-[5px] border bg-background px-10 py-3 transition-[border-color,box-shadow] duration-300",
        on ? "border-accent-ink/70 shadow-[0_10px_30px_-18px_color-mix(in_oklab,var(--accent-ink)_70%,transparent)]" : "border-line-strong"
      )}
      style={{ minHeight: rows * 21 + 26 }}
    >
      <div className="absolute inset-y-0 left-3 flex flex-col justify-center gap-[9px]">
        {left.map((t) => (
          <Socket key={t} id={`in:${project.id}:${t}`} lit={lit.cables.has(`${t}>${project.id}`)} small />
        ))}
      </div>
      <div className="absolute inset-y-0 right-3 flex flex-col justify-center gap-[9px]">
        {right.map((t) => (
          <Socket key={t} id={`in:${project.id}:${t}`} lit={lit.cables.has(`${t}>${project.id}`)} small />
        ))}
      </div>
      <button
        type="button"
        aria-pressed={pinned}
        onClick={onPin}
        className="block w-full rounded-[3px] text-left outline-offset-4"
      >
        <span className="flex items-center gap-2.5">
          <Led on={on} building={project.status === "BUILDING"} />
          <span className="font-wide text-[16px] font-bold leading-tight tracking-[-0.02em] text-foreground">{project.title}</span>
        </span>
        <span className="sr-only">
          {pinned ? "Pinned. " : ""}Patched to {tools.join(", ")}.
        </span>
      </button>
      <button
        type="button"
        onClick={() => openProject(project.id)}
        className="group mt-1.5 inline-flex w-fit items-center gap-1 text-[12px] font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        Case file
        <ArrowUpRight size={11} className="transition-transform duration-300 ease-[var(--ease-out-expo)] group-hover:-translate-y-px group-hover:translate-x-px" />
      </button>
    </div>
  );
}

/** Phones and small tablets: no cables, the same signal path lit by project. */
function StackedBay({ selected, onSelect }: { selected: string | null; onSelect: (id: string | null) => void }) {
  const lit = litFor(selected ? { kind: "project", id: selected } : null);
  const any = lit.tools.size > 0;
  return (
    <div>
      <div role="group" aria-label="Light up the stack behind a project" className="flex flex-wrap gap-2">
        {projects.map((p) => {
          const on = selected === p.id;
          return (
            <button
              key={p.id}
              type="button"
              aria-pressed={on}
              onClick={() => onSelect(on ? null : p.id)}
              className={cn(
                "inline-flex h-9 items-center gap-2 rounded-md border px-3 text-[13px] font-medium transition-colors",
                on ? "border-accent-ink/70 text-foreground" : "border-line-strong text-muted-foreground"
              )}
            >
              <Led on={on} building={p.status === "BUILDING"} />
              {p.title}
            </button>
          );
        })}
      </div>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {[...LEFT_RACK, ...RIGHT_RACK].map((m) => (
          <section key={m.category} aria-label={STACK_LABELS[m.category] ?? m.category} className="rounded-[5px] border border-line bg-background/70">
            <header className="flex items-center gap-2.5 border-b border-line px-3 py-2">
              <Screw />
              <h3 className="flex-1 text-[12px] font-medium text-foreground">{STACK_LABELS[m.category] ?? m.category}</h3>
              <Screw />
            </header>
            <ul className="py-1.5">
              {m.skills.map((tool) => {
                const on = lit.tools.has(tool);
                const uses = usedIn(tool);
                return (
                  <li
                    key={tool}
                    className={cn(
                      "flex h-[32px] items-center gap-2.5 px-3 text-[14px] transition-colors duration-300",
                      on ? "text-foreground" : any ? "text-faint" : "text-muted-foreground"
                    )}
                  >
                    <span className={cn(on && "text-accent-ink")}>
                      <StackMark skill={tool} />
                    </span>
                    <span className="flex-1 truncate">{tool}</span>
                    <span className="sr-only">{uses.length ? `, used in ${uses.join(" and ")}` : ", used outside these projects"}</span>
                    <Socket id={`m:${tool}`} lit={on} empty={!uses.length} />
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}

export function PatchBay() {
  const wide = useMediaQuery("(min-width: 1024px)");
  const reduce = usePrefersReducedMotion();
  const [hover, setHover] = useState<Focus>(null);
  const [pinned, setPinned] = useState<string | null>(null);
  const [auto, setAuto] = useState<string | null>(null);
  const [inView, setInView] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const engine = useRef<Engine | null>(null);
  const [logos, setLogos] = useState(false);

  // Brand marks are 27 small requests: fetch them only as the stack approaches.
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        io.disconnect();
        setLogos(true);
      },
      { rootMargin: "800px 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const focus: Focus = hover ?? (pinned ? { kind: "project", id: pinned } : auto ? { kind: "project", id: auto } : null);
  const lit = litFor(focus);
  const litRef = useRef(lit);

  useEffect(() => {
    litRef.current = lit;
    engine.current?.redraw();
  }, [lit]);

  const onCable = useCallback((key: string | null) => {
    setHover((f) => (key ? { kind: "cable", id: key } : f?.kind === "cable" ? null : f));
  }, []);

  // The cable engine starts only as the panel approaches the viewport.
  useEffect(() => {
    const panel = panelRef.current;
    const canvas = canvasRef.current;
    if (!wide || !panel || !canvas) return;
    let e: Engine | null = null;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting || e) return;
        io.disconnect();
        e = startEngine(panel, canvas, {
          reduce,
          getLit: () => litRef.current,
          onCable,
          onView: setInView,
        });
        engine.current = e;
      },
      { rootMargin: "600px 0px" }
    );
    io.observe(panel);
    return () => {
      io.disconnect();
      e?.destroy();
      engine.current = null;
    };
  }, [wide, reduce, onCable]);

  // Idle: walk the signal through each project in turn.
  useEffect(() => {
    if (!wide || reduce || !inView || hover || pinned) return;
    let i = projects.findIndex((p) => p.id === auto);
    const next = () => {
      i = (i + 1) % projects.length;
      setAuto(projects[i].id);
    };
    const first = window.setTimeout(next, auto ? 2600 : 600);
    const id = window.setInterval(next, 3200);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
    };
  }, [wide, reduce, inView, hover, pinned, auto]);

  const any = lit.cables.size > 0;

  return (
    <div ref={rootRef} data-logos={logos ? "" : undefined}>
      {wide ? (
        <div
          ref={panelRef}
          onPointerLeave={() => setHover(null)}
          className="paper relative touch-pan-y select-none rounded-md border border-line-strong bg-surface/80 p-5 xl:p-6"
        >
          <canvas ref={canvasRef} aria-hidden className="pointer-events-none absolute inset-0 z-10 size-full" />
          <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)_minmax(0,1fr)] items-center gap-x-[clamp(84px,9vw,150px)]">
            <Rack modules={LEFT_RACK} side="left" lit={lit} any={any} onFocus={setHover} />
            <div className="flex flex-col gap-3.5">
              {projects.map((p) => (
                <ProjectModule
                  key={p.id}
                  project={p}
                  lit={lit}
                  pinned={pinned === p.id}
                  onFocus={setHover}
                  onPin={() => setPinned((x) => (x === p.id ? null : p.id))}
                />
              ))}
            </div>
            <Rack modules={RIGHT_RACK} side="right" lit={lit} any={any} onFocus={setHover} />
          </div>
        </div>
      ) : (
        <StackedBay selected={pinned} onSelect={setPinned} />
      )}
      <div className="mt-4 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 text-[13px] text-muted-foreground">
        <p className="tabular font-mono text-[12px]">
          {PATCHED_TOOLS} of {TOTAL_TOOLS} tools patched into {projects.length} projects · {PATCHES.length} cables
        </p>
        <p>
          {wide
            ? "Hover a project, a tool or a cable to trace the signal. Cables can be grabbed."
            : "Pick a project to light up the tools behind it."}
        </p>
      </div>
    </div>
  );
}
