import { redirect } from "next/navigation";
import { AdminNav } from "@/components/admin/AdminNav";
import { DemoBanner } from "@/components/DemoBanner";
import { Logo } from "@/components/Logo";
import { SignOutButton } from "@/components/SignOutButton";
import { backend } from "@/lib/backend";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await backend.getAdmin();
  if (!admin) redirect("/admin/login");

  return (
    <div className="min-h-dvh bg-slate-50 text-slate-900 [color-scheme:light]">
      <DemoBanner />
      <div className="lg:flex">
        <aside className="bg-navy-800 text-white lg:sticky lg:top-0 lg:flex lg:h-dvh lg:w-64 lg:shrink-0 lg:flex-col">
          <div className="flex items-center justify-between px-5 py-4 lg:block lg:px-6 lg:py-7">
            <Logo className="h-6 w-auto" />
            <p className="hidden text-[11px] tracking-[0.18em] text-white/45 uppercase lg:mt-3 lg:block">EOTY 2026 · Admin</p>
          </div>
          <div className="px-3 pb-3 lg:flex-1 lg:px-4">
            <AdminNav />
          </div>
          <div className="hidden border-t border-white/10 px-6 py-5 lg:block">
            <p className="truncate text-sm font-medium">{admin.email}</p>
            <p className="mt-0.5 text-xs text-brand">{admin.role === "super_admin" ? "Super admin" : "Admin"}</p>
            <SignOutButton to="/admin/login" className="mt-3 -ml-1 text-sm text-white/60 hover:text-white" />
          </div>
        </aside>
        <main id="main" className="min-w-0 flex-1 px-5 py-8 sm:px-8 lg:px-12 lg:py-12">{children}</main>
      </div>
    </div>
  );
}
