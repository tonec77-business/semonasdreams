"use client";
import { useState, useEffect } from 'react';
import { Loader2, Check, Film, FileText, Mic, ShoppingCart } from 'lucide-react';

interface ProjectAddOnsProps {
  projectId: string;
  bookId?: string;
}

interface Purchase {
  id: string;
  addonType: string;
  status: string;
  deliveredAt: string | null;
  deliveryData: string | null;
}

export default function ProjectAddOns({ projectId, bookId }: ProjectAddOnsProps) {
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [loading, setLoading] = useState(true);
  const [buyingAddon, setBuyingAddon] = useState<string | null>(null);
  const [generatingTrailer, setGeneratingTrailer] = useState(false);
  const [trailerUrl, setTrailerUrl] = useState<string | null>(null);

  useEffect(() => {
    fetchPurchases();
  }, [projectId, bookId]);

  const fetchPurchases = async () => {
    try {
      // Fetch project-scoped purchases
      const projectRes = await fetch(`/api/addons?projectId=${projectId}`);
      const projectData = await projectRes.json();

      // Fetch book-scoped purchases (trailer)
      let bookPurchases: Purchase[] = [];
      if (bookId) {
        const bookRes = await fetch(`/api/addons?bookId=${bookId}`);
        const bookData = await bookRes.json();
        bookPurchases = bookData.purchases || [];
      }

      const allPurchases = [...(projectData.purchases || []), ...bookPurchases];
      setPurchases(allPurchases);

      // Check if trailer was already delivered
      const trailerPurchase = allPurchases.find((p: Purchase) => p.addonType === 'ai_book_trailer' && p.deliveredAt && p.deliveryData);
      if (trailerPurchase?.deliveryData) {
        try {
          const data = JSON.parse(trailerPurchase.deliveryData);
          if (data.trailerUrl) setTrailerUrl(data.trailerUrl);
        } catch {}
      }
    } catch (err) {
      console.error('Failed to fetch add-ons:', err);
    } finally {
      setLoading(false);
    }
  };

  const hasPurchase = (type: string) => purchases.some(p => p.addonType === type && p.status === 'active');

  const handleBuy = async (addonId: string) => {
    setBuyingAddon(addonId);
    try {
      const body: any = { addonId };
      if (addonId === 'ai_book_trailer' && bookId) body.bookId = bookId;
      else body.projectId = projectId;

      const res = await fetch('/api/stripe/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (data.url) window.location.href = data.url;
      else alert(data.error || 'Failed to start checkout');
    } catch {
      alert('Failed to start checkout');
    } finally {
      setBuyingAddon(null);
    }
  };

  const handleGenerateTrailer = async () => {
    if (!bookId) return;
    setGeneratingTrailer(true);
    try {
      const res = await fetch('/api/addons/generate-trailer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookId }),
      });
      const data = await res.json();
      if (data.trailerUrl) {
        setTrailerUrl(data.trailerUrl);
      } else {
        alert(data.error || 'Failed to generate trailer');
      }
    } catch {
      alert('Trailer generation failed');
    } finally {
      setGeneratingTrailer(false);
    }
  };

  if (loading) return null;

  const addons = [
    {
      id: 'commercial_license',
      name: 'Commercial License',
      desc: 'Full commercial usage rights for this video',
      price: '$4.99',
      icon: <FileText className="w-5 h-5" />,
      owned: hasPurchase('commercial_license'),
    },
    {
      id: 'premium_voice_pack',
      name: 'Premium Voice Pack',
      desc: 'Unlock premium narration voices for this project',
      price: '$2.99',
      icon: <Mic className="w-5 h-5" />,
      owned: hasPurchase('premium_voice_pack'),
    },
    {
      id: 'ai_book_trailer',
      name: 'AI Book Trailer',
      desc: 'Generate a cinematic video trailer for your book',
      price: '$14.99',
      icon: <Film className="w-5 h-5" />,
      owned: hasPurchase('ai_book_trailer'),
    },
  ];

  return (
    <div className="bg-[#111111] border border-white/5 rounded-2xl p-6">
      <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
        <ShoppingCart className="w-5 h-5 text-[#D4AF37]" /> Premium Add-Ons
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {addons.map(addon => (
          <div key={addon.id} className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-[#D4AF37]">{addon.icon}</span>
              <h3 className="text-sm font-semibold text-white">{addon.name}</h3>
            </div>
            <p className="text-xs text-[#E5E4E2]/50 mb-3">{addon.desc}</p>

            {addon.owned ? (
              <div>
                <div className="flex items-center gap-1.5 text-emerald-400 text-xs font-medium mb-2">
                  <Check className="w-3.5 h-3.5" /> Purchased
                </div>
                {/* Trailer-specific: show generate/watch button */}
                {addon.id === 'ai_book_trailer' && (
                  trailerUrl ? (
                    <a
                      href={trailerUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#D4AF37]/10 text-[#D4AF37] text-xs font-medium hover:bg-[#D4AF37]/20 transition-all"
                    >
                      <Film className="w-3.5 h-3.5" /> Watch Trailer
                    </a>
                  ) : (
                    <button
                      onClick={handleGenerateTrailer}
                      disabled={generatingTrailer}
                      className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#D4AF37] text-black text-xs font-medium hover:bg-[#D4AF37]/90 transition-all disabled:opacity-50"
                    >
                      {generatingTrailer ? (
                        <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Generating... (2-3 min)</>
                      ) : (
                        <><Film className="w-3.5 h-3.5" /> Generate Trailer</>
                      )}
                    </button>
                  )
                )}
                {/* License badge */}
                {addon.id === 'commercial_license' && (
                  <div className="text-xs text-[#E5E4E2]/40 bg-white/5 rounded-lg px-3 py-2 text-center">
                    ✓ Licensed for commercial use
                  </div>
                )}
                {/* Voice pack badge */}
                {addon.id === 'premium_voice_pack' && (
                  <div className="text-xs text-[#E5E4E2]/40 bg-white/5 rounded-lg px-3 py-2 text-center">
                    ✓ Premium voices unlocked — regenerate to use
                  </div>
                )}
              </div>
            ) : (
              <button
                onClick={() => handleBuy(addon.id)}
                disabled={buyingAddon === addon.id}
                className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-white/5 border border-[#D4AF37]/30 text-[#D4AF37] text-xs font-semibold hover:bg-[#D4AF37]/10 transition-all disabled:opacity-50"
              >
                {buyingAddon === addon.id ? (
                  <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Processing...</>
                ) : (
                  <>{addon.price} — Buy Now</>
                )}
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
