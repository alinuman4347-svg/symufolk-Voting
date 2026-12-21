"use client";

import { motion } from "framer-motion";
import { useState } from "react";
import { Portrait } from "@/components/Portrait";
import type { Participation, ResultRow } from "@/lib/types";

const ease = [0.2, 0.8, 0.2, 1] as const;

export function ParticipationRing({ voted, total }: { voted: number; total: number }) {
  const pct = total ? voted / total : 0;
  const r = 52;
  const c = 2 * Math.PI * r;
  return (
    <div className="flex items-center gap-6">
      <div className="relative h-36 w-36 shrink-0">
        <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" role="img" aria-label={`${Math.round(pct * 100)}% participation`}>
          <circle cx="60" cy="60" r={r} fill="none" stroke="#eef0f6" strokeWidth="12" />
          <motion.circle
            cx="60" cy="60" r={r} fill="none" stroke="#14E79B" strokeWidth="12" strokeLinecap="round"
            strokeDasharray={c}
            initial={{ strokeDashoffset: c }}
            animate={{ strokeDashoffset: c * (1 - pct) }}
            transition={{ duration: 1.4, ease }}
          />
        </svg>
        <div className="absolute inset-0 grid place-items-center text-center">
          <div>
            <div className="text-3xl font-semibold text-slate-900 tabular-nums">{Math.round(pct * 100)}%</div>
            <div className="text-[11px] tracking-wide text-slate-500 uppercase">turnout</div>
          </div>
        </div>
      </div>
      <dl className="space-y-3 text-sm">
        <div>
          <dt className="text-slate-500">Voted</dt>
          <dd className="text-lg font-semibold text-slate-900 tabular-nums">{voted}</dd>
        </div>
        <div>
          <dt className="text-slate-500">Yet to vote</dt>
          <dd className="text-lg font-semibold text-slate-900 tabular-nums">{Math.max(0, total - voted)}</dd>
        </div>
      </dl>
    </div>
  );
}

export function VotesPerDay({ data }: { data: Participation["byDay"] }) {
  const [hover, setHover] = useState<number | null>(null);
  if (!data.length) return <Empty text="No votes yet. Daily turnout will appear here." />;
  const max = Math.max(...data.map((d) => d.voted), 1);
  return (
    <div>
      <div className="relative flex h-44 items-end gap-1.5 border-b border-slate-200" role="list" aria-label="Votes per day">
        {data.map((d, i) => (
          <div
            key={d.day}
            role="listitem"
            aria-label={`${d.day}: ${d.voted} votes`}
            className="group relative flex h-full flex-1 items-end"
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
          >
            <motion.div
              className={`w-full max-w-12 rounded-t-[4px] mx-auto ${hover === i ? "bg-navy" : "bg-navy/80"}`}
              initial={{ height: 0 }}
              animate={{ height: `${(d.voted / max) * 100}%` }}
              transition={{ duration: 0.8, delay: i * 0.04, ease }}
            />
            {hover === i && (
              <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 -translate-x-1/2 rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs whitespace-nowrap text-white shadow-lg">
                {new Date(d.day + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" })} · <b>{d.voted}</b> votes
              </div>
            )}
          </div>
        ))}
      </div>
      <div className="mt-2 flex justify-between text-[11px] text-slate-500">
        <span>{new Date(data[0]!.day + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</span>
        {data.length > 1 && <span>{new Date(data.at(-1)!.day + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</span>}
      </div>
    </div>
  );
}

export function DepartmentTurnout({ data }: { data: Participation["byDepartment"] }) {
  if (!data.length) return <Empty text="No departments yet." />;
  return (
    <ul className="space-y-3.5">
      {data.map((d, i) => {
        const pct = d.total ? d.voted / d.total : 0;
        return (
          <li key={d.department} title={`${d.department}: ${d.voted} of ${d.total} voted`}>
            <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
              <span className="truncate text-slate-700">{d.department}</span>
              <span className="shrink-0 text-slate-500 tabular-nums">
                {d.voted}/{d.total} · <span className="font-medium text-slate-900">{Math.round(pct * 100)}%</span>
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-slate-100">
              <motion.div className="h-full rounded-full bg-brand" initial={{ width: 0 }} animate={{ width: `${pct * 100}%` }} transition={{ duration: 0.9, delay: i * 0.05, ease }} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function ResultsChart({ rows, winnerId }: { rows: ResultRow[]; winnerId?: string | null }) {
  const total = rows.reduce((s, r) => s + r.votes, 0);
  const max = Math.max(...rows.map((r) => r.votes), 1);
  return (
    <ol className="space-y-3" aria-label="Nominee results">
      {rows.map((r, i) => {
        const share = total ? r.votes / total : 0;
        const lead = i === 0 && r.votes > 0;
        return (
          <li key={r.nomineeId} className="flex items-center gap-3 sm:gap-4">
            <span className="w-5 text-right text-sm text-slate-400 tabular-nums">{i + 1}</span>
            <Portrait src={r.photoUrl} name={r.fullName} className="h-10 w-10 shrink-0" rounded="rounded-xl" sizes="40px" />
            <div className="min-w-0 flex-1">
              <div className="mb-1.5 flex items-baseline justify-between gap-3">
                <p className="truncate text-sm font-medium text-slate-900">
                  {r.fullName}
                  {r.nomineeId === winnerId && <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">Published winner</span>}
                </p>
                <p className="shrink-0 text-sm text-slate-500 tabular-nums">
                  <span className="font-semibold text-slate-900">{r.votes}</span> · {(share * 100).toFixed(1)}%
                </p>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                <motion.div
                  className={`h-full rounded-full ${lead ? "bg-brand" : "bg-navy/75"}`}
                  initial={{ width: 0 }}
                  animate={{ width: `${(r.votes / max) * 100}%` }}
                  transition={{ duration: 0.9, delay: i * 0.04, ease }}
                />
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function Empty({ text }: { text: string }) {
  return <p className="grid h-44 place-items-center rounded-xl border border-dashed border-slate-200 text-sm text-slate-500">{text}</p>;
}
