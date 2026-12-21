import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { randomInt } from "node:crypto";
import { Countdown } from "@/components/Countdown";
import { Ballot } from "@/components/vote/Ballot";
import { backend } from "@/lib/backend";
import { requestTime } from "@/lib/time";
import type { Nominee } from "@/lib/types";

export const metadata: Metadata = { title: "Cast your vote" };

/** Cryptographically random order on every visit, to avoid position bias. */
function shuffle<T>(items: T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = randomInt(0, i + 1);
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

export default async function VotePage() {
  const voter = await backend.getVoter();
  if (!voter) redirect("/verify");
  if (voter.hasVoted) redirect("/vote/success");

  const summary = await backend.getPublicSummary();
  if (!summary.votingOpen) {
    const notYet = summary.status !== "closed" && summary.votingStartsAt && Date.parse(summary.votingStartsAt) > requestTime();
    return (
      <main id="main" className="mx-auto flex max-w-xl flex-col items-center px-5 py-20 text-center">
        <p className="eyebrow">Hi {voter.fullName.split(" ")[0]}</p>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
          {notYet ? "Voting hasn't opened yet" : summary.status === "closed" ? "Voting has closed" : "Voting is currently paused"}
        </h1>
        <p className="mt-4 text-white/60">
          {notYet
            ? "You're verified and ready. Come back when voting opens."
            : summary.status === "closed"
              ? "Thank you for your interest. The winner will be announced soon."
              : "Please check back shortly. Your verification will be remembered."}
        </p>
        {notYet && (
          <div className="mt-10">
            <Countdown target={summary.votingStartsAt} label="Voting opens in" />
          </div>
        )}
        <Link href={summary.winnerPublished ? "/winner" : "/"} className="btn-ghost mt-10">
          {summary.winnerPublished ? "See the winner" : "Back to home"}
        </Link>
      </main>
    );
  }

  const nominees: Nominee[] = shuffle(await backend.getBallotNominees());

  return (
    <main id="main" className="mx-auto max-w-7xl px-5 pt-6 sm:px-8 sm:pt-10">
      <div className="mb-8 flex flex-col gap-3 sm:mb-10 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Welcome, {voter.fullName.split(" ")[0]}</p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-5xl">Choose your Employee of the Year</h1>
          <p className="mt-3 max-w-2xl text-white/60">
            {nominees.length} colleagues with at least one year at Symufolk are eligible. Nominees are shown in a random order.
          </p>
        </div>
        {summary.votingEndsAt && (
          <p className="text-sm text-white/50">
            Closes {new Date(summary.votingEndsAt).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
          </p>
        )}
      </div>
      <Ballot nominees={nominees} selfId={voter.employeeId} />
    </main>
  );
}
