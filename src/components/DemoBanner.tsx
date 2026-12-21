import { backend } from "@/lib/backend";

export function DemoBanner() {
  if (backend.mode !== "demo") return null;
  return (
    <div className="relative z-40 bg-gold/90 px-4 py-1.5 text-center text-xs font-medium text-ink">
      Demo mode — Supabase isn&apos;t configured, so data is stored locally and every voter PIN is 123456.
    </div>
  );
}
