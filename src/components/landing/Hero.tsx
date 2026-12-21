"use client";

import { animate, motion, useInView, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Trophy } from "@/components/Trophy";
import type { PublicSummary } from "@/lib/types";

const ease = [0.2, 0.8, 0.2, 1] as const;

function CountUp({ to }: { to: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const reduce = useReducedMotion();
  const [v, setV] = useState(reduce ? to : 0);
  useEffect(() => {
    if (!inView || reduce) return;
    const c = animate(0, to, { duration: 1.6, ease: "easeOut", onUpdate: (x) => setV(Math.round(x)) });
    return () => c.stop();
  }, [inView, to, reduce]);
  return <span ref={ref}>{v}</span>;
}

export function Hero({ summary, ctaHref }: { summary: PublicSummary; ctaHref: string }) {
  const stats = [
    { value: summary.totalEmployees, label: "Team Members" },
    { value: summary.totalNominees, label: "Eligible Nominees" },
    { value: 1, label: "Employee of the Year" },
  ];
  const closed = summary.status === "closed";

  return (
    <section className="relative overflow-hidden pt-28 pb-16 sm:pt-32 lg:pt-36 lg:pb-24">
      {/* laurel arcs */}
      <svg className="pointer-events-none absolute top-24 left-1/2 hidden h-[640px] w-[1100px] -translate-x-1/2 opacity-[0.10] lg:block" viewBox="0 0 1100 640" fill="none" aria-hidden>
        <circle cx="550" cy="320" r="300" stroke="url(#arc)" strokeWidth="1" />
        <circle cx="550" cy="320" r="380" stroke="url(#arc)" strokeWidth="1" strokeDasharray="2 10" />
        <defs>
          <linearGradient id="arc" x1="0" x2="1">
            <stop offset="0" stopColor="#E8C46A" stopOpacity="0" />
            <stop offset="0.5" stopColor="#F6DFA0" />
            <stop offset="1" stopColor="#E8C46A" stopOpacity="0" />
          </linearGradient>
        </defs>
      </svg>

      <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 sm:px-8 lg:grid-cols-[1.1fr_0.9fr] lg:gap-6">
        <div className="relative z-10 text-center lg:text-left">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease }}
            className="inline-flex items-center gap-2 rounded-full border border-gold/30 bg-gold/[0.08] px-4 py-1.5 text-xs font-medium tracking-[0.18em] text-gold-2 uppercase"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-gold-2 shadow-[0_0_10px_#F6DFA0]" />
            Symufolk Annual Awards
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.1, ease }}
            className="mt-6 text-[clamp(2.6rem,7vw,5.4rem)] leading-[0.98] font-semibold tracking-[-0.035em]"
          >
            Employee of
            <br />
            the Year <span className="text-gold animate-shimmer">2026</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.22, ease }}
            className="mt-6 text-xl font-medium text-brand sm:text-2xl"
          >
            Recognising dedication. Celebrating excellence.
          </motion.p>

          <motion.p
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.32, ease }}
            className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-white/65 sm:text-lg lg:mx-0"
          >
            Every contribution matters. Vote for the colleague whose dedication, teamwork and performance have made an
            outstanding impact this year.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.42, ease }}
            className="mt-9 flex flex-col items-center gap-3 sm:flex-row sm:justify-center lg:justify-start"
          >
            {closed && summary.winnerPublished ? (
              <Link href="/winner" className="btn-primary px-8 py-4 text-base">
                Meet the winner
                <Arrow />
              </Link>
            ) : (
              <Link href={ctaHref} className="btn-primary px-8 py-4 text-base" aria-disabled={closed}>
                {closed ? "Voting has closed" : "Cast Your Vote"}
                {!closed && <Arrow />}
              </Link>
            )}
            <Link href="#criteria" className="btn-ghost px-7 py-4 text-base">
              Voting criteria
            </Link>
          </motion.div>
        </div>

        <div className="relative flex justify-center lg:justify-end">
          <div className="absolute bottom-6 left-1/2 h-10 w-64 -translate-x-1/2 rounded-[100%] bg-black/50 blur-2xl" />
          <Trophy size={340} delay={0.3} className="max-sm:!h-[300px] max-sm:!w-[260px]" />
        </div>
      </div>

      <div className="relative z-10 mx-auto mt-14 max-w-5xl px-5 sm:px-8 lg:mt-20">
        <dl className="glass grid grid-cols-3 divide-x divide-white/10 overflow-hidden rounded-3xl">
          {stats.map((s, i) => (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.55 + i * 0.1, ease }}
              className="flex flex-col items-center px-2 py-6 text-center sm:py-8"
            >
              <dt className="order-2 mt-1 text-[11px] tracking-[0.12em] text-white/55 uppercase sm:text-sm sm:tracking-[0.16em]">{s.label}</dt>
              <dd className={`order-1 text-4xl font-semibold tabular-nums sm:text-6xl ${i === 2 ? "text-gold" : "text-white"}`}>
                <CountUp to={s.value} />
              </dd>
            </motion.div>
          ))}
        </dl>
      </div>
    </section>
  );
}

function Arrow() {
  return (
    <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M4 10h12M11 5l5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
