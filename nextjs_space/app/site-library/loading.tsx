export default function SiteLibraryLoading() {
  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      <div className="h-16 bg-[#111111] border-b border-white/5 animate-pulse" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div className="h-8 w-48 bg-white/5 rounded-lg animate-pulse mb-2" />
        <div className="h-4 w-80 bg-white/5 rounded-lg animate-pulse mb-8" />

        {/* Search bar */}
        <div className="h-12 w-full max-w-md bg-[#111111] border border-white/5 rounded-xl animate-pulse mb-8" />

        {/* Book grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => (
            <div key={i} className="bg-[#111111] border border-white/5 rounded-xl overflow-hidden animate-pulse">
              <div className="aspect-[2/3] bg-white/[0.03]" />
              <div className="p-3 space-y-2">
                <div className="h-4 w-3/4 bg-white/5 rounded" />
                <div className="h-3 w-1/2 bg-white/5 rounded" />
                <div className="h-8 w-full bg-gold-400/10 rounded-lg mt-2" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
