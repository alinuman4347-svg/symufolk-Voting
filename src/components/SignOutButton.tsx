export function SignOutButton({ to = "/", className = "" }: { to?: string; className?: string }) {
  return (
    <form action="/auth/signout" method="post">
      <input type="hidden" name="to" value={to} />
      <button type="submit" className={className || "rounded-full px-3 py-2 text-sm text-white/60 transition hover:text-white"}>
        Sign out
      </button>
    </form>
  );
}
