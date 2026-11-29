"use client";

import { useCallback, useEffect, useRef } from "react";
import { m, useMotionValue, useSpring } from "motion/react";
import { cn } from "@/lib/utils";

/*
 * Inputs with a caret that glides instead of jumping (the Skiper UI 106
 * "Smooth caret input", adapted): the native caret is hidden and a drawn
 * one follows it on a spring. Single-line inputs measure the text before the
 * caret; the textarea mirrors its own box to find the caret in two axes.
 */

const SPRING = { stiffness: 520, damping: 32, mass: 0.5 };
const COPY_PROPS = [
  "fontFamily",
  "fontSize",
  "fontWeight",
  "fontStyle",
  "fontVariationSettings",
  "fontFeatureSettings",
  "letterSpacing",
  "textTransform",
  "lineHeight",
  "tabSize",
] as const;

type Field = HTMLInputElement | HTMLTextAreaElement;

function useSmoothCaret<T extends Field>(multiline: boolean) {
  const fieldRef = useRef<T>(null);
  const mirrorRef = useRef<HTMLDivElement>(null);
  const caretRef = useRef<HTMLSpanElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const h = useMotionValue(16);
  const opacity = useMotionValue(0);
  const sx = useSpring(x, SPRING);
  const sy = useSpring(y, SPRING);

  const update = useCallback(
    (jump = false) => {
      const field = fieldRef.current;
      const mirror = mirrorRef.current;
      if (!field || !mirror) return;
      if (document.activeElement !== field) {
        opacity.set(0);
        return;
      }
      const cs = getComputedStyle(field);
      for (const p of COPY_PROPS) mirror.style[p] = cs[p];
      const fontSize = parseFloat(cs.fontSize) || 16;
      const lineHeight = parseFloat(cs.lineHeight) || fontSize * 1.4;
      const padL = parseFloat(cs.paddingLeft) || 0;
      const padR = parseFloat(cs.paddingRight) || 0;
      const padT = parseFloat(cs.paddingTop) || 0;
      const bL = parseFloat(cs.borderLeftWidth) || 0;
      const bT = parseFloat(cs.borderTopWidth) || 0;

      const start = field.selectionStart ?? 0;
      const end = field.selectionEnd ?? 0;
      const index = field.selectionDirection === "backward" ? start : end;
      const before =
        field instanceof HTMLInputElement && field.type === "password"
          ? "•".repeat(index)
          : field.value.slice(0, index);

      let cx: number;
      let cy: number;
      let ch: number;
      let visible: boolean;
      if (multiline) {
        mirror.style.width = `${field.clientWidth}px`;
        mirror.style.padding = cs.padding;
        mirror.textContent = before;
        const marker = document.createElement("span");
        marker.textContent = "​";
        mirror.appendChild(marker);
        ch = Math.min(lineHeight, fontSize * 1.35);
        cx = field.offsetLeft + bL + marker.offsetLeft - field.scrollLeft;
        cy = field.offsetTop + bT + marker.offsetTop + (lineHeight - ch) / 2 - field.scrollTop;
        const top = field.offsetTop + bT + padT * 0.5;
        const bottom = field.offsetTop + bT + field.clientHeight - ch;
        visible = cy >= top - 1 && cy <= bottom + 1;
      } else {
        mirror.style.width = "auto";
        mirror.style.padding = "0";
        mirror.textContent = before;
        const width = mirror.getBoundingClientRect().width;
        ch = fontSize * 1.25;
        const minX = field.offsetLeft + bL + padL - 1;
        const maxX = field.offsetLeft + field.offsetWidth - bL - padR;
        cx = Math.min(field.offsetLeft + bL + padL + width - field.scrollLeft, maxX);
        cy = field.offsetTop + (field.offsetHeight - ch) / 2;
        visible = cx >= minX && cx <= maxX + 1;
      }

      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      h.set(ch);
      if (jump || reduce) {
        sx.jump(cx);
        sy.jump(cy);
      } else {
        x.set(cx);
        y.set(cy);
      }
      opacity.set(visible && start === end ? 1 : 0);

      // Restart the blink so the caret stays solid while it moves.
      const caret = caretRef.current;
      if (caret) {
        caret.style.animation = "none";
        void caret.offsetWidth;
        caret.style.animation = "";
      }
    },
    [h, multiline, opacity, sx, sy, x, y]
  );

  useEffect(() => {
    const field = fieldRef.current;
    if (!field) return;
    const later = () => requestAnimationFrame(() => update());
    const onSelection = () => {
      if (document.activeElement === field) later();
    };
    const onFocus = () => requestAnimationFrame(() => update(true));
    const onBlur = () => opacity.set(0);
    document.addEventListener("selectionchange", onSelection);
    field.addEventListener("focus", onFocus);
    field.addEventListener("blur", onBlur);
    field.addEventListener("input", later);
    field.addEventListener("scroll", later);
    const ro = new ResizeObserver(() => update(true));
    ro.observe(field);
    if (document.activeElement === field) onFocus();
    return () => {
      document.removeEventListener("selectionchange", onSelection);
      field.removeEventListener("focus", onFocus);
      field.removeEventListener("blur", onBlur);
      field.removeEventListener("input", later);
      field.removeEventListener("scroll", later);
      ro.disconnect();
    };
  }, [opacity, update]);

  const overlay = (
    <>
      <div
        ref={mirrorRef}
        aria-hidden
        className={cn(
          "pointer-events-none invisible absolute left-0 top-0 box-border",
          multiline ? "whitespace-pre-wrap break-words" : "whitespace-pre"
        )}
      />
      {/* Outer: position and visibility. Inner: the blink. A CSS opacity animation
          overrides inline opacity, so they must live on different elements or every
          hidden caret keeps blinking in its field. */}
      <m.span
        aria-hidden
        className="pointer-events-none absolute left-0 top-0 w-[2px]"
        style={{ x: sx, y: sy, height: h, opacity }}
      >
        <span ref={caretRef} className="smooth-caret-blink block size-full rounded-full bg-accent-ink" />
      </m.span>
    </>
  );

  return { fieldRef, overlay };
}

type InputProps = React.ComponentPropsWithoutRef<"input"> & { wrapperClassName?: string };

export function SmoothInput({ className, wrapperClassName, ...props }: InputProps) {
  const { fieldRef, overlay } = useSmoothCaret<HTMLInputElement>(false);
  return (
    <div className={cn("relative", wrapperClassName)}>
      <input ref={fieldRef} {...props} className={cn("caret-transparent", className)} />
      {overlay}
    </div>
  );
}

type TextareaProps = React.ComponentPropsWithoutRef<"textarea"> & { wrapperClassName?: string };

export function SmoothTextarea({ className, wrapperClassName, ...props }: TextareaProps) {
  const { fieldRef, overlay } = useSmoothCaret<HTMLTextAreaElement>(true);
  return (
    <div className={cn("relative", wrapperClassName)}>
      <textarea ref={fieldRef} {...props} className={cn("caret-transparent", className)} />
      {overlay}
    </div>
  );
}
