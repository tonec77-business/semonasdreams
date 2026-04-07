export default function PricingLoading() {
  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      {/* Header */}
      <div className="h-16 bg-[#111111]/50 border-b border-white/5 animate-pulse" />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
        <div className="text-center mb-12">
          <div className="h-10 w-64 bg-white/5 rounded-lg animate-pulse mx-auto mb-4" />
          <div className="h-5 w-96 bg-white/5 rounded-lg animate-pulse mx-auto" />
        </div>

        {/* Pricing cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className={`bg-[#111111] border rounded-2xl p-8 animate-pulse ${
              i === 2 ? 'border-gold-400/30' : 'border-white/5'
            }`}>
              <div className="h-6 w-28 bg-white/5 rounded mb-4" />
              <div className="h-10 w-32 bg-white/5 rounded mb-2" />
              <div className="h-4 w-20 bg-white/5 rounded mb-6" />
              <div className="space-y-3 mb-8">
                {[1, 2, 3, 4, 5].map((j) => (
                  <div key={j} className="flex items-center gap-2">
                    <div className="w-4 h-4 bg-white/5 rounded-full" />
                    <div className="h-3 flex-1 bg-white/5 rounded" />
                  </div>
                ))}
              </div>
              <div className="h-12 w-full bg-gold-400/10 rounded-xl" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
