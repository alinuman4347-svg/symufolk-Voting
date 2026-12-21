import Link from "next/link";
import { Logo } from "./Logo";

export function SiteFooter() {
  return (
    <footer className="border-t border-white/[0.06]">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-5 py-8 text-sm text-white/45 sm:flex-row sm:px-8">
        <div className="flex items-center gap-4">
          <Logo className="h-5 w-auto opacity-80" />
          <span className="hidden sm:inline">Employee of the Year 2026</span>
        </div>
        <p className="text-center">Votes are confidential. Your ballot is stored separately from your identity.</p>
        <Link href="/admin" className="transition hover:text-white/80">
          Admin
        </Link>
      </div>
    </footer>
  );
}
