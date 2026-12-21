import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Backdrop } from "@/components/Backdrop";
import { DemoBanner } from "@/components/DemoBanner";
import { Logo } from "@/components/Logo";
import { VerifyForm } from "@/components/VerifyForm";
import { backend } from "@/lib/backend";

export const metadata: Metadata = { title: "Verify your identity" };

export default async function VerifyPage() {
  const voter = await backend.getVoter().catch(() => null);
  if (voter) redirect("/vote");

  return (
    <>
      <DemoBanner />
      <Backdrop />
      <main id="main" className="flex min-h-[calc(100dvh-28px)] flex-col items-center justify-center px-5 py-16">
        <Logo className="h-7 w-auto" />
        <div className="glass mt-10 w-full max-w-md rounded-[28px] p-7 shadow-[0_40px_120px_-40px_rgba(0,0,0,0.8)] sm:p-9">
          <div className="mb-7">
            <div className="mb-5 grid h-12 w-12 place-items-center rounded-2xl bg-brand/10 text-brand ring-1 ring-brand/25">
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden>
                <rect x="4" y="10" width="16" height="11" rx="3" />
                <path d="M8 10V7a4 4 0 0 1 8 0v3" strokeLinecap="round" />
              </svg>
            </div>
            <h1 className="text-2xl font-semibold tracking-tight">Verify your identity</h1>
            <p className="mt-2 text-sm leading-relaxed text-white/60">
              Only registered Symufolk employees can vote. We&apos;ll email you a one-time code — no password needed.
            </p>
          </div>
          <VerifyForm audience="voter" next="/vote" />
        </div>
        <p className="mt-6 max-w-sm text-center text-xs leading-relaxed text-white/40">
          Your identity is used only to confirm you haven&apos;t voted before. Your choice is stored separately and anonymously.
        </p>
      </main>
    </>
  );
}
