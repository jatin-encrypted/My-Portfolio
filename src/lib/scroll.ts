import type Lenis from "lenis";

let instance: Lenis | null = null;

export function registerLenis(lenis: Lenis | null) {
  instance = lenis;
}

/** Scrolls to an element by id, through Lenis when it is running. */
export function scrollToId(id: string, { updateHash = true }: { updateHash?: boolean } = {}) {
  const el = document.getElementById(id);
  if (!el) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (instance && !reduce) {
    instance.scrollTo(el, { offset: id === "top" ? 0 : -72, duration: 1.1 });
  } else {
    el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  }
  // Keep the URL shareable without jumping.
  if (updateHash) history.replaceState(null, "", id === "top" ? location.pathname : `#${id}`);
}
