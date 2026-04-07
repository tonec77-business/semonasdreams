export default function DashboardLoading() {
  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      {/* Header skeleton */}
      <div className="h-16 bg-[#111111] border-b border-white/5 animate-pulse" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {/* Title area */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <div className="h-8 w-48 bg-white/5 rounded-lg animate-pulse" />
            <div className="h-4 w-64 bg-white/5 rounded-lg animate-pulse mt-2" />
          </div>
          <div className="h-12 w-36 bg-gold-400/10 rounded-lg animate-pulse" />
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4 mb-10">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-[#111111] border border-white/5 rounded-xl p-5 animate-pulse">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-white/5" />
                <div>
                  <div className="h-3 w-20 bg-white/5 rounded" />
                  <div className="h-7 w-10 bg-white/5 rounded mt-2" />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Section title */}
        <div className="h-6 w-32 bg-white/5 rounded-lg animate-pulse mb-4" />

        {/* Project cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-[#111111] border border-white/5 rounded-xl overflow-hidden animate-pulse">
              <div className="aspect-video bg-white/[0.03]" />
              <div className="p-4 space-y-3">
                <div className="h-5 w-3/4 bg-white/5 rounded" />
                <div className="h-3 w-1/2 bg-white/5 rounded" />
                <div className="flex gap-2">
                  <div className="h-8 w-20 bg-white/5 rounded-lg" />
                  <div className="h-8 w-20 bg-white/5 rounded-lg" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
