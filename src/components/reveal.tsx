"use client";

import { m } from "motion/react";
import { usePrefersReducedMotion } from "@/lib/use-reduced-motion";

/** Content is visible by default; motion only adds a short rise on first view. */
export function Reveal({
  children,
  className,
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  // Hydration-safe: false on the server, so the first client render matches.
  const reduce = usePrefersReducedMotion();
  return (
    <m.div
      className={className}
      initial={{ opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={reduce ? { duration: 0 } : { duration: 0.8, delay, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </m.div>
  );
}
