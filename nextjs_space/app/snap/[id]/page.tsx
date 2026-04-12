'use client';

import { useState, useEffect, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Header } from '@/app/components/header';
import { motion } from 'framer-motion';
import {
  Clock, Eye, Loader2, Film, AlertTriangle, CheckCircle, Sparkles,
  ArrowLeft, Timer, ShieldOff, Camera,
} from 'lucide-react';
import { Suspense } from 'react';

function SnapViewerInner() {
  const { data: session, status } = useSession() || {};
  const router = useRouter();
  const searchParams = useSearchParams();
  const paymentSuccess = searchParams.get('payment') === 'success';
  const [snap, setSnap] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [timeLeft, setTimeLeft] = useState('');

  // Extract ID from URL
  const snapId = typeof window !== 'undefined' ? window.location.pathname.split('/').pop() : '';

  useEffect(() => {
    if (status === 'unauthenticated') router.push('/login');
  }, [status, router]);

  const fetchSnap = useCallback(async () => {
    if (!snapId) return;
    try {
      const res = await fetch(`/api/snap/${snapId}`);
      if (res.ok) {
        setSnap(await res.json());
      }
    } catch { /* ignore */ }
    setLoading(false);
  }, [snapId]);

  useEffect(() => { if (session) fetchSnap(); }, [session, fetchSnap]);

  // Poll for processing status
  useEffect(() => {
    if (!snap || snap.status !== 'processing') return;
    const interval = setInterval(fetchSnap, 5000);
    return () => clearInterval(interval);
  }, [snap, fetchSnap]);

  // Countdown timer
  useEffect(() => {
    if (!snap?.expiresAt) return;
    const update = () => {
      const diff = new Date(snap.expiresAt).getTime() - Date.now();
      if (diff <= 0) {
        setTimeLeft('Expired');
        return;
      }
      const hours = Math.floor(diff / (1000 * 60 * 60));
      const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      setTimeLeft(`${hours}h ${mins}m remaining`);
    };
    update();
    const interval = setInterval(update, 60000);
    return () => clearInterval(interval);
  }, [snap?.expiresAt]);

  if (status === 'loading' || loading) {
    return (
      <div className="min-h-screen bg-[#0a0a0f] flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-[#D4AF37] animate-spin" />
      </div>
    );
  }

  if (!snap) {
    return (
      <div className="min-h-screen bg-[#0a0a0f]">
        <Header />
        <div className="max-w-2xl mx-auto px-4 py-20 text-center">
          <AlertTriangle className="w-12 h-12 text-yellow-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-white mb-2">Snap Not Found</h1>
          <p className="text-gray-400 mb-6">This snap may have expired or doesn&apos;t exist.</p>
          <button onClick={() => router.push('/snap')} className="px-6 py-3 bg-[#D4AF37] text-black rounded-xl font-semibold">
            Create a New Snap
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0f]">
      <Header />
      <div className="max-w-3xl mx-auto px-4 py-8">
        {/* Back button */}
        <button
          onClick={() => router.push('/snap')}
          className="flex items-center gap-2 text-gray-400 hover:text-white mb-6 transition"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Snap-a-Page
        </button>

        {/* Payment success banner */}
        {paymentSuccess && snap.status !== 'ready' && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 px-4 py-3 bg-green-900/30 border border-green-800 rounded-xl text-green-300 flex items-center gap-3"
          >
            <CheckCircle className="w-5 h-5 flex-shrink-0" />
            <span>Payment successful! Your cinematic scene is being created...</span>
          </motion.div>
        )}

        {/* Processing State */}
        {(snap.status === 'processing' || snap.status === 'paid') && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-20"
          >
            <div className="relative w-24 h-24 mx-auto mb-6">
              <div className="absolute inset-0 rounded-full border-4 border-[#D4AF37]/20" />
              <div className="absolute inset-0 rounded-full border-4 border-t-[#D4AF37] animate-spin" />
              <Film className="w-10 h-10 text-[#D4AF37] absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-3">Creating Your Scene</h2>
            <p className="text-gray-400 max-w-md mx-auto mb-4">
              Our AI is reading your text, composing cinematic visuals, and crafting narration. This usually takes 1-3 minutes.
            </p>
            <div className="flex items-center justify-center gap-4 text-sm text-gray-500">
              <span className="flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[#D4AF37]" /> Analyzing text
              </span>
              <span>→</span>
              <span>Generating scenes</span>
              <span>→</span>
              <span>Assembling video</span>
            </div>
          </motion.div>
        )}

        {/* Expired State */}
        {snap.status === 'expired' && (
          <div className="text-center py-20">
            <ShieldOff className="w-16 h-16 text-gray-600 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-white mb-3">Snap Expired</h2>
            <p className="text-gray-400 mb-6">This visualization has expired (72-hour limit or view limit reached).</p>
            <button
              onClick={() => router.push('/snap')}
              className="px-6 py-3 bg-[#D4AF37] text-black rounded-xl font-semibold inline-flex items-center gap-2"
            >
              <Camera className="w-5 h-5" /> Create Another Snap
            </button>
          </div>
        )}

        {/* Ready State - Video Player */}
        {snap.status === 'ready' && snap.videoUrl && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            {/* Metadata bar */}
            <div className="flex items-center justify-between mb-4 text-sm">
              <div className="flex items-center gap-4 text-gray-400">
                <span className="flex items-center gap-1.5">
                  <Timer className="w-4 h-4" /> {timeLeft}
                </span>
                <span className="flex items-center gap-1.5">
                  <Eye className="w-4 h-4" /> {snap.viewCount}/{snap.maxViews} views
                </span>
              </div>
              <span className="text-xs text-gray-600">Stream only • No download</span>
            </div>

            {/* Video */}
            <div className="relative rounded-2xl overflow-hidden bg-black border border-gray-800">
              {snap.videoUrl.endsWith('.mp4') || snap.videoUrl.includes('video') ? (
                <video
                  src={snap.videoUrl}
                  controls
                  autoPlay
                  controlsList="nodownload"
                  onContextMenu={e => e.preventDefault()}
                  className="w-full aspect-video"
                  playsInline
                />
              ) : (
                /* Fallback: image slideshow */
                <div className="relative aspect-video">
                  <img
                    src={snap.videoUrl}
                    alt="Scene visualization"
                    className="w-full h-full object-cover"
                    onContextMenu={e => e.preventDefault()}
                  />
                  <div className="absolute bottom-4 right-4 px-3 py-1 bg-black/60 rounded-full text-white/40 text-xs">
                    semonasdreams.com
                  </div>
                </div>
              )}
            </div>

            {/* Source text preview */}
            <div className="mt-6 bg-[#1a1a2e] border border-gray-800 rounded-xl p-5">
              <h3 className="text-sm font-medium text-gray-400 mb-2">Original Text</h3>
              <p className="text-sm text-gray-300 whitespace-pre-wrap leading-relaxed">
                {snap.sourceText.length > 500
                  ? snap.sourceText.substring(0, 500) + '...'
                  : snap.sourceText
                }
              </p>
            </div>

            {/* Upsell */}
            <div className="mt-6 bg-gradient-to-r from-[#D4AF37]/10 to-transparent border border-[#D4AF37]/20 rounded-xl p-5">
              <h3 className="text-white font-semibold mb-1">Love what you see?</h3>
              <p className="text-gray-400 text-sm mb-3">
                Turn entire books into full cinematic videos with narration, characters, and music.
              </p>
              <button
                onClick={() => router.push('/site-library')}
                className="px-5 py-2 bg-[#D4AF37] text-black rounded-lg font-semibold text-sm hover:brightness-110 transition"
              >
                Explore Full Book-to-Movie
              </button>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}

export default function SnapViewerPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#0a0a0f] flex items-center justify-center"><Loader2 className="w-8 h-8 text-[#D4AF37] animate-spin" /></div>}>
      <SnapViewerInner />
    </Suspense>
  );
}
