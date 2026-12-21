"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";

type Props = { target: string | null; label: string; tone?: "dark" | "light"; onElapsed?: () => void };

function split(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return { days: Math.floor(s / 86400), hours: Math.floor((s % 86400) / 3600), minutes: Math.floor((s % 3600) / 60), seconds: s % 60 };
}

export function Countdown({ target, label, tone = "dark" }: Props) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const t = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(t);
    };
  }, []);

  if (!target) return null;
  const remaining = now === null ? null : Date.parse(target) - now;
  const parts = split(remaining ?? 0);
  const units: [keyof typeof parts, string][] = [["days", "Days"], ["hours", "Hours"], ["minutes", "Minutes"], ["seconds", "Seconds"]];
  const dark = tone === "dark";

  return (
    <div className="flex flex-col items-center gap-4" role="timer" aria-live="off">
      <p className={`eyebrow ${dark ? "" : "!text-navy"}`}>{label}</p>
      <div className="flex gap-2.5 sm:gap-4">
        {units.map(([k, l]) => (
          <div
            key={k}
            className={`flex w-[72px] flex-col items-center rounded-2xl px-2 py-3 sm:w-[92px] sm:py-4 ${
              dark ? "glass" : "border border-slate-200 bg-white shadow-sm"
            }`}
          >
            <div className="relative h-9 overflow-hidden sm:h-11">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={remaining === null ? "x" : parts[k]}
                  initial={{ y: "-100%", opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: "100%", opacity: 0 }}
                  transition={{ duration: 0.35, ease: [0.2, 0.8, 0.2, 1] }}
                  className={`block text-3xl font-semibold tabular-nums sm:text-4xl ${dark ? "text-white" : "text-navy"}`}
                >
                  {remaining === null ? "––" : String(parts[k]).padStart(2, "0")}
                </motion.span>
              </AnimatePresence>
            </div>
            <span className={`mt-1 text-[11px] tracking-[0.14em] uppercase ${dark ? "text-white/50" : "text-slate-500"}`}>{l}</span>
          </div>
        ))}
      </div>
      <p className={`text-sm ${dark ? "text-white/55" : "text-slate-500"}`}>
        {new Date(target).toLocaleString("en-GB", { dateStyle: "full", timeStyle: "short" })}
      </p>
    </div>
  );
}
