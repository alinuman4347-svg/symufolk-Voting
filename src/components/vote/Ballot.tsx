"use client";

import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { castVoteAction } from "@/app/actions/vote";
import { CriterionIcon } from "@/components/CriterionIcon";
import { Modal } from "@/components/Modal";
import { Portrait } from "@/components/Portrait";
import { Spinner } from "@/components/VerifyForm";
import { CRITERIA } from "@/lib/criteria";
import type { Nominee } from "@/lib/types";

const fmtDate = (d: string) => new Date(d + "T00:00:00").toLocaleDateString("en-GB", { month: "short", year: "numeric" });

export function Ballot({ nominees, selfId }: { nominees: Nominee[]; selfId: string }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [dept, setDept] = useState("All");
  const [selected, setSelected] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showCriteria, setShowCriteria] = useState(true);
  const [pending, start] = useTransition();

  const departments = useMemo(() => ["All", ...Array.from(new Set(nominees.map((n) => n.department))).sort()], [nominees]);
  const visible = nominees.filter(
    (n) =>
      (dept === "All" || n.department === dept) &&
      (query.trim() === "" || `${n.fullName} ${n.designation} ${n.department}`.toLowerCase().includes(query.trim().toLowerCase())),
  );
  const chosen = nominees.find((n) => n.id === selected) ?? null;

  const submit = () =>
    start(async () => {
      setError(null);
      const res = await castVoteAction(chosen!.id);
      if (!res.ok) {
        setError(res.error);
        if (res.code === "ALREADY_VOTED") setTimeout(() => router.replace("/vote/success"), 1500);
        return;
      }
      router.replace("/vote/success?new=1");
    });

  return (
    <div className="pb-32">
      {/* Criteria reminder */}
      <section aria-labelledby="criteria-h" className="glass overflow-hidden rounded-3xl">
        <button
          type="button"
          onClick={() => setShowCriteria((s) => !s)}
          aria-expanded={showCriteria}
          aria-controls="criteria-panel"
          className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left sm:px-7"
        >
          <span>
            <span id="criteria-h" className="block font-semibold">Before you choose, consider</span>
            <span className="text-sm text-white/55">Five qualities that define an Employee of the Year</span>
          </span>
          <motion.svg animate={{ rotate: showCriteria ? 180 : 0 }} viewBox="0 0 20 20" className="h-5 w-5 shrink-0 text-white/60" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <path d="M5 8l5 5 5-5" strokeLinecap="round" strokeLinejoin="round" />
          </motion.svg>
        </button>
        <AnimatePresence initial={false}>
          {showCriteria && (
            <motion.div id="criteria-panel" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3 }}>
              <ul className="grid gap-2 px-5 pb-5 sm:grid-cols-2 sm:px-7 lg:grid-cols-5">
                {CRITERIA.map((c) => (
                  <li key={c.title} className="flex items-center gap-3 rounded-2xl bg-white/[0.04] px-3.5 py-3 text-sm">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-brand/10 text-brand">
                      <CriterionIcon name={c.icon} className="h-4 w-4" />
                    </span>
                    <span className="leading-snug text-white/80">{c.title}</span>
                  </li>
                ))}
              </ul>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* Filters */}
      <div className="mt-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:max-w-sm">
          <svg viewBox="0 0 20 20" className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-white/40" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <circle cx="9" cy="9" r="6" />
            <path d="M14 14l4 4" strokeLinecap="round" />
          </svg>
          <label htmlFor="search" className="sr-only">Search nominees</label>
          <input id="search" type="search" placeholder="Search by name or role" value={query} onChange={(e) => setQuery(e.target.value)} className="field !rounded-full !py-3 !pl-11" />
        </div>
        <LayoutGroup>
          <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 lg:mx-0 lg:flex-wrap lg:justify-end lg:px-0" role="group" aria-label="Filter by department">
            {departments.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDept(d)}
                aria-pressed={dept === d}
                className={`relative shrink-0 rounded-full px-4 py-2 text-sm whitespace-nowrap transition ${dept === d ? "text-ink" : "text-white/65 hover:text-white"}`}
              >
                {dept === d && <motion.span layoutId="dept-pill" className="absolute inset-0 rounded-full bg-brand" transition={{ type: "spring", damping: 30, stiffness: 400 }} />}
                <span className="relative font-medium">{d}</span>
              </button>
            ))}
          </div>
        </LayoutGroup>
      </div>

      {/* Nominee grid */}
      <motion.ul layout className="mt-8 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4" aria-label="Nominees">
        <AnimatePresence mode="popLayout">
          {visible.map((n, i) => {
            const isSelf = n.id === selfId;
            const isSel = n.id === selected;
            return (
              <motion.li
                layout
                key={n.id}
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.45, delay: Math.min(i * 0.04, 0.4), ease: [0.2, 0.8, 0.2, 1] }}
              >
                <article
                  className={`group relative flex h-full flex-col overflow-hidden rounded-3xl border bg-white/[0.035] p-2.5 transition-all duration-500 sm:p-3 ${
                    isSel
                      ? "border-brand shadow-[0_0_0_1px_#14E79B,0_30px_60px_-30px_rgba(20,231,155,0.55)]"
                      : "border-white/10 hover:-translate-y-1.5 hover:border-white/25 hover:shadow-[0_30px_60px_-30px_rgba(0,0,0,0.8)]"
                  } ${isSelf ? "opacity-60" : ""}`}
                >
                  <div className="relative">
                    <Portrait src={n.photoUrl} name={n.fullName} className="aspect-[4/5] w-full transition-transform duration-700 group-hover:scale-[1.015]" />
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 rounded-b-2xl bg-gradient-to-t from-ink/80 to-transparent" />
                    <span className="absolute bottom-3 left-3 rounded-full bg-ink/60 px-2.5 py-1 text-[11px] font-medium text-white/85 backdrop-blur">{n.department}</span>
                    <AnimatePresence>
                      {isSel && (
                        <motion.span
                          initial={{ scale: 0, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          exit={{ scale: 0, opacity: 0 }}
                          className="absolute top-3 right-3 grid h-9 w-9 place-items-center rounded-full bg-brand text-ink shadow-lg"
                          aria-hidden
                        >
                          <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.5">
                            <path d="M5 10.5l3.2 3L15 7" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </div>
                  <div className="flex flex-1 flex-col px-1.5 pt-4 pb-1.5 sm:px-2">
                    <h3 className="text-[15px] leading-tight font-semibold sm:text-lg">{n.fullName}</h3>
                    <p className="mt-1 text-xs text-brand sm:text-sm">{n.designation}</p>
                    <p className="mt-2 text-[11px] text-white/45 sm:text-xs">Joined {fmtDate(n.joiningDate)}</p>
                    <button
                      type="button"
                      disabled={isSelf}
                      onClick={() => setSelected(isSel ? null : n.id)}
                      aria-pressed={isSel}
                      aria-label={isSelf ? `${n.fullName} — you can't vote for yourself` : `${isSel ? "Deselect" : "Select"} ${n.fullName}`}
                      className={`mt-4 w-full rounded-full px-3 py-2.5 text-[13px] font-semibold transition sm:text-sm ${
                        isSelf
                          ? "cursor-not-allowed border border-white/10 text-white/50"
                          : isSel
                            ? "bg-brand text-ink"
                            : "border border-white/15 bg-white/5 text-white hover:border-brand/60 hover:bg-brand/10"
                      }`}
                    >
                      {isSelf ? "That's you" : isSel ? "Selected" : "Select Nominee"}
                    </button>
                  </div>
                </article>
              </motion.li>
            );
          })}
        </AnimatePresence>
      </motion.ul>
      {visible.length === 0 && (
        <div className="glass mt-8 rounded-3xl px-6 py-16 text-center">
          <p className="font-medium">No nominees match your search.</p>
          <button type="button" className="mt-3 text-sm text-brand underline-offset-4 hover:underline" onClick={() => { setQuery(""); setDept("All"); }}>
            Clear filters
          </button>
        </div>
      )}

      {/* Sticky selection bar */}
      <AnimatePresence>
        {chosen && (
          <motion.div
            initial={{ y: 120, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 120, opacity: 0 }}
            transition={{ type: "spring", damping: 28, stiffness: 300 }}
            className="fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(12px,env(safe-area-inset-bottom))] sm:px-6 sm:pb-6"
          >
            <div className="mx-auto flex max-w-3xl items-center gap-3 rounded-[22px] border border-white/10 bg-ink-2/90 p-2.5 pr-2.5 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)] backdrop-blur-xl sm:gap-4 sm:p-3">
              <Portrait src={chosen.photoUrl} name={chosen.fullName} className="h-12 w-12 shrink-0 sm:h-14 sm:w-14" rounded="rounded-2xl" sizes="56px" />
              <div className="min-w-0 flex-1">
                <p className="text-xs text-white/50">Your selection</p>
                <p className="truncate font-semibold">{chosen.fullName}</p>
              </div>
              <button type="button" onClick={() => setConfirming(true)} className="btn-primary shrink-0 !px-5 sm:!px-7">
                Continue
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Confirmation */}
      <Modal open={confirming && !!chosen} onClose={() => !pending && setConfirming(false)} labelledBy="confirm-title" className="max-w-md border border-white/10 bg-ink-2" dismissible={!pending}>
        {chosen && (
          <div className="p-6 sm:p-8">
            <div className="mx-auto w-40 sm:w-44">
              <div className="rounded-[26px] bg-gradient-to-b from-brand to-brand/20 p-[2px]">
                <Portrait src={chosen.photoUrl} name={chosen.fullName} className="aspect-[4/5] w-full" rounded="rounded-[24px]" sizes="176px" />
              </div>
            </div>
            <div className="mt-5 text-center">
              <p className="text-xl font-semibold">{chosen.fullName}</p>
              <p className="mt-1 text-sm text-brand">{chosen.designation}</p>
              <p className="text-sm text-white/50">{chosen.department}</p>
            </div>
            <h2 id="confirm-title" className="mt-6 text-center text-lg leading-snug font-medium">
              Are you sure you want to vote for this nominee?
            </h2>
            <p className="mt-2 text-center text-sm text-white/55">Once submitted, your vote cannot be changed.</p>
            {error && (
              <p role="alert" className="mt-4 rounded-xl border border-rose-400/30 bg-rose-500/10 px-3.5 py-2.5 text-center text-sm text-rose-200">
                {error}
              </p>
            )}
            <div className="mt-7 grid grid-cols-2 gap-3">
              <button type="button" onClick={() => setConfirming(false)} disabled={pending} className="btn-ghost w-full">
                Go Back
              </button>
              <button type="button" onClick={submit} disabled={pending} className="btn-primary w-full">
                {pending ? <Spinner /> : null}
                {pending ? "Submitting…" : "Confirm My Vote"}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
