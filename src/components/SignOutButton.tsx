import { signOutAction } from "@/app/actions/auth";

export function SignOutButton({ to = "/", className = "" }: { to?: string; className?: string }) {
  return (
    <form action={signOutAction.bind(null, to)}>
      <button type="submit" className={className || "rounded-full px-3 py-2 text-sm text-white/60 transition hover:text-white"}>
        Sign out
      </button>
    </form>
  );
}
