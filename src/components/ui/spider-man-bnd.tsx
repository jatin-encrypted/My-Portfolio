"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/*
 * AsciiArt: "Spider Man BND", made with the 21st ASCII editor and baked to its
 * rendered output (a looping video and a still). Fills its parent:
 *   <div className="relative h-96"><AsciiArt className="absolute inset-0" /></div>
 *
 * Adapted from the 21st.dev export for this site's performance rules:
 * - the files are self-hosted in /public/ascii, so nothing loads from a third party;
 * - the still loads lazily (a <video poster> would download on page load), AVIF first;
 * - the video downloads and plays only while on screen, and stays on the still
 *   under reduced motion.
 *
 * Remix the recipe (styles, animation, palette) in the editor:
 * https://21st.dev/community/ascii/editor?from=9056a003-2c0e-4079-bb27-01b5e330c2e2
 */
export function AsciiArt({ className }: { className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const io = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting && !reduce.matches) video.play().catch(() => {});
      else video.pause();
    });
    io.observe(video);
    return () => io.disconnect();
  }, []);

  return (
    <div className={cn("overflow-hidden bg-[#040607]", className)}>
      <picture>
        <source srcSet="/ascii/spider-man-bnd.avif" type="image/avif" />
        <img
          src="/ascii/spider-man-bnd.webp"
          alt=""
          width={694}
          height={746}
          loading="lazy"
          decoding="async"
          className="absolute inset-0 size-full object-cover"
        />
      </picture>
      <video
        ref={ref}
        src="/ascii/spider-man-bnd.mp4"
        muted
        loop
        playsInline
        preload="none"
        aria-label="Spider-Man mask, animated ASCII art"
        className="absolute inset-0 size-full object-cover"
      />
    </div>
  );
}
