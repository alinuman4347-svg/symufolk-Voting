/** Shared premium background: deep navy, soft brand glows and fine grain. */
export function Backdrop({ variant = "default" }: { variant?: "default" | "gold" }) {
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden grain" aria-hidden>
      <div className="absolute inset-0 bg-[radial-gradient(120%_80%_at_50%_-10%,#2a2a7e_0%,#15154a_42%,#0c0c2e_75%)]" />
      <div className="absolute -top-40 left-1/2 h-[520px] w-[820px] -translate-x-1/2 rounded-full bg-brand/[0.07] blur-[120px]" />
      {variant === "gold" && (
        <div className="absolute top-1/4 left-1/2 h-[500px] w-[500px] -translate-x-1/2 rounded-full bg-gold/[0.14] blur-[120px]" />
      )}
      <div
        className="absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage: "linear-gradient(rgba(255,255,255,.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.6) 1px, transparent 1px)",
          backgroundSize: "72px 72px",
          maskImage: "radial-gradient(ellipse 70% 55% at 50% 30%, #000 20%, transparent 75%)",
          WebkitMaskImage: "radial-gradient(ellipse 70% 55% at 50% 30%, #000 20%, transparent 75%)",
        }}
      />
    </div>
  );
}
