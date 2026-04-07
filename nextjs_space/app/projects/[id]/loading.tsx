export default function ProjectLoading() {
  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      <div className="h-16 bg-[#111111] border-b border-white/5 animate-pulse" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {/* Back button */}
        <div className="h-8 w-32 bg-white/5 rounded-lg animate-pulse mb-6" />

        {/* Title area */}
        <div className="h-8 w-72 bg-white/5 rounded-lg animate-pulse mb-2" />
        <div className="h-4 w-48 bg-white/5 rounded-lg animate-pulse mb-8" />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Video player */}
            <div className="aspect-video bg-[#111111] border border-white/5 rounded-2xl animate-pulse" />

            {/* Scenes */}
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="bg-[#111111] border border-white/5 rounded-xl p-4 animate-pulse">
                  <div className="flex gap-4">
                    <div className="w-24 h-24 bg-white/[0.03] rounded-lg flex-shrink-0" />
                    <div className="flex-1 space-y-2">
                      <div className="h-5 w-40 bg-white/5 rounded" />
                      <div className="h-3 w-full bg-white/5 rounded" />
                      <div className="h-3 w-3/4 bg-white/5 rounded" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-4">
            <div className="bg-[#111111] border border-white/5 rounded-xl p-5 animate-pulse">
              <div className="h-5 w-32 bg-white/5 rounded mb-4" />
              <div className="space-y-3">
                {[1, 2, 3, 4].map((j) => (
                  <div key={j} className="h-10 w-full bg-white/5 rounded-lg" />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
