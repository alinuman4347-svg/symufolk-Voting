import type { Metadata } from "next";
import Link from "next/link";
import { Backdrop } from "@/components/Backdrop";
import { Countdown } from "@/components/Countdown";
import { DemoBanner } from "@/components/DemoBanner";
import { Logo } from "@/components/Logo";
import { Trophy } from "@/components/Trophy";
import { WinnerReveal } from "@/components/WinnerReveal";
import { backend } from "@/lib/backend";

export const metadata: Metadata = { title: "Winner announcement" };
export const dynamic = "force-dynamic";

export default async function WinnerPage() {
  const [winner, summary] = await Promise.all([backend.getPublishedWinner(), backend.getPublicSummary()]);

  return (
    <>
      <DemoBanner />
      <Backdrop variant="gold" />
      <header className="relative z-20 mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
        <Logo className="h-6 w-auto sm:h-7" />
        <Link href="/" className="text-sm text-white/60 hover:text-white">Home</Link>
      </header>
      {winner ? (
        <WinnerReveal winner={winner} />
      ) : (
        <main id="main" className="mx-auto flex max-w-xl flex-col items-center px-5 py-10 text-center">
          <Trophy size={220} />
          <p className="eyebrow mt-6">Employee of the Year 2026</p>
          <h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-5xl">The winner will be revealed soon</h1>
          <p className="mt-4 text-white/60">
            {summary.status === "closed"
              ? "Voting has closed. The announcement is being prepared."
              : "The winner is announced only after voting closes and the result is approved."}
          </p>
          {summary.status === "open" && summary.votingEndsAt && (
            <div className="mt-10">
              <Countdown target={summary.votingEndsAt} label="Voting closes in" />
            </div>
          )}
          {summary.status !== "closed" && (
            <Link href="/vote" className="btn-primary mt-10">Cast Your Vote</Link>
          )}
        </main>
      )}
    </>
  );
}
