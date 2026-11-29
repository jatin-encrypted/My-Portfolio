/** Kept tiny on purpose: importing this must not pull the palette UI into the first load. */
export const OPEN_PALETTE_EVENT = "jk:open-palette";

export function openCommandPalette() {
  window.dispatchEvent(new Event(OPEN_PALETTE_EVENT));
}
