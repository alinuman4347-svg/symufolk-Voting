import { microsoftSignInAction } from "@/app/actions/auth";

/** "Sign in with Microsoft" — uses the person's Symufolk Microsoft 365 account. */
export function MicrosoftButton({ audience, tone = "dark" }: { audience: "voter" | "admin"; tone?: "dark" | "light" }) {
  const light = tone === "light";
  return (
    <form action={microsoftSignInAction.bind(null, audience)}>
      <button
        type="submit"
        className={`flex h-12 w-full items-center justify-center gap-3 rounded-full text-[15px] font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 ${
          light
            ? "border border-slate-300 bg-white text-slate-900 hover:bg-slate-50 focus-visible:outline-navy"
            : "bg-white text-[#1b1b3a] hover:bg-white/90 focus-visible:outline-brand"
        }`}
      >
        <svg viewBox="0 0 21 21" className="h-5 w-5" aria-hidden>
          <rect x="1" y="1" width="9" height="9" fill="#f25022" />
          <rect x="11" y="1" width="9" height="9" fill="#7fba00" />
          <rect x="1" y="11" width="9" height="9" fill="#00a4ef" />
          <rect x="11" y="11" width="9" height="9" fill="#ffb900" />
        </svg>
        Sign in with Microsoft
      </button>
    </form>
  );
}

export function OrDivider({ tone = "dark" }: { tone?: "dark" | "light" }) {
  const c = tone === "light" ? "bg-slate-200 text-slate-400" : "bg-white/10 text-white/40";
  return (
    <div className="my-6 flex items-center gap-4 text-xs" role="separator">
      <span className={`h-px flex-1 ${c.split(" ")[0]}`} />
      <span className={c.split(" ")[1]}>or use an email code</span>
      <span className={`h-px flex-1 ${c.split(" ")[0]}`} />
    </div>
  );
}
