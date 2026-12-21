import Link from "next/link";
import { Backdrop } from "@/components/Backdrop";
import { Countdown } from "@/components/Countdown";
import { CriterionIcon } from "@/components/CriterionIcon";
import { DemoBanner } from "@/components/DemoBanner";
import { Hero } from "@/components/landing/Hero";
import { Reveal } from "@/components/Reveal";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { backend } from "@/lib/backend";
import { requestTime } from "@/lib/time";
import { CRITERIA } from "@/lib/criteria";

export default async function Home() {
  const [summary, voter] = await Promise.all([backend.getPublicSummary(), backend.getVoter().catch(() => null)]);
  const now = requestTime();
  const beforeStart = summary.votingStartsAt && Date.parse(summary.votingStartsAt) > now;
  const countdown =
    summary.status === "closed"
      ? null
      : beforeStart
        ? { target: summary.votingStartsAt, label: "Voting opens in" }
        : summary.votingEndsAt && Date.parse(summary.votingEndsAt) > now
          ? { target: summary.votingEndsAt, label: summary.status === "open" ? "Voting closes in" : "Voting deadline" }
          : null;

  return (
    <>
      <DemoBanner />
      <div className="relative">
        <Backdrop />
        <SiteHeader winnerPublished={summary.winnerPublished} signedInAs={voter?.fullName} />
        <main id="main">
          <Hero summary={summary} ctaHref="/vote" />

          {countdown && (
            <section className="px-5 py-10 sm:py-16" aria-label="Voting deadline">
              <Reveal>
                <Countdown target={countdown.target} label={countdown.label} />
              </Reveal>
            </section>
          )}
          {summary.status === "closed" && (
            <section className="px-5 py-10 text-center">
              <p className="eyebrow">Voting closed</p>
              <p className="mx-auto mt-3 max-w-md text-white/60">
                {summary.winnerPublished
                  ? "The results are in. Thank you to everyone who took part."
                  : "Thank you for voting. The winner will be announced soon."}
              </p>
            </section>
          )}

          <section id="criteria" className="mx-auto max-w-7xl scroll-mt-20 px-5 py-20 sm:px-8 sm:py-28">
            <Reveal className="mx-auto max-w-2xl text-center">
              <p className="eyebrow">What to consider</p>
              <h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-5xl">Voting criteria</h2>
              <p className="mt-4 text-white/60 sm:text-lg">
                Before you choose, take a moment to reflect on who has truly made a difference this year.
              </p>
            </Reveal>
            <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {CRITERIA.map((c, i) => (
                <Reveal key={c.title} delay={i * 0.07}>
                  <div className="glass group h-full rounded-3xl p-6 transition duration-500 hover:-translate-y-1 hover:border-brand/30 hover:bg-white/[0.06]">
                    <div className="grid h-11 w-11 place-items-center rounded-2xl bg-brand/10 text-brand ring-1 ring-brand/20 transition group-hover:bg-brand group-hover:text-ink">
                      <CriterionIcon name={c.icon} />
                    </div>
                    <h3 className="mt-5 text-[17px] leading-snug font-semibold">{c.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-white/55">{c.body}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </section>

          <section id="how" className="mx-auto max-w-7xl scroll-mt-20 px-5 pb-24 sm:px-8 sm:pb-32">
            <Reveal className="mx-auto max-w-2xl text-center">
              <p className="eyebrow">Secure &amp; confidential</p>
              <h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-5xl">How voting works</h2>
            </Reveal>
            <ol className="mt-14 grid gap-4 md:grid-cols-3">
              {[
                { n: "01", t: "Verify your identity", b: "Enter your registered Symufolk email and the one-time code we send you. No sign-up needed." },
                { n: "02", t: "Choose your nominee", b: "Browse the eligible colleagues, reflect on the criteria and select the one who stood out." },
                { n: "03", t: "Confirm your vote", b: "Submit once. Your ballot is stored anonymously and can't be changed or traced back to you." },
              ].map((s, i) => (
                <Reveal key={s.n} delay={i * 0.1}>
                  <li className="relative h-full overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-b from-white/[0.06] to-transparent p-7">
                    <span className="text-gold text-5xl font-semibold">{s.n}</span>
                    <h3 className="mt-5 text-xl font-semibold">{s.t}</h3>
                    <p className="mt-2 leading-relaxed text-white/55">{s.b}</p>
                  </li>
                </Reveal>
              ))}
            </ol>
            {summary.status !== "closed" && (
              <Reveal className="mt-14 text-center">
                <Link href="/vote" className="btn-primary px-8 py-4 text-base">
                  Cast Your Vote
                </Link>
              </Reveal>
            )}
          </section>
        </main>
        <SiteFooter />
      </div>
    </>
  );
}
