"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/*
 * Signal field: a slowly drifting, domain-warped noise field drawn as
 * topographic contour lines. Lines bulge and light up around the pointer and a
 * faint sweep crosses the field every half minute.
 *
 * Engine pattern (off-screen pause, context-loss recovery, theme sync) adapted
 * from the 21st.dev "Shader Gradient" component by radiumcoders; the shader
 * itself is original to this site.
 */

const VERT = `#version 300 es
in vec2 a_pos;
void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }
`;

const FRAG = `#version 300 es
precision highp float;

uniform vec2 u_res;
uniform float u_time;
uniform vec2 u_mouse;
uniform float u_pull;
uniform vec3 u_line;
uniform vec3 u_glow;
uniform float u_lineAlpha;

out vec4 outColor;

// Dave Hoskins' hash: no sin(), stable on mobile GPUs.
float hash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = m * p;
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_res;
  float aspect = u_res.x / max(u_res.y, 1.0);
  float scale = 1.55;
  vec2 p = vec2(uv.x * aspect, uv.y) * scale;
  vec2 m = vec2(u_mouse.x * aspect, u_mouse.y) * scale;

  // Pointer lens: the terrain swells under the cursor.
  vec2 d = p - m;
  float near = exp(-dot(d, d) * 2.6) * u_pull;
  p -= d * near * 0.28;

  float t = u_time;
  vec2 q = vec2(
    fbm(p + vec2(0.0, 0.07 * t)),
    fbm(p + vec2(5.2, 1.3) - 0.05 * t)
  );
  float h = fbm(p + 1.9 * q + vec2(1.7, 9.2) + 0.035 * t);
  h += near * 0.22;

  // Contours: distance to the nearest integer level, antialiased in screen space.
  float v = h * 15.0;
  float dist = 0.5 - abs(fract(v) - 0.5);
  float fw = max(fwidth(v), 1e-4);
  float line = 1.0 - smoothstep(0.0, fw * 1.15, dist);

  // Every fifth contour is an index line, slightly heavier.
  float idx = step(mod(floor(v + 0.5), 5.0), 0.5);
  float lineIdx = 1.0 - smoothstep(0.0, fw * 1.9, dist);
  line = max(line, lineIdx * idx);

  // A soft sweep crosses the field roughly every 30 seconds.
  float sweepX = fract(t * 0.0275) * 1.6 - 0.3;
  float sweep = exp(-pow((uv.x - sweepX) * 7.0, 2.0));

  float glow = clamp(near * 1.4 + sweep * 0.55, 0.0, 1.0);
  float alpha = line * (u_lineAlpha * (1.0 + idx * 0.9) + glow * 0.75);
  vec3 col = mix(u_line, u_glow, glow);

  outColor = vec4(col * alpha, alpha);
}
`;

function compile(gl: WebGL2RenderingContext, type: number, src: string) {
  const s = gl.createShader(type);
  if (!s) return null;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    if (process.env.NODE_ENV !== "production") {
      console.warn("SignalField shader:", gl.getShaderInfoLog(s));
    }
    gl.deleteShader(s);
    return null;
  }
  return s;
}

function readRgb(name: string, fallback: [number, number, number]) {
  const raw = getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim();
  const parts = raw.split(/[\s,]+/).map(Number);
  if (parts.length < 3 || parts.some((n) => Number.isNaN(n))) return fallback;
  return [parts[0] / 255, parts[1] / 255, parts[2] / 255] as [
    number,
    number,
    number,
  ];
}

