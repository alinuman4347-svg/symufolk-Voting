"use client";

import { motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Confetti } from "@/components/Confetti";
import { Portrait } from "@/components/Portrait";
import { Trophy } from "@/components/Trophy";
import type { Winner } from "@/lib/types";

const ease = [0.2, 0.8, 0.2, 1] as const;

/** Staged reveal: trophy rises → spotlight → portrait unveils → name & badge → confetti. */
export function WinnerReveal({ winner }: { winner: Winner }) {
  const reduce = useReducedMotion();
  const [stage, setStage] = useState(reduce ? 3 : 0);

  useEffect(() => {
    if (reduce) return;
    const t = [setTimeout(() => setStage(1), 1600), setTimeout(() => setStage(2), 2600), setTimeout(() => setStage(3), 3400)];
    return () => t.forEach(clearTimeout);
  }, [reduce]);

  return (
    <main id="main" className="relative mx-auto flex min-h-[calc(100dvh-80px)] max-w-6xl flex-col items-center px-5 pt-4 pb-20 text-center">
      {stage >= 2 && <Confetti pieces={220} duration={6000} />}
      {stage >= 3 && <Confetti pieces={90} duration={7000} burst={false} />}

      {/* spotlight */}
      <motion.div
        aria-hidden
        className="pointer-events-none absolute top-0 left-1/2 h-[720px] w-[520px] -translate-x-1/2"
        style={{ background: "conic-gradient(from 180deg at 50% 0%, transparent 160deg, rgba(246,223,160,0.16) 180deg, transparent 200deg)" }}
        initial={{ opacity: 0 }}
        animate={{ opacity: stage >= 1 ? 1 : 0 }}
        transition={{ duration: 1.2 }}
      />

      <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease }} className="eyebrow !text-gold-2">
        And the award goes to
      </motion.p>

      <div className="relative mt-6 flex w-full flex-col items-center">
        {/* Trophy that rises, then moves aside once the portrait appears */}
        <motion.div
          initial={{ opacity: 0, y: 60, scale: 0.9 }}
          animate={stage >= 1 ? { opacity: 1, y: 0, scale: 0.55, x: "min(34vw, 330px)" } : { opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 1.1, ease }}
          className={`${stage >= 1 ? "absolute top-24 z-0 hidden md:block" : "relative"}`}
        >
          <Trophy size={300} />
        </motion.div>

        {stage >= 1 && (
          <motion.div
            initial={{ opacity: 0, scale: 0.85, y: 30, filter: "blur(16px)" }}
            animate={{ opacity: 1, scale: 1, y: 0, filter: "blur(0px)" }}
            transition={{ duration: 1.1, ease }}
            className="relative z-10"
          >
            <div className="relative w-[min(76vw,320px)]">
              <div className="absolute -inset-6 rounded-[40px] bg-gold/20 blur-3xl" aria-hidden />
              <div className="relative rounded-[34px] bg-gradient-to-br from-gold-2 via-gold-3 to-gold p-[3px] shadow-[0_50px_120px_-30px_rgba(232,196,106,0.55)]">
                <Portrait src={winner.photoUrl} name={winner.fullName} className="aspect-[4/5] w-full" rounded="rounded-[31px]" sizes="320px" priority />
              </div>
              {/* badge */}
              <motion.div
                initial={{ scale: 0, rotate: -30 }}
                animate={stage >= 2 ? { scale: 1, rotate: -8 } : {}}
                transition={{ type: "spring", damping: 12, stiffness: 180 }}
                className="absolute -right-6 -bottom-6 grid h-28 w-28 place-items-center rounded-full bg-[radial-gradient(circle_at_30%_25%,#fff3cf,#e8c46a_45%,#a3762c)] text-ink shadow-[0_20px_40px_-10px_rgba(0,0,0,0.6)] ring-4 ring-ink sm:h-32 sm:w-32"
                role="img"
                aria-label="Employee of the Year 2026 badge"
              >
                <div className="text-center leading-none">
                  <div className="text-[9px] font-bold tracking-[0.2em] uppercase sm:text-[10px]">Employee</div>
                  <div className="my-1 text-[9px] font-bold tracking-[0.2em] uppercase sm:text-[10px]">of the year</div>
                  <div className="text-2xl font-bold sm:text-3xl">2026</div>
                </div>
              </motion.div>
            </div>
          </motion.div>
        )}
      </div>

      {stage >= 2 && (
        <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, ease }} className="relative z-10 mt-14">
          <h1 className="text-[clamp(2.4rem,7vw,4.8rem)] leading-none font-semibold tracking-[-0.03em]">{winner.fullName}</h1>
          <p className="mt-4 text-lg text-brand sm:text-xl">{winner.designation}</p>
          <p className="text-white/50">{winner.department}</p>
        </motion.div>
      )}

      {stage >= 3 && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, ease }} className="relative z-10 mt-10 max-w-2xl">
          <div className="mx-auto mb-6 h-px w-24 bg-gradient-to-r from-transparent via-gold to-transparent" />
          <p className="text-xl leading-relaxed text-white/80 sm:text-2xl">
            Congratulations, {winner.fullName.split(" ")[0]}! Your dedication, teamwork and the difference you make every day have earned
            the admiration of the entire Symufolk family.
          </p>
          <p className="mt-5 text-white/50">Symufolk Employee of the Year 2026 — chosen by your colleagues.</p>
          <Link href="/" className="btn-ghost mt-10">Back to home</Link>
        </motion.div>
      )}
    </main>
  );
}
