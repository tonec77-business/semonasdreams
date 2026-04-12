'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Header } from '@/app/components/header';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Camera, Upload, Sparkles, Clock, Eye, Shield,
  ChevronRight, Loader2, X, FileText, Zap, ImageIcon, AlertCircle,
} from 'lucide-react';

export default function SnapPage() {
  const { data: session, status } = useSession() || {};
  const router = useRouter();
  const [sourceText, setSourceText] = useState('');
  const [extracting, setExtracting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [previewImages, setPreviewImages] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const [pastSnaps, setPastSnaps] = useState<any[]>([]);

  const userPlan = (session?.user as any)?.subscriptionPlan;
  const isVIP = (session?.user as any)?.isVIP;
  const userRole = (session?.user as any)?.role;
  const isAdmin = userRole?.toLowerCase() === 'admin';
  const isFree = !isVIP && !isAdmin && (!userPlan || userPlan === 'dreamer');

  useEffect(() => {
    if (status === 'unauthenticated') router.push('/login');
  }, [status, router]);

  const fetchPastSnaps = useCallback(async () => {
    try {
      const res = await fetch('/api/snap');
      if (res.ok) {
        const data = await res.json();
        setPastSnaps(data);
      }
    } catch { /* ignore */ }
  }, []);

  useEffect(() => { if (session) fetchPastSnaps(); }, [session, fetchPastSnaps]);

  const handleImageUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setExtracting(true);
    setError('');
    const previews: string[] = [];
    const texts: string[] = [];

    for (const file of Array.from(files).slice(0, 3)) {
      // Show preview
      const reader = new FileReader();
      reader.onload = (e) => {
        previews.push(e.target?.result as string);
        setPreviewImages([...previews]);
      };
      reader.readAsDataURL(file);

      // Extract text via LLM
      try {
        const base64 = await fileToBase64(file);
        const res = await fetch('/api/snap/extract', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ image: base64, fileName: file.name }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data.text) texts.push(data.text);
        }
      } catch (err) {
        console.error('OCR extraction error:', err);
      }
    }

    if (texts.length > 0) {
      setSourceText(prev => prev ? prev + '\n\n' + texts.join('\n\n') : texts.join('\n\n'));
    } else {
      setError('Could not extract text from the image(s). Try taking a clearer photo.');
    }
    setExtracting(false);
  };

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  const handleSubmit = async () => {
    if (!sourceText.trim() || sourceText.trim().length < 20) {
      setError('Please provide at least a few sentences of text.');
      return;
    }
    setSubmitting(true);
    setError('');

    try {
      const res = await fetch('/api/snap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sourceText: sourceText.trim() }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Something went wrong');
        setSubmitting(false);
        return;
      }

      if (data.free) {
        // VIP/paid user — go straight to snap viewer
        router.push(`/snap/${data.snapId}`);
      } else if (data.checkoutUrl) {
        // Redirect to Stripe checkout
        window.location.href = data.checkoutUrl;
      }
    } catch (err) {
      setError('Failed to create snap. Please try again.');
      setSubmitting(false);
    }
  };

  if (status === 'loading') return null;

  return (
    <div className="min-h-screen bg-[#0a0a0f]">
      <Header />
      <div className="max-w-3xl mx-auto px-4 py-8">
        {/* Hero */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-10"
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-[#D4AF37]/10 border border-[#D4AF37]/30 rounded-full text-[#D4AF37] text-sm font-medium mb-4">
            <Camera className="w-4 h-4" />
            Snap-a-Page
          </div>
          <h1 className="text-3xl md:text-4xl font-bold text-white mb-3">
            See Any Book Page Come to Life
          </h1>
          <p className="text-gray-400 max-w-xl mx-auto">
            Snap a photo of a book page or paste the text — and watch it transform into a cinematic scene in seconds.
          </p>
          <div className="flex items-center justify-center gap-6 mt-4 text-sm text-gray-500">
            <span className="flex items-center gap-1"><Clock className="w-4 h-4" /> Available 72 hours</span>
            <span className="flex items-center gap-1"><Eye className="w-4 h-4" /> 10 views max</span>
            <span className="flex items-center gap-1"><Shield className="w-4 h-4" /> Stream only</span>
          </div>
        </motion.div>

        {/* Input Area */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-[#1a1a2e] border border-gray-800 rounded-2xl p-6 mb-6"
        >
          {/* Photo upload buttons */}
          <div className="flex gap-3 mb-4">
            <button
              onClick={() => cameraInputRef.current?.click()}
              disabled={extracting}
              className="flex-1 flex items-center justify-center gap-2 py-3 bg-[#D4AF37]/10 border-2 border-dashed border-[#D4AF37]/40 rounded-xl text-[#D4AF37] font-medium hover:bg-[#D4AF37]/20 transition"
            >
              <Camera className="w-5 h-5" />
              {extracting ? 'Reading...' : 'Take Photo'}
            </button>
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={extracting}
              className="flex-1 flex items-center justify-center gap-2 py-3 bg-white/5 border-2 border-dashed border-gray-600 rounded-xl text-gray-300 font-medium hover:bg-white/10 transition"
            >
              <Upload className="w-5 h-5" />
              Upload Image
            </button>
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={e => handleImageUpload(e.target.files)}
              multiple
            />
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,.heic,.heif"
              className="hidden"
              onChange={e => handleImageUpload(e.target.files)}
              multiple
            />
          </div>

          {/* Image previews */}
          <AnimatePresence>
            {previewImages.length > 0 && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="flex gap-2 mb-4 overflow-hidden"
              >
                {previewImages.map((src, i) => (
                  <div key={i} className="relative w-20 h-28 rounded-lg overflow-hidden border border-gray-700">
                    <img src={src} alt={`Page ${i + 1}`} className="w-full h-full object-cover" />
                    {extracting && (
                      <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                        <Loader2 className="w-5 h-5 text-[#D4AF37] animate-spin" />
                      </div>
                    )}
                  </div>
                ))}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Divider */}
          <div className="flex items-center gap-3 mb-4">
            <div className="flex-1 h-px bg-gray-700" />
            <span className="text-gray-500 text-sm">or paste text directly</span>
            <div className="flex-1 h-px bg-gray-700" />
          </div>

          {/* Text input */}
          <textarea
            value={sourceText}
            onChange={e => setSourceText(e.target.value)}
            placeholder="Paste text from a book page here..."
            rows={8}
            className="w-full px-4 py-3 bg-[#0a0a0f] border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-[#D4AF37] resize-none text-sm leading-relaxed"
          />

          <div className="flex items-center justify-between mt-3">
            <span className="text-xs text-gray-500">
              {sourceText.length > 0 ? `${sourceText.length} chars` : 'Max ~3 pages'}
            </span>
            {sourceText.length > 15000 && (
              <span className="text-xs text-red-400 flex items-center gap-1">
                <AlertCircle className="w-3 h-3" /> Too long — limit to ~3 pages
              </span>
            )}
          </div>
        </motion.div>

        {/* Error */}
        {error && (
          <div className="mb-4 px-4 py-3 bg-red-900/30 border border-red-800 rounded-xl text-red-300 text-sm flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            {error}
          </div>
        )}

        {/* Submit */}
        <motion.button
          onClick={handleSubmit}
          disabled={submitting || !sourceText.trim() || sourceText.length > 15000 || extracting}
          className="w-full py-4 bg-gradient-to-r from-[#D4AF37] to-[#E5C349] text-black rounded-xl font-bold text-lg flex items-center justify-center gap-3 hover:brightness-110 transition disabled:opacity-50 disabled:cursor-not-allowed"
          whileTap={{ scale: 0.98 }}
        >
          {submitting ? (
            <><Loader2 className="w-5 h-5 animate-spin" /> Creating Your Scene...</>
          ) : isFree ? (
            <><Sparkles className="w-5 h-5" /> Visualize This Page — $1.99</>
          ) : (
            <><Sparkles className="w-5 h-5" /> Visualize This Page — Free</>
          )}
        </motion.button>

        {isFree && (
          <p className="text-center text-xs text-gray-500 mt-2">
            One-time payment • No subscription required • Secure checkout via Stripe
          </p>
        )}

        {/* Past Snaps */}
        {pastSnaps.length > 0 && (
          <div className="mt-12">
            <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <Zap className="w-5 h-5 text-[#D4AF37]" />
              Your Snaps
            </h2>
            <div className="space-y-3">
              {pastSnaps.map(snap => (
                <div
                  key={snap.id}
                  onClick={() => snap.status === 'ready' && router.push(`/snap/${snap.id}`)}
                  className={`flex items-center gap-4 p-4 bg-[#1a1a2e] border border-gray-800 rounded-xl transition ${
                    snap.status === 'ready' ? 'cursor-pointer hover:border-[#D4AF37]/40' : ''
                  }`}
                >
                  <div className="w-12 h-12 rounded-lg bg-[#0a0a0f] flex items-center justify-center flex-shrink-0">
                    {snap.thumbnailUrl ? (
                      <img src={snap.thumbnailUrl} alt="" className="w-full h-full object-cover rounded-lg" />
                    ) : (
                      <FileText className="w-5 h-5 text-gray-600" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-white truncate">
                      {snap.sourceText.substring(0, 80)}...
                    </p>
                    <div className="flex items-center gap-3 mt-1 text-xs text-gray-500">
                      <span>{new Date(snap.createdAt).toLocaleDateString()}</span>
                      <span className={`px-1.5 py-0.5 rounded-full text-xs font-medium ${
                        snap.status === 'ready' ? 'bg-green-900/30 text-green-400' :
                        snap.status === 'processing' ? 'bg-blue-900/30 text-blue-400' :
                        snap.status === 'expired' ? 'bg-gray-800 text-gray-500' :
                        'bg-yellow-900/30 text-yellow-400'
                      }`}>
                        {snap.status === 'ready' ? 'Ready' : snap.status === 'processing' ? 'Creating...' : snap.status === 'expired' ? 'Expired' : 'Pending'}
                      </span>
                      {snap.status === 'ready' && (
                        <span>{snap.viewCount}/{snap.maxViews} views</span>
                      )}
                    </div>
                  </div>
                  {snap.status === 'ready' && (
                    <ChevronRight className="w-5 h-5 text-gray-500" />
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
