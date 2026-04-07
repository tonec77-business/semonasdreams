export default function BookDetailLoading() {
  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      <div className="h-16 bg-[#111111] border-b border-white/5 animate-pulse" />
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        <div className="h-6 w-24 bg-white/5 rounded-lg animate-pulse mb-6" />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Book cover */}
          <div className="md:col-span-1">
            <div className="aspect-[2/3] bg-[#111111] border border-white/5 rounded-2xl animate-pulse" />
          </div>

          {/* Book details */}
          <div className="md:col-span-2 space-y-4">
            <div className="h-8 w-64 bg-white/5 rounded-lg animate-pulse" />
            <div className="h-5 w-40 bg-white/5 rounded-lg animate-pulse" />
            <div className="h-4 w-24 bg-gold-400/10 rounded-full animate-pulse" />
            <div className="space-y-2 mt-6">
              <div className="h-4 w-full bg-white/5 rounded animate-pulse" />
              <div className="h-4 w-full bg-white/5 rounded animate-pulse" />
              <div className="h-4 w-3/4 bg-white/5 rounded animate-pulse" />
            </div>
            <div className="h-14 w-full bg-gold-400/10 rounded-xl animate-pulse mt-8" />
          </div>
        </div>
      </div>
    </div>
  );
}
