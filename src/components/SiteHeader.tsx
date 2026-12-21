import Link from "next/link";
import { Logo } from "./Logo";

export function SiteHeader({ winnerPublished = false, signedInAs }: { winnerPublished?: boolean; signedInAs?: string | null }) {
  return (
    <header className="absolute inset-x-0 top-0 z-30">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
        <Logo className="h-6 w-auto sm:h-7" />
        <nav className="flex items-center gap-1.5 text-sm sm:gap-3" aria-label="Main">
          <Link href="/#criteria" className="hidden rounded-full px-3 py-2 text-white/70 transition hover:text-white md:inline-block">
            Criteria
          </Link>
          <Link href="/#how" className="hidden rounded-full px-3 py-2 text-white/70 transition hover:text-white md:inline-block">
            How it works
          </Link>
          {winnerPublished && (
            <Link href="/winner" className="rounded-full px-3 py-2 font-medium text-gold-2 transition hover:text-white">
              Winner
            </Link>
          )}
          {signedInAs ? (
            <span className="hidden max-w-[180px] truncate rounded-full border border-white/10 px-3 py-1.5 text-xs text-white/60 sm:inline-block">
              {signedInAs}
            </span>
          ) : null}
          <Link href="/vote" className="btn-primary !px-4 !py-2 text-sm">
            Vote now
          </Link>
        </nav>
      </div>
    </header>
  );
}
