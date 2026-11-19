"use client";

import { scrollToId } from "@/lib/scroll";

type Props = Omit<React.ComponentPropsWithoutRef<"a">, "href"> & { to: string };

/** In-page link that scrolls through Lenis and still works without JS. */
export function ScrollLink({ to, onClick, ...props }: Props) {
  return (
    <a
      href={`#${to}`}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented || e.metaKey || e.ctrlKey) return;
        e.preventDefault();
        scrollToId(to);
      }}
      {...props}
    />
  );
}
