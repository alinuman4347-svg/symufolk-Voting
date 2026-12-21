import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { DemoBanner } from "@/components/DemoBanner";
import { Logo } from "@/components/Logo";
import { VerifyForm } from "@/components/VerifyForm";
import { backend } from "@/lib/backend";

export const metadata: Metadata = { title: "Admin sign in" };

export default async function AdminLogin() {
  if (await backend.getAdmin().catch(() => null)) redirect("/admin");
  return (
    <div className="min-h-dvh bg-slate-50 text-slate-900 [color-scheme:light]">
      <DemoBanner />
      <main id="main" className="flex min-h-[calc(100dvh-28px)] flex-col items-center justify-center px-5 py-16">
        <Logo variant="navy" className="h-7 w-auto" />
        <div className="mt-10 w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-[0_30px_80px_-40px_rgba(42,42,126,0.35)]">
          <p className="text-xs font-semibold tracking-[0.2em] text-navy/70 uppercase">Restricted</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight">Admin dashboard</h1>
          <p className="mt-2 mb-7 text-sm text-slate-500">Sign in with your administrator email. We&apos;ll send a one-time code.</p>
          <VerifyForm audience="admin" next="/admin" tone="light" />
        </div>
        {backend.mode === "demo" && <p className="mt-6 text-sm text-slate-500">Demo admin: <code className="rounded bg-slate-200/70 px-1.5 py-0.5">numan.ali@symufolk.com</code></p>}
      </main>
    </div>
  );
}
