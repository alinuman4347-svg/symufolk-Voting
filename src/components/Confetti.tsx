"use client";

import { useEffect, useRef } from "react";

const COLOURS = ["#14E79B", "#2A2A7E", "#FFFFFF", "#E8C46A", "#F6DFA0", "#6f6fd8"];

/** Lightweight canvas confetti. Subtle by default; respects reduced motion. */
export function Confetti({ pieces = 140, duration = 4200, burst = true }: { pieces?: number; duration?: number; burst?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
    };
    resize();
    window.addEventListener("resize", resize);

    const W = () => canvas.width;
    const H = () => canvas.height;
    const parts = Array.from({ length: pieces }, (_, i) => {
      const fromLeft = i % 2 === 0;
      return burst
        ? {
            x: fromLeft ? W() * 0.1 : W() * 0.9,
            y: H() * 0.75,
            vx: (fromLeft ? 1 : -1) * (4 + Math.random() * 9) * dpr,
            vy: -(10 + Math.random() * 12) * dpr,
            w: (5 + Math.random() * 6) * dpr,
            h: (8 + Math.random() * 8) * dpr,
            r: Math.random() * Math.PI,
            vr: (Math.random() - 0.5) * 0.3,
            c: COLOURS[i % COLOURS.length],
            delay: Math.random() * 300,
          }
        : {
            x: Math.random() * W(),
            y: -Math.random() * H() * 0.5,
            vx: (Math.random() - 0.5) * 2 * dpr,
            vy: (2 + Math.random() * 3) * dpr,
            w: (5 + Math.random() * 6) * dpr,
            h: (8 + Math.random() * 8) * dpr,
            r: Math.random() * Math.PI,
            vr: (Math.random() - 0.5) * 0.2,
            c: COLOURS[i % COLOURS.length],
            delay: Math.random() * 1500,
          };
    });

    const start = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const elapsed = t - start;
      ctx.clearRect(0, 0, W(), H());
      const fade = Math.max(0, Math.min(1, (duration - elapsed) / 900));
      for (const p of parts) {
        if (elapsed < p.delay) continue;
        p.vy += 0.28 * dpr;
        p.vx *= 0.985;
        p.vy *= 0.985;
        p.x += p.vx + Math.sin((elapsed + p.delay) / 300) * 0.6;
        p.y += p.vy;
        p.r += p.vr;
        ctx.save();
        ctx.globalAlpha = fade;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.r);
        ctx.fillStyle = p.c;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r * 2)));
        ctx.restore();
      }
      if (elapsed < duration) raf = requestAnimationFrame(tick);
      else ctx.clearRect(0, 0, W(), H());
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, [pieces, duration, burst]);

  return <canvas ref={ref} className="pointer-events-none fixed inset-0 z-50 h-full w-full" aria-hidden />;
}
