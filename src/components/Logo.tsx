import Image from "next/image";
import Link from "next/link";

export function Logo({ variant = "white", className = "h-7 w-auto" }: { variant?: "white" | "navy"; className?: string }) {
  return (
    <Link href="/" aria-label="Symufolk — home" className="inline-flex items-center">
      <Image
        src={variant === "white" ? "/brand/logo-white.png" : "/brand/logo-navy.png"}
        alt="Symufolk"
        width={379}
        height={96}
        priority
        className={className}
      />
    </Link>
  );
}
