"use client";

import { Fragment, useEffect, useRef } from "react";
import { useScroll } from "motion/react";

/**
 * Horizontal text reveal (the Skiper UI 72 pattern, rebuilt): words arrive
 * spread out to the right and faded, then close up into the paragraph as it
 * scrolls in, line by line. Scrubbed by scroll, so it reverses on the way
 * back. The text is ordinary paragraph text the whole time; without JS or
 * with reduced motion it simply sits in place.
 */

type Segment = { text: string; strong?: boolean };

export function HorizontalReveal({ segments, className }: { segments: Segment[]; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.92", "start 0.38"] });

  // Assign each word its line and its position within the line.
  useEffect(() => {
    const p = ref.current;
    if (!p) return;
    const measure = () => {
      const words = p.querySelectorAll<HTMLElement>("[data-w]");
      let line = -1;
      let top = -Infinity;
      let inLine = 0;
      words.forEach((w) => {
        const t = w.offsetTop;
        if (t > top + 4) {
          line += 1;
          top = t;
          inLine = 0;
        }
        w.style.setProperty("--l", String(line));
        w.style.setProperty("--w", String(inLine++));
      });
      p.style.setProperty("--lines", String(line + 1));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(p);
    void document.fonts?.ready.then(measure);
    return () => ro.disconnect();
  }, []);

  // Far from the viewport the text sits in place (readable, and fine for audits);
  // the spread state only applies once the paragraph is within half a screen.
  useEffect(() => {
    const p = ref.current;
    if (!p) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let near = false;
    const apply = () =>
      p.style.setProperty("--p", reduce.matches || !near ? "1" : scrollYProgress.get().toFixed(4));
    const io = new IntersectionObserver(
      ([entry]) => {
        near = entry?.isIntersecting ?? false;
        apply();
      },
      { rootMargin: "50% 0px 50% 0px" }
    );
    io.observe(p);
    const off = scrollYProgress.on("change", apply);
    return () => {
      io.disconnect();
      off();
    };
  }, [scrollYProgress]);

  return (
    <p ref={ref} className={className}>
      {toWords(segments).map((pieces, w) => (
        <Fragment key={w}>
          {w > 0 && " "}
          <span data-w className="h-reveal-word">
            {pieces.map((piece, k) =>
              piece.strong ? (
                <span key={k} className="text-foreground">
                  {piece.text}
                </span>
              ) : (
                <Fragment key={k}>{piece.text}</Fragment>
              )
            )}
          </span>
        </Fragment>
      ))}
    </p>
  );
}

/** Splits on whitespace across segments, so "agents," stays one unbreakable word. */
function toWords(segments: Segment[]): Segment[][] {
  const words: Segment[][] = [];
  let current: Segment[] = [];
  for (const seg of segments) {
    for (const part of seg.text.split(/(\s+)/)) {
      if (!part) continue;
      if (/^\s+$/.test(part)) {
        if (current.length) words.push(current);
        current = [];
      } else {
        current.push({ text: part, strong: seg.strong });
      }
    }
  }
  if (current.length) words.push(current);
  return words;
}
