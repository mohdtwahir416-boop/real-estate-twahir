export default function GlobalLoading() {
  return (
    <div className="min-h-screen bg-background flex flex-col justify-between pt-[var(--header-height)]">
      {/* Header Loading Skeleton */}
      <div className="bg-white border-b border-gray-100 py-8">
        <div className="container space-y-3">
          <div className="skeleton h-4 w-28" />
          <div className="skeleton h-8 w-64" />
          <div className="skeleton h-4 w-40" />
        </div>
      </div>

      {/* Main Content Loading Skeleton */}
      <div className="container py-8 flex-1 grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="md:col-span-2 space-y-6">
          <div className="skeleton h-96 w-full rounded-2xl" />
          <div className="grid grid-cols-4 gap-4">
            <div className="skeleton h-16 w-full" />
            <div className="skeleton h-16 w-full" />
            <div className="skeleton h-16 w-full" />
            <div className="skeleton h-16 w-full" />
          </div>
          <div className="skeleton h-48 w-full" />
        </div>
        <div className="space-y-6">
          <div className="skeleton h-60 w-full" />
          <div className="skeleton h-80 w-full" />
        </div>
      </div>

      {/* Footer loading spacer */}
      <div className="bg-primary-900 py-6 text-center">
        <div className="container">
          <div className="skeleton h-4 w-32 mx-auto bg-white/20" />
        </div>
      </div>
    </div>
  );
}
