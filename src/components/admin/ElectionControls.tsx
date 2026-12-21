"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { publishWinnerAction, setStatusAction, unpublishWinnerAction, updateWindowAction } from "@/app/actions/admin";
import { Modal } from "@/components/Modal";
import { Portrait } from "@/components/Portrait";
import { Spinner } from "@/components/VerifyForm";
import type { AdminOverview, AdminRole, ElectionStatus, ResultRow } from "@/lib/types";
import { Card, Notice, StatusBadge } from "./ui";

/** ISO → value for <input type="datetime-local"> in the browser's timezone. */
const toLocal = (iso: string | null) => {
  if (!iso) return "";
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

type Confirm = { title: string; body: string; cta: string; danger?: boolean; run: () => Promise<{ ok: boolean; error?: string; message?: string }> };

export function ElectionControls({
  overview, results, nominees, role,
}: { overview: AdminOverview; results: ResultRow[] | null; nominees: { id: string; fullName: string; photoUrl: string | null; designation: string }[]; role: AdminRole }) {
  const router = useRouter();
  const [starts, setStarts] = useState(toLocal(overview.votingStartsAt));
  const [ends, setEnds] = useState(toLocal(overview.votingEndsAt));
  const [notice, setNotice] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const [pending, start] = useTransition();
  const leader = results?.[0] && results[0].votes > 0 ? results[0].nomineeId : "";
  const tie = !!results && results.length > 1 && results[0]!.votes > 0 && results[0]!.votes === results[1]!.votes;
  const [winner, setWinner] = useState(overview.winnerEmployeeId ?? leader);
  const s = overview.status;

  const exec = (fn: Confirm["run"]) =>
    start(async () => {
      const res = await fn();
      setConfirm(null);
      setNotice(res.ok ? { tone: "success", text: res.message ?? "Saved" } : { tone: "error", text: res.error ?? "Failed" });
      router.refresh();
    });

  const STATUS_COPY: Record<ElectionStatus, Omit<Confirm, "run">> = {
    open: { title: "Open voting?", body: "Employees will be able to cast votes (within the voting window, if one is set). The employee roster will be locked.", cta: "Open voting" },
    closed: { title: "Close voting?", body: "No further votes will be accepted. Results will unlock for all admins and you can publish the winner.", cta: "Close voting", danger: true },
    draft: { title: "Return to draft?", body: "Voting will stop and the roster unlocks for editing. Only possible while no votes have been cast.", cta: "Return to draft" },
  };
  const statusAction = (to: ElectionStatus): Confirm => ({ ...STATUS_COPY[to], run: () => setStatusAction(to) });

  const chosen = nominees.find((n) => n.id === winner);

  return (
    <div className="space-y-5">
      {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}

      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Voting status" subtitle="Open and close voting manually. Votes are accepted only while open and inside the window." action={<StatusBadge status={s} live={overview.votingOpen} />}>
          <ol className="flex items-center gap-2 text-xs font-medium text-slate-500">
            {(["draft", "open", "closed"] as const).map((st, i) => (
              <li key={st} className="flex flex-1 items-center gap-2">
                <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full ${st === s ? "bg-navy text-white" : (["draft", "open", "closed"].indexOf(s) > i ? "bg-brand text-ink" : "bg-slate-100")}`}>{i + 1}</span>
                <span className="capitalize">{st}</span>
                {i < 2 && <span className="h-px flex-1 bg-slate-200" />}
              </li>
            ))}
          </ol>
          <div className="mt-6 flex flex-wrap gap-2">
            {s !== "open" && !overview.winnerPublishedAt && (
              <button type="button" className="btn-navy !py-2.5 !text-sm" onClick={() => setConfirm(statusAction("open"))}>
                {s === "closed" ? "Reopen voting" : "Open voting"}
              </button>
            )}
            {s === "open" && (
              <button type="button" className="btn-danger !py-2.5 !text-sm" onClick={() => setConfirm(statusAction("closed"))}>Close voting</button>
            )}
            {s !== "draft" && overview.totalVotes === 0 && !overview.winnerPublishedAt && (
              <button type="button" className="btn-outline !py-2.5 !text-sm" onClick={() => setConfirm(statusAction("draft"))}>Return to draft</button>
            )}
          </div>
          <p className="mt-4 text-xs text-slate-500">{overview.totalVotes} vote{overview.totalVotes === 1 ? "" : "s"} recorded.</p>
        </Card>

        <Card title="Voting window" subtitle="Drives the public countdown. Times are in your local timezone.">
          <form
            className="grid gap-4 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              exec(() => updateWindowAction(starts ? new Date(starts).toISOString() : null, ends ? new Date(ends).toISOString() : null));
            }}
          >
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-slate-600">Voting opens</span>
              <input type="datetime-local" className="field-light" value={starts} onChange={(e) => setStarts(e.target.value)} />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-slate-600">Voting closes (deadline)</span>
              <input type="datetime-local" className="field-light" value={ends} onChange={(e) => setEnds(e.target.value)} />
            </label>
            <div className="sm:col-span-2">
              <button type="submit" className="btn-navy !py-2.5 !text-sm" disabled={pending}>
                {pending ? <Spinner /> : null} Save window
              </button>
            </div>
          </form>
        </Card>
      </div>

      <Card
        title="Publish the winner"
        subtitle="The winner page goes live only after voting is closed and you approve publication."
        action={overview.winnerPublishedAt ? <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800">Published</span> : null}
      >
        {s !== "closed" ? (
          <Notice tone="info">Close voting to unlock winner publication.</Notice>
        ) : overview.winnerPublishedAt ? (
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              {chosen && <Portrait src={chosen.photoUrl} name={chosen.fullName} className="h-14 w-14" rounded="rounded-2xl" sizes="56px" />}
              <div>
                <p className="font-semibold">{chosen?.fullName}</p>
                <p className="text-sm text-slate-500">Published {new Date(overview.winnerPublishedAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}</p>
              </div>
            </div>
            <div className="flex gap-2">
              <a href="/winner" target="_blank" className="btn-outline !py-2 !text-sm">View winner page</a>
              {role === "super_admin" && (
                <button type="button" className="btn-outline !py-2 !text-sm" onClick={() => setConfirm({ title: "Unpublish the winner?", body: "The winner page will be hidden again.", cta: "Unpublish", danger: true, run: unpublishWinnerAction })}>
                  Unpublish
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {tie && <Notice tone="error">There is a tie for first place. Agree a tie-break before publishing.</Notice>}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4" role="radiogroup" aria-label="Winner">
              {(results ?? nominees.map((n) => ({ nomineeId: n.id, fullName: n.fullName, photoUrl: n.photoUrl, designation: n.designation, votes: NaN }))).map((r) => (
                <button
                  type="button"
                  role="radio"
                  aria-checked={winner === r.nomineeId}
                  key={r.nomineeId}
                  onClick={() => setWinner(r.nomineeId)}
                  className={`flex items-center gap-3 rounded-2xl border p-2.5 text-left transition ${winner === r.nomineeId ? "border-brand bg-brand-50 ring-2 ring-brand" : "border-slate-200 hover:border-slate-300"}`}
                >
                  <Portrait src={r.photoUrl} name={r.fullName} className="h-11 w-11 shrink-0" rounded="rounded-xl" sizes="44px" />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">{r.fullName}</span>
                    {!Number.isNaN(r.votes) && <span className="text-xs text-slate-500">{r.votes} vote{r.votes === 1 ? "" : "s"}</span>}
                  </span>
                </button>
              ))}
            </div>
            <button
              type="button"
              disabled={!winner}
              className="btn-primary !py-2.5 !text-sm"
              onClick={() =>
                setConfirm({
                  title: `Publish ${chosen?.fullName} as the winner?`,
                  body: "The winner will be revealed to everyone on the public winner page.",
                  cta: "Publish winner",
                  run: () => publishWinnerAction(winner),
                })
              }
            >
              Publish winner
            </button>
          </div>
        )}
      </Card>

      <Modal open={!!confirm} onClose={() => !pending && setConfirm(null)} labelledBy="c-title" className="max-w-sm bg-white text-slate-900">
        {confirm && (
          <div className="p-6">
            <h2 id="c-title" className="text-lg font-semibold">{confirm.title}</h2>
            <p className="mt-2 text-sm text-slate-500">{confirm.body}</p>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" className="btn-outline !py-2 !text-sm" onClick={() => setConfirm(null)}>Cancel</button>
              <button type="button" className={`${confirm.danger ? "btn-danger" : "btn-navy"} !py-2 !text-sm`} disabled={pending} onClick={() => exec(confirm.run)}>
                {pending ? <Spinner /> : null} {confirm.cta}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
