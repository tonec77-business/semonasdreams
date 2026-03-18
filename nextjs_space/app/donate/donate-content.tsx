'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Heart, Sparkles, ArrowLeft } from 'lucide-react';
import { motion } from 'framer-motion';

const PRESET_AMOUNTS = [5, 10, 25, 50];

export default function DonateContent() {
  const [amount, setAmount] = useState<number | ''>('');
  const [customAmount, setCustomAmount] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const selectedAmount = amount || (customAmount ? Number(customAmount) : 0);

  const handleDonate = async () => {
    if (!selectedAmount || selectedAmount < 1) {
      setError('Please select or enter an amount of at least $1');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/stripe/donate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: selectedAmount }),
      });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        setError(data.error || 'Something went wrong');
      }
    } catch {
      setError('Failed to process donation');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full"
      >
        <Link href="/" className="inline-flex items-center gap-2 text-platinum-400 hover:text-white transition-colors mb-8 text-sm">
          <ArrowLeft size={16} />
          Back to home
        </Link>

        <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-8">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="w-16 h-16 relative mx-auto mb-4">
              <Image src="/hummingbird-logo.png" alt="Semona's Dreams" fill className="object-contain drop-shadow-[0_0_8px_rgba(212,175,55,0.4)]" sizes="64px" />
            </div>
            <h3 className="text-2xl font-bold text-white font-formal mb-2">
              Support Semona&apos;s Dreams
            </h3>
            <p className="text-platinum-400 text-sm leading-relaxed">
              Help us keep bringing books to life through cinematic AI. Every dollar fuels the magic.
            </p>
          </div>

          {/* Preset amounts */}
          <div className="grid grid-cols-4 gap-3 mb-4">
            {PRESET_AMOUNTS.map((preset) => (
              <button
                key={preset}
                onClick={() => { setAmount(preset); setCustomAmount(''); }}
                className={`py-3 rounded-xl text-sm font-semibold transition-all border ${
                  amount === preset
                    ? 'bg-gradient-to-r from-[#D4AF37] to-[#F4D03F] text-black border-[#D4AF37] shadow-[0_0_12px_rgba(212,175,55,0.3)]'
                    : 'bg-white/5 text-white border-white/10 hover:border-[#D4AF37]/50 hover:bg-white/10'
                }`}
              >
                ${preset}
              </button>
            ))}
          </div>

          {/* Custom amount */}
          <div className="mb-6">
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-platinum-400 text-lg">$</span>
              <input
                type="number"
                min="1"
                max="500"
                placeholder="Custom amount"
                value={customAmount}
                onChange={(e) => {
                  setCustomAmount(e.target.value);
                  setAmount('');
                }}
                className="w-full bg-white/5 border border-white/10 rounded-xl py-3 pl-8 pr-4 text-white placeholder:text-platinum-600 focus:outline-none focus:border-[#D4AF37]/50 focus:ring-1 focus:ring-[#D4AF37]/20 transition-all"
              />
            </div>
          </div>

          {error && (
            <p className="text-red-400 text-sm mb-4 text-center">{error}</p>
          )}

          {/* Donate button */}
          <button
            onClick={handleDonate}
            disabled={loading || !selectedAmount}
            className="w-full py-4 rounded-xl font-semibold text-black bg-gradient-to-r from-[#D4AF37] to-[#F4D03F] hover:from-[#e5c349] hover:to-[#f7dc5e] disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-[0_0_20px_rgba(212,175,55,0.2)] hover:shadow-[0_0_30px_rgba(212,175,55,0.4)] flex items-center justify-center gap-2"
          >
            {loading ? (
              <span className="animate-pulse">Processing...</span>
            ) : (
              <>
                <Heart size={18} className="fill-current" />
                Donate {selectedAmount ? `$${selectedAmount}` : ''}
              </>
            )}
          </button>

          <p className="text-platinum-600 text-xs text-center mt-4">
            Processed securely via Stripe. One-time payment.
          </p>

          {/* Why donate */}
          <div className="mt-8 pt-6 border-t border-white/5">
            <div className="flex items-center gap-2 mb-3">
              <Sparkles size={14} className="text-[#D4AF37]" />
              <span className="text-sm font-semibold text-white">Where your donation goes</span>
            </div>
            <ul className="space-y-2 text-xs text-platinum-400">
              <li className="flex items-start gap-2">
                <span className="text-[#D4AF37] mt-0.5">•</span>
                AI infrastructure &amp; model costs for video generation
              </li>
              <li className="flex items-start gap-2">
                <span className="text-[#D4AF37] mt-0.5">•</span>
                Building new features &amp; improving quality
              </li>
              <li className="flex items-start gap-2">
                <span className="text-[#D4AF37] mt-0.5">•</span>
                Keeping the Site Library free for classic literature lovers
              </li>
            </ul>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
