export default function EventCardSkeleton() {
  return (
    <div
      className="overflow-hidden rounded-3xl border border-ink-200/80 bg-white shadow-sm"
      aria-hidden="true"
    >
      <div className="h-36 animate-pulse bg-ink-100" />
      <div className="space-y-3 p-6">
        <div className="h-4 w-24 animate-pulse rounded-full bg-ink-100" />
        <div className="h-6 w-4/5 animate-pulse rounded-lg bg-ink-100" />
        <div className="h-4 w-3/5 animate-pulse rounded-lg bg-ink-100" />
        <div className="h-4 w-2/5 animate-pulse rounded-lg bg-ink-100" />
        <div className="flex items-center justify-between pt-2">
          <div className="h-6 w-20 animate-pulse rounded-lg bg-ink-100" />
          <div className="h-10 w-28 animate-pulse rounded-full bg-ink-100" />
        </div>
      </div>
    </div>
  );
}
