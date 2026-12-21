import Image from "next/image";

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");

/** Employee photograph with an elegant monogram fallback. */
export function Portrait({
  src, name, className = "", sizes = "(max-width: 768px) 50vw, 25vw", priority = false, rounded = "rounded-2xl",
}: { src: string | null; name: string; className?: string; sizes?: string; priority?: boolean; rounded?: string }) {
  return (
    <div className={`relative overflow-hidden ${rounded} bg-gradient-to-br from-navy to-ink ${className}`}>
      {src ? (
        <Image src={src} alt={`Portrait of ${name}`} fill sizes={sizes} priority={priority} className="object-cover object-top" />
      ) : (
        <div className="absolute inset-0 grid place-items-center" role="img" aria-label={`${name} (no photo)`}>
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(20,231,155,0.25),transparent_60%)]" />
          <span className="relative text-[clamp(1.5rem,6vw,3.5rem)] font-semibold tracking-wide text-white/90">{initials(name)}</span>
        </div>
      )}
    </div>
  );
}
