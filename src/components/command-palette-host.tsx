"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { OPEN_PALETTE_EVENT } from "@/lib/palette";

const CommandPalette = dynamic(() => import("./command-palette").then((m) => m.CommandPalette), {
  ssr: false,
});

/**
 * Loads the ⌘K palette off the critical path: when the browser is idle, or
 * at the first ⌘K / Search press, whichever comes first. A press that
 * arrives before the code does opens the palette as soon as it mounts.
 */
export function CommandPaletteHost({ hasResume }: { hasResume: boolean }) {
  const [load, setLoad] = useState(false);
  const [openFirst, setOpenFirst] = useState(false);

  useEffect(() => {
    if (load) return;
    const want = () => {
      setOpenFirst(true);
      setLoad(true);
    };
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        want();
      }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_PALETTE_EVENT, want);
    let idle = 0;
    let timer = 0;
    if (typeof window.requestIdleCallback === "function") {
      idle = window.requestIdleCallback(() => setLoad(true), { timeout: 5000 });
    } else {
      timer = window.setTimeout(() => setLoad(true), 2500);
    }
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN_PALETTE_EVENT, want);
      if (idle) window.cancelIdleCallback(idle);
      window.clearTimeout(timer);
    };
  }, [load]);

  return load ? <CommandPalette hasResume={hasResume} initialOpen={openFirst} /> : null;
}
