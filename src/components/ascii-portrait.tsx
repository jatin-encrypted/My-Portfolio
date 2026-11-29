import { AsciiArt } from "@/components/ui/spider-man-bnd";

/** The About portrait: an ASCII loop behind CRT scanlines, framed like the rest of the instrument. */
export function AsciiPortrait() {
  return (
    <div className="paper relative aspect-[694/746] w-full overflow-hidden rounded-md border border-line-strong bg-[#040607]">
      <AsciiArt className="absolute inset-0" />
      {/* Scanlines + edge falloff, like a CRT phosphor display */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-40 mix-blend-multiply"
        style={{
          backgroundImage: "repeating-linear-gradient(to bottom, transparent 0 2px, rgb(0 0 0 / 0.55) 2px 3px)",
        }}
      />
      <div aria-hidden className="pointer-events-none absolute inset-0 shadow-[inset_0_0_80px_20px_rgb(0_0_0/0.65)]" />
    </div>
  );
}
