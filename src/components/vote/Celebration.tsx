"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { Confetti } from "@/components/Confetti";

export function Celebration({ fresh, firstName }: { fresh: boolean; firstName: string }) {
  return (
    <main id="main" className="relative mx-auto flex min-h-[78dvh] max-w-2xl flex-col items-center justify-center px-5 py-16 text-center">
      {fresh && <Confetti pieces={160} />}
      <motion.div
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", damping: 14, stiffness: 160, delay: 0.1 }}
        className="relative grid h-28 w-28 place-items-center"
      >
        <motion.span
          className="absolute inset-0 rounded-full bg-brand/20"
          animate={{ scale: [1, 1.5], opacity: [0.6, 0] }}
          transition={{ duration: 2, repeat: Infinity, ease: "easeOut" }}
        />
        <span className="absolute inset-2 rounded-full bg-gradient-to-b from-brand to-brand-600 shadow-[0_20px_60px_-10px_rgba(20,231,155,0.7)]" />
        <svg viewBox="0 0 48 48" className="relative h-14 w-14 text-ink" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <motion.path d="M13 25l7 7 15-16" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.6, delay: 0.5 }} />
        </svg>
      </motion.div>

      <motion.h1
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, delay: 0.5 }}
        className="mt-10 text-[clamp(2.4rem,7vw,4.2rem)] leading-none font-semibold tracking-[-0.03em]"
      >
        Your Vote <span className="text-gold">Counts!</span>
      </motion.h1>
      <motion.p initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.65 }} className="mt-5 max-w-lg text-lg leading-relaxed text-white/65">
        Thank you{firstName ? `, ${firstName}` : ""}, for helping us recognise and celebrate the incredible talent at Symufolk.
      </motion.p>
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.8 }} className="glass mt-10 flex items-center gap-3 rounded-2xl px-5 py-3.5 text-left text-sm text-white/60">
        <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0 text-brand" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
          <path d="M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6l7-3z" />
        </svg>
        Your ballot has been recorded anonymously. Results stay sealed until the winner is announced.
      </motion.div>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1 }} className="mt-10">
        <Link href="/" className="btn-ghost">Back to home</Link>
      </motion.div>
    </main>
  );
}
