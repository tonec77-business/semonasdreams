export default function ShowcaseLoading() {
  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      {/* Hero skeleton */}
      <div className="relative py-20 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <div className="h-10 w-80 bg-white/5 rounded-lg animate-pulse mx-auto mb-4" />
          <div className="h-5 w-96 bg-white/5 rounded-lg animate-pulse mx-auto mb-2" />
          <div className="h-5 w-72 bg-white/5 rounded-lg animate-pulse mx-auto" />
        </div>
      </div>

      {/* Video grid skeleton */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pb-20">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="bg-[#111111] border border-white/5 rounded-2xl overflow-hidden animate-pulse">
              <div className="aspect-video bg-white/[0.03]" />
              <div className="p-5 space-y-3">
                <div className="h-5 w-3/4 bg-white/5 rounded" />
                <div className="h-3 w-full bg-white/5 rounded" />
                <div className="h-3 w-2/3 bg-white/5 rounded" />
                <div className="flex gap-2 pt-2">
                  <div className="h-8 w-24 bg-gold-400/10 rounded-lg" />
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
