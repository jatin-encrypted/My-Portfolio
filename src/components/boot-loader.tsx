"use client";

import { useEffect, useRef, useState } from "react";
import { animate } from "motion/react";

/*
 * First-visit loader: the tube warms up. The beam line is a real progress
 * bar (DOM ready, fonts, the hero renderer, window load), then the screen
 * opens from that line like an eye. The opening uses the curved-edge
 * technique and in-out curve of the 21st.dev "Preloader" (info-mdshakeeb),
 * rebuilt around this site's rules:
 *
 * - The page renders and paints underneath, so the loader never delays LCP;
 *   it carries no large text that could become the LCP element.
 * - It only appears when the inline script in <head> asks for it: JS on,
 *   first visit this session, motion allowed, not a crawler.
 * - 900 ms minimum so it never flashes, 2.4 s hard cap, any input skips it.
 * - The inline script also hides it at 3.2 s if hydration is slow.
 */

export const BOOT_DONE_EVENT = "jk:boot-done";
const SESSION_KEY = "jk-boot";
const MIN_MS = 900;
const MAX_MS = 2400;
const EASE = [0.76, 0, 0.24, 1] as const;

// 100×100 viewBox stretched to the screen. Top and bottom lids part from the
// beam line; the centre leads, so the opening is an eye, not a slot.
const TOP = ["M0 0 L100 0 L100 50 Q50 50 0 50 Z", "M0 0 L100 0 L100 30 Q50 2 0 30 Z", "M0 0 L100 0 L100 0 Q50 -14 0 0 Z"];
const BOTTOM = ["M0 100 L100 100 L100 50 Q50 50 0 50 Z", "M0 100 L100 100 L100 70 Q50 98 0 70 Z", "M0 100 L100 100 L100 100 Q50 114 0 100 Z"];

const nums = (d: string) => d.match(/-?\d+(\.\d+)?/g)!.map(Number);
/** Interpolates between path keyframes that share one command structure. */
function pathAt(frames: string[], t: number) {
  const seg = Math.min(frames.length - 2, Math.floor(t * (frames.length - 1)));
  const local = t * (frames.length - 1) - seg;
  const a = nums(frames[seg]);
  const b = nums(frames[seg + 1]);
  let i = 0;
  return frames[seg].replace(/-?\d+(\.\d+)?/g, () => {
    const v = a[i] + (b[i] - a[i]) * local;
    i += 1;
    return v.toFixed(2);
  });
}

declare global {
  interface Window {
    __jkBooted?: boolean;
  }
}

function finishBoot() {
  window.__jkBooted = true;
  window.dispatchEvent(new Event(BOOT_DONE_EVENT));
}

export function BootLoader() {
  const [gone, setGone] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const beamRef = useRef<HTMLDivElement>(null);
  const pctRef = useRef<HTMLSpanElement>(null);
  const topRef = useRef<SVGPathElement>(null);
  const bottomRef = useRef<SVGPathElement>(null);

  useEffect(() => {
    const html = document.documentElement;
    if (html.dataset.boot !== "on") {
      // Skipped (repeat visit, reduced motion, crawler) or timed out before hydration.
      finishBoot();
      const t = window.setTimeout(() => setGone(true), 0);
      return () => window.clearTimeout(t);
    }

    let target = 0.45;
    let shown = 0;
    let raf = 0;
    let exiting = false;
    let skipped = false;
    const cleanup: (() => void)[] = [];

    // Real milestones.
    const bump = (v: number) => {
      target = Math.max(target, v);
    };
    void document.fonts?.ready.then(() => bump(0.7));
    const scopeReady = () => html.dataset.scope !== "pending";
    if (document.readyState === "complete") bump(1);
    else {
      const onLoad = () => bump(1);
      window.addEventListener("load", onLoad, { once: true });
      cleanup.push(() => window.removeEventListener("load", onLoad));
    }

    // Any input skips it.
    const skip = () => {
      skipped = true;
      bump(1);
    };
    const inputs = ["pointerdown", "keydown", "wheel", "touchmove"] as const;
    inputs.forEach((t) => window.addEventListener(t, skip, { passive: true }));
    cleanup.push(() => inputs.forEach((t) => window.removeEventListener(t, skip)));

    // Take over from the CSS warm-up animation.
    const beam = beamRef.current;
    if (beam) {
      beam.style.animation = "none";
      beam.style.transform = "scaleX(0.24)";
      shown = 0.24;
    }

    const exit = () => {
      exiting = true;
      const root = rootRef.current;
      root?.classList.add("is-opening");
      let released = false;
      const controls = animate(0, 1, {
        duration: skipped ? 0.6 : 0.95,
        ease: EASE,
        delay: skipped ? 0 : 0.12,
        onUpdate: (t) => {
          topRef.current?.setAttribute("d", pathAt(TOP, t));
          bottomRef.current?.setAttribute("d", pathAt(BOTTOM, t));
          if (!released && t > 0.2) {
            released = true;
            finishBoot();
          }
        },
        onComplete: () => {
          if (!released) finishBoot();
          try {
            sessionStorage.setItem(SESSION_KEY, "1");
          } catch {}
          delete html.dataset.boot;
          setGone(true);
        },
      });
      cleanup.push(() => controls.stop());
    };

    const tick = () => {
      const now = performance.now();
      if (scopeReady()) bump(0.9);
      if (now > MAX_MS) bump(1);
      shown += (target - shown) * 0.14;
      if (target >= 1 && shown > 0.985) shown = 1;
      if (beam) beam.style.transform = `scaleX(${Math.max(0.24, shown).toFixed(3)})`;
      if (pctRef.current) pctRef.current.textContent = String(Math.round(shown * 100)).padStart(3, "0");
      if (!exiting && shown >= 1 && (skipped || now >= MIN_MS)) {
        exit();
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      cleanup.forEach((f) => f());
    };
  }, []);

  if (gone) return null;

  return (
    <div ref={rootRef} className="boot" aria-hidden>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none">
        <path ref={topRef} d={TOP[0]} />
        <path ref={bottomRef} d={BOTTOM[0]} />
      </svg>
      <div ref={beamRef} className="boot-beam" />
      <div className="boot-readout">
        <span>Warming up the trace</span>
        <span className="tabular">
          <span ref={pctRef}>000</span>%
        </span>
      </div>
    </div>
  );
}
