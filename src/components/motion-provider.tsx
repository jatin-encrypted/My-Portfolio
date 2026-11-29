"use client";

import { LazyMotion } from "motion/react";

const loadFeatures = () => import("@/lib/motion-features").then((m) => m.default);

/**
 * Motion components render from a small core; the animation and layout
 * features download after first paint instead of blocking it. `strict`
 * makes any stray full `motion.*` component throw in development.
 */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return (
    <LazyMotion features={loadFeatures} strict>
      {children}
    </LazyMotion>
  );
}
