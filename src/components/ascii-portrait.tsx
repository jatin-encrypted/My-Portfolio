"use client";

import { useEffect, useRef } from "react";

/** The ASCII loop, played only while visible; a still under reduced motion. */
export function AsciiPortrait() {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !reduce.matches) {
        video.play().catch(() => {});
      } else {
        video.pause();
      }
    });
    io.observe(video);
    return () => io.disconnect();
  }, []);

  return (
    <div className="relative aspect-[480/472] w-full overflow-hidden rounded-md border border-line-strong bg-[#050506]">
      <video
        ref={ref}
        src="/ASCII.mp4"
        poster="/ascii-poster.jpg"
        muted
        loop
        playsInline
        preload="none"
        aria-label="Animated ASCII-art portrait"
        className="absolute inset-0 size-full object-cover"
      />
      {/* Scanlines + edge falloff, like a CRT phosphor display */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-40 mix-blend-multiply"
        style={{
          backgroundImage:
            "repeating-linear-gradient(to bottom, transparent 0 2px, rgb(0 0 0 / 0.55) 2px 3px)",
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 shadow-[inset_0_0_80px_20px_rgb(0_0_0/0.65)]"
      />
    </div>
  );
}
