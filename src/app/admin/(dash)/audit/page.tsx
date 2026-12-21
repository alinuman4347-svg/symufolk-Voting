import type { Metadata } from "next";
import { Card, PageHeader } from "@/components/admin/ui";
import { backend } from "@/lib/backend";

export const metadata: Metadata = { title: "Audit log" };

const LABELS: Record<string, string> = {
  "employee.insert": "Added employee",
  "employee.update": "Edited employee",
  "employee.delete": "Removed employee",
  "employee.photo_uploaded": "Uploaded photo",
  "employees.csv_imported": "Imported CSV",
  "election.window_updated": "Updated voting window",
  "election.status_changed": "Changed voting status",
  "winner.published": "Published winner",
  "winner.unpublished": "Unpublished winner",
  "results.exported": "Exported results",
};

function summarise(action: string, d: Record<string, unknown>) {
  if (d.name) return String(d.name);
  if (action === "election.status_changed") return `${d.from} → ${d.to}`;
  if (action === "employees.csv_imported") return `${d.created} added, ${d.updated} updated`;
  if (action === "election.window_updated") {
    const f = (v: unknown) => (v ? new Date(String(v)).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" }) : "—");
    return `${f(d.starts_at)} → ${f(d.ends_at)}`;
  }
  return "";
}

export default async function AuditPage() {
  const entries = await backend.admin.audit(300);
  return (
    <>
      <PageHeader title="Audit log" description="An append-only record of every administrative action. Entries cannot be edited or deleted." />
      <Card>
        {entries.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-500">No administrative actions yet.</p>
        ) : (
          <ol className="relative space-y-0">
            {entries.map((e) => {
              const changes = e.details.changes as Record<string, { from: unknown; to: unknown }> | undefined;
              return (
                <li key={e.id} className="relative border-l border-slate-200 pb-6 pl-6 last:pb-0">
                  <span className="absolute top-1.5 -left-[5px] h-2.5 w-2.5 rounded-full bg-navy ring-4 ring-white" />
                  <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
                    <p className="text-sm">
                      <span className="font-medium text-slate-900">{LABELS[e.action] ?? e.action}</span>
                      {summarise(e.action, e.details) && <span className="text-slate-600"> · {summarise(e.action, e.details)}</span>}
                    </p>
                    <time className="text-xs text-slate-500 tabular-nums" dateTime={e.createdAt}>
                      {new Date(e.createdAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "medium" })}
                    </time>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">{e.actorEmail ?? "system"}</p>
                  {changes && Object.keys(changes).length > 0 && (
                    <ul className="mt-2 flex flex-wrap gap-1.5">
                      {Object.entries(changes).map(([k, v]) => (
                        <li key={k} className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600">
                          {k}: <s className="opacity-60">{String(v.from ?? "—")}</s> → {String(v.to ?? "—")}
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ol>
        )}
      </Card>
    </>
  );
}
