'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Heart, Home } from 'lucide-react';
import { motion } from 'framer-motion';

function ThankYouInner() {
  const searchParams = useSearchParams();
  const amount = searchParams.get('amount');

  return (
    <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-md w-full text-center"
      >
        <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-10">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', delay: 0.2 }}
            className="w-20 h-20 relative mx-auto mb-6"
          >
            <Image src="/hummingbird-logo.png" alt="Semona's Dreams" fill className="object-contain drop-shadow-[0_0_12px_rgba(212,175,55,0.5)]" sizes="80px" />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <Heart size={32} className="text-[#D4AF37] fill-[#D4AF37] mx-auto mb-4" />
            <h3 className="text-2xl font-bold text-white font-formal mb-3">
              Thank You!
            </h3>
            <p className="text-platinum-400 text-sm leading-relaxed mb-2">
              {amount
                ? `Your generous $${amount} donation means the world to us.`
                : 'Your generous donation means the world to us.'}
            </p>
            <p className="text-platinum-500 text-xs leading-relaxed mb-8">
              You&apos;re helping us bring more stories to life. Every dreamer matters.
            </p>
          </motion.div>

          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-semibold text-black bg-gradient-to-r from-[#D4AF37] to-[#F4D03F] hover:from-[#e5c349] hover:to-[#f7dc5e] transition-all shadow-[0_0_20px_rgba(212,175,55,0.2)]"
          >
            <Home size={16} />
            Back to Dashboard
          </Link>
        </div>
      </motion.div>
    </div>
  );
}

export default function ThankYouContent() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <div className="text-platinum-400 animate-pulse">Loading...</div>
      </div>
    }>
      <ThankYouInner />
    </Suspense>
  );
}
