export default function BooksLoading() {
  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      <div className="h-16 bg-[#111111] border-b border-white/5 animate-pulse" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div className="h-8 w-40 bg-white/5 rounded-lg animate-pulse mb-2" />
        <div className="h-4 w-72 bg-white/5 rounded-lg animate-pulse mb-8" />

        {/* Upload area skeleton */}
        <div className="h-48 bg-[#111111] border-2 border-dashed border-white/10 rounded-2xl animate-pulse mb-8" />

        {/* Book grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="bg-[#111111] border border-white/5 rounded-xl overflow-hidden animate-pulse">
              <div className="aspect-[2/3] bg-white/[0.03]" />
              <div className="p-3 space-y-2">
                <div className="h-4 w-3/4 bg-white/5 rounded" />
                <div className="h-3 w-1/2 bg-white/5 rounded" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
