"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useId } from "react";

/** Subtle 3D golden trophy, drawn in SVG with layered gold gradients and a slow float. */
export function Trophy({ className = "", size = 360, delay = 0 }: { className?: string; size?: number; delay?: number }) {
  const id = useId().replace(/:/g, "");
  const reduce = useReducedMotion();
  const g = (n: string) => `${n}-${id}`;

  return (
    <div className={`relative ${className}`} style={{ width: size, height: size * 1.15, perspective: 900 }} aria-hidden>
      {/* soft halo */}
      <motion.div
        className="absolute inset-[8%] rounded-full blur-3xl"
        style={{ background: "radial-gradient(circle, rgba(246,223,160,0.45) 0%, rgba(232,196,106,0.12) 45%, transparent 70%)" }}
        animate={reduce ? undefined : { opacity: [0.55, 0.9, 0.55], scale: [0.96, 1.04, 0.96] }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="relative h-full w-full"
        initial={{ opacity: 0, y: 40, rotateX: 12 }}
        animate={reduce ? { opacity: 1, y: 0, rotateX: 0 } : { opacity: 1, y: [0, -10, 0], rotateX: 0, rotateY: [-8, 8, -8] }}
        transition={
          reduce
            ? { duration: 0.6, delay }
            : {
                opacity: { duration: 1, delay },
                rotateX: { duration: 1.2, delay },
                y: { duration: 7, repeat: Infinity, ease: "easeInOut", delay },
                rotateY: { duration: 12, repeat: Infinity, ease: "easeInOut", delay },
              }
        }
        style={{ transformStyle: "preserve-3d" }}
      >
        <svg viewBox="0 0 300 345" className="h-full w-full drop-shadow-[0_40px_50px_rgba(0,0,0,0.55)]">
          <defs>
            <linearGradient id={g("gold")} x1="0" x2="1" y1="0" y2="0">
              <stop offset="0" stopColor="#7a5418" />
              <stop offset="0.18" stopColor="#c99a43" />
              <stop offset="0.38" stopColor="#fbe7ad" />
              <stop offset="0.5" stopColor="#f2cf7b" />
              <stop offset="0.7" stopColor="#b98632" />
              <stop offset="0.88" stopColor="#e9c46c" />
              <stop offset="1" stopColor="#6d4912" />
            </linearGradient>
            <linearGradient id={g("goldV")} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="#fff4cf" stopOpacity="0.9" />
              <stop offset="0.35" stopColor="#f0c96e" stopOpacity="0" />
              <stop offset="1" stopColor="#5a3b0c" stopOpacity="0.55" />
            </linearGradient>
            <linearGradient id={g("rim")} x1="0" x2="1">
              <stop offset="0" stopColor="#8a611f" />
              <stop offset="0.45" stopColor="#fff1c4" />
              <stop offset="1" stopColor="#8a611f" />
            </linearGradient>
            <linearGradient id={g("base")} x1="0" x2="1">
              <stop offset="0" stopColor="#0d0d33" />
              <stop offset="0.45" stopColor="#2a2a7e" />
              <stop offset="0.6" stopColor="#3a3a9a" />
              <stop offset="1" stopColor="#0d0d33" />
            </linearGradient>
            <radialGradient id={g("spec")} cx="0.35" cy="0.25" r="0.5">
              <stop offset="0" stopColor="#fff" stopOpacity="0.85" />
              <stop offset="1" stopColor="#fff" stopOpacity="0" />
            </radialGradient>
            <clipPath id={g("cupClip")}>
              <path d="M78 40 H222 C222 120 200 168 150 182 C100 168 78 120 78 40 Z" />
            </clipPath>
          </defs>

          {/* handles */}
          <path d="M82 58 C40 58 34 112 70 132 C82 139 96 142 104 146" fill="none" stroke={`url(#${g("gold")})`} strokeWidth="13" strokeLinecap="round" />
          <path d="M218 58 C260 58 266 112 230 132 C218 139 204 142 196 146" fill="none" stroke={`url(#${g("gold")})`} strokeWidth="13" strokeLinecap="round" />
          <path d="M82 58 C46 60 42 108 72 126" fill="none" stroke="#fff6d6" strokeOpacity="0.5" strokeWidth="3" strokeLinecap="round" />

          {/* cup */}
          <path d="M78 40 H222 C222 120 200 168 150 182 C100 168 78 120 78 40 Z" fill={`url(#${g("gold")})`} />
          <g clipPath={`url(#${g("cupClip")})`}>
            <rect x="70" y="36" width="160" height="150" fill={`url(#${g("goldV")})`} />
            <ellipse cx="118" cy="80" rx="24" ry="52" fill={`url(#${g("spec")})`} />
            {/* engraved star */}
            <path
              d="M150 82 l8.8 17.8 19.7 2.9 -14.2 13.9 3.4 19.6 -17.7 -9.3 -17.7 9.3 3.4 -19.6 -14.2 -13.9 19.7 -2.9z"
              fill="#a87a2c"
              opacity="0.55"
            />
            <path
              d="M150 80 l8.8 17.8 19.7 2.9 -14.2 13.9 3.4 19.6 -17.7 -9.3 -17.7 9.3 3.4 -19.6 -14.2 -13.9 19.7 -2.9z"
              fill="#fff0c2"
              opacity="0.65"
            />
          </g>
          {/* rim */}
          <ellipse cx="150" cy="40" rx="72" ry="10" fill={`url(#${g("rim")})`} />
          <ellipse cx="150" cy="41" rx="64" ry="6" fill="#5c3d0e" opacity="0.65" />

          {/* stem */}
          <path d="M138 180 H162 L158 222 H142 Z" fill={`url(#${g("gold")})`} />
          <ellipse cx="150" cy="196" rx="20" ry="6" fill={`url(#${g("rim")})`} />
          <path d="M120 236 C120 224 134 220 150 220 C166 220 180 224 180 236 Z" fill={`url(#${g("gold")})`} />
          <ellipse cx="150" cy="236" rx="34" ry="6" fill={`url(#${g("rim")})`} />

          {/* plinth */}
          <path d="M96 244 H204 L214 300 H86 Z" fill={`url(#${g("base")})`} />
          <path d="M96 244 H204 L206 254 H94 Z" fill="#fff" opacity="0.08" />
          <rect x="78" y="300" width="144" height="18" rx="4" fill={`url(#${g("base")})`} />
          <rect x="78" y="300" width="144" height="3" rx="1.5" fill="#fff" opacity="0.12" />
          {/* plaque */}
          <rect x="118" y="262" width="64" height="22" rx="4" fill={`url(#${g("gold")})`} />
          <text x="150" y="277.5" textAnchor="middle" fontSize="10" fontWeight="700" fill="#3d2a08" letterSpacing="1.5">
            2026
          </text>
        </svg>
      </motion.div>

      {/* sparkles */}
      {!reduce &&
        [
          { x: "12%", y: "18%", d: 0 },
          { x: "86%", y: "26%", d: 1.4 },
          { x: "78%", y: "8%", d: 2.6 },
          { x: "20%", y: "48%", d: 3.3 },
        ].map((s, i) => (
          <motion.span
            key={i}
            className="absolute block h-2 w-2"
            style={{ left: s.x, top: s.y }}
            animate={{ opacity: [0, 1, 0], scale: [0.4, 1, 0.4], rotate: [0, 90, 180] }}
            transition={{ duration: 2.8, repeat: Infinity, delay: s.d, ease: "easeInOut" }}
          >
            <svg viewBox="0 0 10 10" className="h-full w-full">
              <path d="M5 0 L6 4 L10 5 L6 6 L5 10 L4 6 L0 5 L4 4 Z" fill="#fff3cf" />
            </svg>
          </motion.span>
        ))}
    </div>
  );
}
