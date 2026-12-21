import type { Metadata } from "next";
import { EmployeesManager } from "@/components/admin/EmployeesManager";
import { PageHeader } from "@/components/admin/ui";
import { backend } from "@/lib/backend";

export const metadata: Metadata = { title: "Employees" };

export default async function EmployeesPage() {
  const [employees, o] = await Promise.all([backend.admin.listEmployees(), backend.admin.overview()]);
  return (
    <>
      <PageHeader title="Employees" description="Manage the voter roll and eligible nominees. Changes are allowed only before voting opens and are recorded in the audit log." />
      <EmployeesManager employees={employees} locked={o.status !== "draft"} />
    </>
  );
}
