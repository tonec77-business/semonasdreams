"use client";
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Image from 'next/image';

export function SplashIntro({ onComplete }: { onComplete: () => void }) {
  const [phase, setPhase] = useState<'bird' | 'brand' | 'done'>('bird');

  useEffect(() => {
    // Bird flies up for ~3s, then brand reveal for ~2s
    const birdTimer = setTimeout(() => setPhase('brand'), 3200);
    const brandTimer = setTimeout(() => {
      setPhase('done');
      onComplete();
    }, 5500);
    return () => { clearTimeout(birdTimer); clearTimeout(brandTimer); };
  }, [onComplete]);

  const handleSkip = () => {
    setPhase('done');
    onComplete();
  };

  return (
    <AnimatePresence>
      {phase !== 'done' && (
        <motion.div
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#0a0a0a] overflow-hidden"
          exit={{ opacity: 0 }}
          transition={{ duration: 0.8 }}
        >
          {/* Bird flight phase — rainbow hummingbird rises from bottom */}
          {phase === 'bird' && (
            <>
              {/* Radial glow that follows the bird upward */}
              <motion.div
                className="absolute w-[600px] h-[600px] rounded-full pointer-events-none"
                style={{ background: 'radial-gradient(circle, rgba(212,175,55,0.15) 0%, rgba(100,200,150,0.05) 40%, transparent 70%)' }}
                initial={{ y: 200, opacity: 0 }}
                animate={{ y: -50, opacity: 1 }}
                transition={{ duration: 3, ease: 'easeOut' }}
              />

              {/* The hero hummingbird — same rainbow bird from landing page */}
              <motion.div
                className="relative w-[280px] h-[280px] sm:w-[360px] sm:h-[360px]"
                initial={{ y: 300, opacity: 0, scale: 0.6, rotate: 10 }}
                animate={{ y: -20, opacity: 1, scale: 1, rotate: 0 }}
                transition={{ duration: 2.8, ease: [0.22, 1, 0.36, 1] }}
              >
                <Image
                  src="/hero-hummingbird.png"
                  alt="Rainbow hummingbird ascending from a glowing book"
                  fill
                  className="object-contain"
                  style={{
                    filter: 'drop-shadow(0 0 40px rgba(212,175,55,0.5)) drop-shadow(0 0 80px rgba(100,200,150,0.3))',
                  }}
                  priority
                  sizes="360px"
                />
              </motion.div>

              {/* Rising gold sparkle trails */}
              {Array.from({ length: 30 }).map((_, i) => (
                <motion.div
                  key={i}
                  className="absolute rounded-full"
                  style={{
                    width: 2 + (i % 4),
                    height: 2 + (i % 4),
                    left: `${30 + (i * 37) % 40}%`,
                    background: i % 3 === 0 ? '#D4AF37' : i % 3 === 1 ? '#7dd3fc' : '#86efac',
                  }}
                  initial={{ y: 400, opacity: 0 }}
                  animate={{ y: -200, opacity: [0, 0.8, 0] }}
                  transition={{
                    duration: 2 + (i % 3) * 0.5,
                    delay: 0.2 + (i * 0.08),
                    ease: 'easeOut',
                  }}
                />
              ))}
            </>
          )}

          {/* Brand reveal phase */}
          {phase === 'brand' && (
            <motion.div
              className="flex flex-col items-center gap-5"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.8, ease: 'easeOut' }}
            >
              <div
                className="absolute w-[500px] h-[500px] rounded-full"
                style={{ background: 'radial-gradient(circle, rgba(212,175,55,0.12) 0%, transparent 70%)' }}
              />
              <div className="flex items-center gap-3 relative z-10">
                <div className="w-12 h-12 relative">
                  <Image
                    src="/hummingbird-logo.png"
                    alt="Semona's Dreams logo"
                    fill
                    className="object-contain drop-shadow-[0_0_12px_rgba(212,175,55,0.6)]"
                    sizes="48px"
                  />
                </div>
                <span className="text-3xl md:text-4xl font-formal font-semibold text-white tracking-wide">
                  Semona&apos;s Dreams
                </span>
              </div>
              <motion.p
                className="text-platinum-400 text-sm tracking-[0.2em] uppercase font-formal relative z-10"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 0.7, y: 0 }}
                transition={{ duration: 0.8, delay: 0.3 }}
              >
                Where Stories Take Flight
              </motion.p>
            </motion.div>
          )}

          {/* Skip button */}
          <motion.button
            className="absolute bottom-6 right-6 text-xs text-platinum-600 hover:text-white transition-colors font-formal tracking-wider uppercase z-50"
            onClick={handleSkip}
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.5 }}
            transition={{ delay: 1 }}
            whileHover={{ opacity: 1 }}
          >
            Skip
          </motion.button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
