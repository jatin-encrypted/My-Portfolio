"use client";

import { useRef, useSyncExternalStore } from "react";
import { canTrigger, LEVEL_MAX, LEVEL_MIN, scopeStore, SHAPE_NORM } from "@/lib/scope-store";
import { cn } from "@/lib/utils";

/** Trace amplitude as a share of the band height; matches the renderer. */
const AMP = 0.38;
const clamp = (v: number) => Math.min(LEVEL_MAX, Math.max(LEVEL_MIN, v));
const volts = (v: number) => `${v >= 0 ? "+" : "−"}${Math.abs(v).toFixed(2)}`;

/**
 * The scope's trigger control: a level the visitor drags up and down the
 * signal band. Inside the signal's swing the trace locks; outside it rolls.
 */
export function ScopeTrigger() {
  const { level, touched } = useSyncExternalStore(scopeStore.subscribe, scopeStore.get, scopeStore.get);
  const bandRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const locked = canTrigger(level);
  const top = `${50 - (AMP * 100 * level) / SHAPE_NORM}%`;

  const setFromPointer = (clientY: number) => {
    const band = bandRef.current;
    if (!band) return;
    const r = band.getBoundingClientRect();
    const y = (clientY - r.top) / r.height;
    scopeStore.set({ level: clamp(((0.5 - y) * SHAPE_NORM) / AMP), touched: true });
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const step: Record<string, number> = { ArrowUp: 0.05, ArrowRight: 0.05, ArrowDown: -0.05, ArrowLeft: -0.05, PageUp: 0.25, PageDown: -0.25 };
    let next: number | null = null;
    if (e.key in step) next = level + step[e.key];
    else if (e.key === "Home") next = LEVEL_MAX;
    else if (e.key === "End") next = LEVEL_MIN;
    if (next === null) return;
    e.preventDefault();
    scopeStore.set({ level: clamp(next), touched: true });
  };

  return (
    <div ref={bandRef} className="absolute inset-0">
      {/* Channel 1 ground reference */}
      <span
        aria-hidden
        className="absolute left-0 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center sm:-translate-x-full"
      >
        <svg width="22" height="16" viewBox="0 0 22 16" className="text-muted-foreground">
          <path d="M1 1.5h13.5L20.5 8l-6 6.5H1z" fill="currentColor" opacity="0.18" stroke="currentColor" strokeWidth="1" />
          <text x="7" y="11.6" textAnchor="middle" className="fill-current font-mono text-[9px] font-semibold">1</text>
        </svg>
      </span>

      {/* Trigger level, across the whole screen */}
      <div
        aria-hidden
        className={cn(
          "scope-level pointer-events-none absolute h-0 border-t border-dashed transition-[border-color] duration-300",
          locked ? "border-accent-ink/55" : "border-foreground/25"
        )}
        style={{ top, left: "calc(50% - 50vw)", width: "100vw" }}
      />

      {/* Readout */}
      <p className="pointer-events-none absolute -top-1 right-0 flex -translate-y-full items-center gap-2 font-mono text-[11px] tabular text-muted-foreground">
        <span
          aria-hidden
          className={cn(
            "size-1.5 rounded-full transition-colors duration-300",
            locked ? "bg-accent-ink shadow-[0_0_8px_1px_color-mix(in_oklab,var(--accent-ink)_60%,transparent)]" : "bg-faint"
          )}
        />
        <span className={cn("transition-colors", locked ? "text-accent-ink" : "text-muted-foreground")}>
          {locked ? "TRIG’D" : "AUTO"}
        </span>
        <svg aria-hidden width="12" height="10" viewBox="0 0 12 10" className="text-faint">
          <path d="M0.5 9h4V1h7" fill="none" stroke="currentColor" strokeWidth="1.2" />
          <path d="M6.5 3.6 8.5 1.4l2 2.2" fill="none" stroke="currentColor" strokeWidth="1.2" />
        </svg>
        <span>{volts(level)} V</span>
      </p>

      {/* Handle */}
      <div
        role="slider"
        tabIndex={0}
        aria-label="Trigger level"
        aria-orientation="vertical"
        aria-valuemin={LEVEL_MIN}
        aria-valuemax={LEVEL_MAX}
        aria-valuenow={Number(level.toFixed(2))}
        aria-valuetext={`${volts(level)} volts, ${locked ? "trace locked" : "trace free running"}`}
        onKeyDown={onKeyDown}
        onPointerDown={(e) => {
          e.preventDefault();
          dragging.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          setFromPointer(e.clientY);
        }}
        onPointerMove={(e) => {
          if (dragging.current) setFromPointer(e.clientY);
        }}
        onPointerUp={(e) => {
          dragging.current = false;
          e.currentTarget.releasePointerCapture(e.pointerId);
        }}
        onPointerCancel={() => {
          dragging.current = false;
        }}
        style={{ top }}
        className="group pointer-events-auto absolute right-0 grid size-11 translate-x-[30%] -translate-y-1/2 cursor-grab touch-none place-items-center rounded-md outline-none active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-accent-ink"
      >
        <svg width="30" height="20" viewBox="0 0 30 20" aria-hidden className="text-accent-ink transition-transform duration-200 ease-[var(--ease-out-quint)] group-hover:scale-110 group-active:scale-95">
          <path d="M1 10 8.5 1.5H28.5v17H8.5z" fill="currentColor" />
          <path d="M14 6.5h8M18 6.5v8" stroke="var(--background)" strokeWidth="1.8" strokeLinecap="square" />
        </svg>
      </div>

      {/* First-visit hint */}
      <p
        aria-hidden
        className={cn(
          "pointer-events-none absolute bottom-0 right-0 flex translate-y-full items-center gap-1.5 pt-2 font-mono text-[11px] text-faint transition-opacity duration-500",
          touched ? "opacity-0" : "opacity-100"
        )}
      >
        <svg width="8" height="12" viewBox="0 0 8 12" className="scope-hint-arrow">
          <path d="M4 1v10M1.2 3.8 4 1l2.8 2.8M1.2 8.2 4 11l2.8-2.8" fill="none" stroke="currentColor" strokeWidth="1.1" />
        </svg>
        Drag the trigger
      </p>
    </div>
  );
}
