import type { Metadata } from "next";
import { ElectionControls } from "@/components/admin/ElectionControls";
import { PageHeader } from "@/components/admin/ui";
import { backend } from "@/lib/backend";

export const metadata: Metadata = { title: "Election" };

export default async function ElectionPage() {
  const [overview, admin, employees] = await Promise.all([backend.admin.overview(), backend.getAdmin(), backend.admin.listEmployees()]);
  const results = overview.resultsVisible ? await backend.admin.results() : null;
  const nominees = employees.filter((e) => e.isNominee).map((e) => ({ id: e.id, fullName: e.fullName, photoUrl: e.photoUrl, designation: e.designation }));
  return (
    <>
      <PageHeader title="Election" description="Configure the voting window, open or close voting, and publish the winner." />
      <ElectionControls overview={overview} results={results} nominees={nominees} role={admin!.role} />
    </>
  );
}