export function SignalField({ className }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl2", {
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: true,
      powerPreference: "high-performance",
    });
    if (!gl) return;

    let program: WebGLProgram | null = null;
    let vs: WebGLShader | null = null;
    let fs: WebGLShader | null = null;
    let buf: WebGLBuffer | null = null;
    let vao: WebGLVertexArrayObject | null = null;
    type Loc = WebGLUniformLocation | null;
    let uRes: Loc, uTime: Loc, uMouse: Loc, uPull: Loc, uLine: Loc, uGlow: Loc, uAlpha: Loc;

    const init = () => {
      vs = compile(gl, gl.VERTEX_SHADER, VERT);
      fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
      if (!vs || !fs) return false;
      program = gl.createProgram();
      if (!program) return false;
      gl.attachShader(program, vs);
      gl.attachShader(program, fs);
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
      gl.useProgram(program);

      vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
        gl.STATIC_DRAW
      );
      const loc = gl.getAttribLocation(program, "a_pos");
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

      const u = (n: string) => gl.getUniformLocation(program!, n);
      uRes = u("u_res");
      uTime = u("u_time");
      uMouse = u("u_mouse");
      uPull = u("u_pull");
      uLine = u("u_line");
      uGlow = u("u_glow");
      uAlpha = u("u_lineAlpha");
      colorsDirty = true;
      return true;
    };

    let colorsDirty = true;
    let isDark = document.documentElement.classList.contains("dark");
    const syncColors = () => {
      if (!colorsDirty) return;
      colorsDirty = false;
      isDark = document.documentElement.classList.contains("dark");
      gl.uniform3fv(uLine, readRgb("--field-line", [0.93, 0.93, 0.94]));
      gl.uniform3fv(uGlow, readRgb("--field-glow", [0.77, 0.94, 0.29]));
      gl.uniform1f(uAlpha, isDark ? 0.075 : 0.085);
    };

    if (!init()) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const mouse = { x: 0.72, y: 0.55 };
    const target = { x: 0.72, y: 0.55 };
    let pull = 0;
    let pullTarget = 0;
    let clock = 8; // start mid-drift so the first frame is already interesting
    let last = performance.now();
    let raf = 0;
    let onScreen = true;
    let destroyed = false;
    let lost = false;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const w = parent.clientWidth;
      const h = parent.clientHeight;
      if (!w || !h) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      const W = Math.floor(w * dpr);
      const H = Math.floor(h * dpr);
      if (canvas.width !== W || canvas.height !== H) {
        canvas.width = W;
        canvas.height = H;
        gl.viewport(0, 0, W, H);
      }
    };

    const draw = () => {
      syncColors();
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, clock);
      gl.uniform2f(uMouse, mouse.x, mouse.y);
      gl.uniform1f(uPull, pull);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    };

    const live = () =>
      onScreen && !reduce.matches && document.visibilityState !== "hidden";

    const tick = (now: number) => {
      raf = 0;
      if (lost || destroyed) return;
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      clock += dt;
      mouse.x += (target.x - mouse.x) * 0.06;
      mouse.y += (target.y - mouse.y) * 0.06;
      pull += (pullTarget - pull) * 0.05;
      draw();
      if (live()) raf = requestAnimationFrame(tick);
    };

    const wake = () => {
      if (raf || destroyed || lost) return;
      if (!live()) {
        // Still frame (reduced motion, hidden, or off-screen).
        draw();
        return;
      }
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };

    const onMove = (e: PointerEvent) => {
      if (reduce.matches || e.pointerType === "touch") return;
      const r = canvas.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const x = (e.clientX - r.left) / r.width;
      const y = 1 - (e.clientY - r.top) / r.height;
      const inside = x >= 0 && x <= 1 && y >= 0 && y <= 1;
      pullTarget = inside ? 1 : 0;
      if (inside) {
        target.x = x;
        target.y = y;
      }
    };

    const onLost = (e: Event) => {
      e.preventDefault();
      lost = true;
      cancelAnimationFrame(raf);
      raf = 0;
    };
    const onRestored = () => {
      if (destroyed || !init()) return;
      lost = false;
      resize();
      wake();
    };

    const ro = new ResizeObserver(() => {
      resize();
      if (!raf) draw();
    });
    if (canvas.parentElement) ro.observe(canvas.parentElement);
    const io = new IntersectionObserver(([entry]) => {
      onScreen = entry?.isIntersecting ?? true;
      wake();
    });
    io.observe(canvas);
    const mo = new MutationObserver(() => {
      colorsDirty = true;
      if (!raf) draw();
    });
    mo.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    const onVisibility = () => wake();
    document.addEventListener("visibilitychange", onVisibility);
    reduce.addEventListener("change", wake);
    window.addEventListener("pointermove", onMove, { passive: true });
    canvas.addEventListener("webglcontextlost", onLost);
    canvas.addEventListener("webglcontextrestored", onRestored);

    resize();
    canvas.dataset.ready = "true";
    wake();

    return () => {
      destroyed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      mo.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      reduce.removeEventListener("change", wake);
      window.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      gl.deleteBuffer(buf);
      gl.deleteVertexArray(vao);
    };
  }, []);

  return (
    <div
      aria-hidden
      className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 size-full opacity-0 transition-opacity duration-[1400ms] ease-out data-[ready=true]:opacity-100"
      />
    </div>
  );
}
