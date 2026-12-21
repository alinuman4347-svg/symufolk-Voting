export default function Loading() {
  return (
    <div className="grid min-h-dvh place-items-center bg-ink" role="status" aria-label="Loading">
      <span className="h-10 w-10 animate-spin rounded-full border-2 border-white/15 border-t-brand" />
    </div>
  );
}
