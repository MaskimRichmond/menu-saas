export default function ShopLoading() {
  return (
    <div className="bg-zinc-100 min-h-screen antialiased">
      <div className="max-w-md mx-auto min-h-screen bg-[#FAFAFA] shadow-sm flex flex-col">
        {/* Top bar skeleton */}
        <div className="h-14 px-3.5 bg-white border-b border-zinc-200/70 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <div className="w-9 h-9 rounded-full bg-zinc-200 animate-pulse shrink-0" />
            <div className="h-4 w-28 rounded-lg bg-zinc-200 animate-pulse" />
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <div className="h-7 w-24 rounded-full bg-zinc-100 animate-pulse" />
            <div className="w-9 h-9 rounded-full bg-zinc-100 animate-pulse" />
            <div className="w-9 h-9 rounded-full bg-zinc-100 animate-pulse" />
          </div>
        </div>

        {/* Info block skeleton */}
        <div className="mx-3.5 mt-3 rounded-2xl bg-white border border-zinc-200/70 p-3.5 space-y-2.5">
          <div className="flex items-center gap-2">
            <div className="h-5 w-28 rounded-full bg-zinc-100 animate-pulse" />
            <div className="h-4 w-20 rounded-md bg-zinc-100 animate-pulse" />
          </div>
          <div className="h-6 w-44 rounded-lg bg-zinc-200 animate-pulse" />
          <div className="h-4 w-full rounded-md bg-zinc-100 animate-pulse" />
          <div className="flex gap-2 pt-0.5">
            <div className="h-6 w-28 rounded-full bg-zinc-100 animate-pulse" />
            <div className="h-6 w-24 rounded-full bg-zinc-100 animate-pulse" />
          </div>
        </div>

        {/* Sticky tabs + search skeleton */}
        <div className="mt-3 bg-white border-y border-zinc-200/70 px-3.5 py-2.5 space-y-2.5">
          <div className="flex gap-2 overflow-hidden">
            <div className="h-8 w-24 rounded-full bg-zinc-200 animate-pulse shrink-0" />
            <div className="h-8 w-20 rounded-full bg-zinc-100 animate-pulse shrink-0" />
            <div className="h-8 w-24 rounded-full bg-zinc-100 animate-pulse shrink-0" />
            <div className="h-8 w-20 rounded-full bg-zinc-100 animate-pulse shrink-0" />
          </div>
          <div className="h-10 w-full rounded-full bg-zinc-100 animate-pulse" />
        </div>

        {/* 4 Product cards skeleton in grid-cols-2 */}
        <div className="px-3.5 pt-4 space-y-3">
          <div className="h-5 w-28 rounded-md bg-zinc-200 animate-pulse" />
          <div className="grid grid-cols-2 gap-3">
            {[0, 1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-zinc-200/70 bg-white p-2.5 space-y-2.5"
              >
                <div className="aspect-square w-full rounded-xl bg-zinc-100 animate-pulse" />
                <div className="space-y-1.5">
                  <div className="h-4 w-4/5 rounded-md bg-zinc-200 animate-pulse" />
                  <div className="h-3 w-full rounded-md bg-zinc-100 animate-pulse" />
                  <div className="h-3 w-2/3 rounded-md bg-zinc-100 animate-pulse" />
                </div>
                <div className="pt-1 space-y-2">
                  <div className="h-4 w-16 rounded-md bg-zinc-200 animate-pulse" />
                  <div className="h-9 w-full rounded-xl bg-zinc-100 animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
