import { backend } from "@/lib/backend";

const esc = (v: string | number) => {
  const s = String(v);
  // Quote and neutralise spreadsheet formula injection.
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
};

export async function GET() {
  const admin = await backend.getAdmin();
  if (!admin) return new Response("Forbidden", { status: 403 });
  try {
    const [rows, overview] = await Promise.all([backend.admin.results(), backend.admin.overview()]);
    const total = rows.reduce((s, r) => s + r.votes, 0);
    const lines = [
      ["Rank", "Nominee", "Designation", "Department", "Votes", "Share %"].map(esc).join(","),
      ...rows.map((r, i) => [i + 1, r.fullName, r.designation, r.department, r.votes, total ? ((r.votes / total) * 100).toFixed(2) : "0.00"].map(esc).join(",")),
      "",
      [esc("Total votes"), esc(total)].join(","),
      [esc("Registered employees"), esc(overview.totalEmployees)].join(","),
      [esc("Participation %"), esc(overview.totalEmployees ? ((overview.totalVotes / overview.totalEmployees) * 100).toFixed(1) : "0")].join(","),
      [esc("Exported at"), esc(new Date().toISOString())].join(","),
    ];
    await backend.admin.log("results.exported", { rows: rows.length });
    return new Response("\uFEFF" + lines.join("\r\n"), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="symufolk-eoty-2026-results.csv"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (e) {
    return new Response(e instanceof Error ? e.message : "Unable to export", { status: 403 });
  }
}
