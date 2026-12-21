"use client";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="grid min-h-dvh place-items-center bg-ink px-5 text-center text-white">
      <div>
        <p className="eyebrow">Something went wrong</p>
        <h1 className="mt-3 text-3xl font-semibold">We couldn&apos;t load this page</h1>
        <p className="mt-3 text-white/60">Please try again. If the problem continues, contact HR.</p>
        <button type="button" onClick={reset} className="btn-primary mt-8">Try again</button>
      </div>
    </main>
  );
}
