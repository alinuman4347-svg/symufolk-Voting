import type { Metadata } from "next";
import Link from "next/link";
import { DepartmentTurnout, ParticipationRing, ResultsChart, VotesPerDay } from "@/components/admin/Charts";
import { Card, PageHeader, StatusBadge } from "@/components/admin/ui";
import { backend } from "@/lib/backend";

export const metadata: Metadata = { title: "Admin overview" };

export default async function AdminOverview() {
  const [o, participation] = await Promise.all([backend.admin.overview(), backend.admin.participation()]);
  const results = o.resultsVisible ? await backend.admin.results() : null;
  const pct = o.totalEmployees ? Math.round((o.totalVotes / o.totalEmployees) * 100) : 0;
  const fmt = (d: string | null) => (d ? new Date(d).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" }) : "Not set");

  const kpis = [
    { label: "Registered employees", value: o.totalEmployees },
    { label: "Eligible nominees", value: o.totalNominees },
    { label: "Votes received", value: o.totalVotes },
    { label: "Participation", value: `${pct}%` },
    { label: "Remaining votes", value: Math.max(0, o.totalEmployees - o.totalVotes) },
  ];

  return (
    <>
      <PageHeader
        title="Overview"
        description={`Voting window: ${fmt(o.votingStartsAt)} → ${fmt(o.votingEndsAt)}`}
        actions={
          <>
            <StatusBadge status={o.status} live={o.votingOpen} />
            {o.resultsVisible && (
              <a href="/admin/export" className="btn-outline !py-2 !text-sm">Export results CSV</a>
            )}
            <Link href="/admin/election" className="btn-navy !py-2 !text-sm">Manage election</Link>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
        {kpis.map((k) => (
          <div key={k.label} className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)] sm:p-5">
            <p className="text-xs font-medium text-slate-500 sm:text-sm">{k.label}</p>
            <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums sm:text-3xl">{k.value}</p>
          </div>
        ))}
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <Card title="Participation" subtitle="Share of employees who have voted">
          <ParticipationRing voted={o.totalVotes} total={o.totalEmployees} />
        </Card>
        <Card title="Votes per day" subtitle="Turnout over the voting window" className="lg:col-span-2">
          <VotesPerDay data={participation.byDay} />
        </Card>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-5">
        <Card title="Nominee results" subtitle="Aggregate counts only — individual choices are never stored with identities" className="lg:col-span-3">
          {results ? (
            <ResultsChart rows={results} winnerId={o.winnerEmployeeId} />
          ) : (
            <div className="grid place-items-center rounded-xl border border-dashed border-slate-200 px-6 py-14 text-center">
              <svg viewBox="0 0 24 24" className="h-8 w-8 text-navy/60" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
                <rect x="4" y="10" width="16" height="11" rx="3" />
                <path d="M8 10V7a4 4 0 0 1 8 0v3" strokeLinecap="round" />
              </svg>
              <p className="mt-3 font-medium text-slate-900">Results are sealed</p>
              <p className="mt-1 max-w-sm text-sm text-slate-500">To protect impartiality, results unlock for admins once voting closes. Super admins can view live tallies.</p>
            </div>
          )}
        </Card>
        <Card title="Turnout by department" subtitle="Who has voted — never what they chose" className="lg:col-span-2">
          <DepartmentTurnout data={participation.byDepartment} />
        </Card>
      </div>
    </>
  );
}
