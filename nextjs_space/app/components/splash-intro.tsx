"use client";
import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Image from 'next/image';

/**
 * Cinematic splash intro using the same hero-hummingbird image
 * as the landing page, animated with framer-motion.
 */
export function SplashIntro({ onComplete }: { onComplete: () => void }) {
  const [phase, setPhase] = useState<'bird' | 'brand' | 'done'>('bird');

  const handleSkip = useCallback(() => {
    setPhase('done');
    onComplete();
  }, [onComplete]);

  /* Auto-advance: bird 4s → brand 2.2s → done */
  useEffect(() => {
    if (phase === 'bird') {
      const t = setTimeout(() => setPhase('brand'), 4000);
      return () => clearTimeout(t);
    }
    if (phase === 'brand') {
      const t = setTimeout(() => {
        setPhase('done');
        onComplete();
      }, 2200);
      return () => clearTimeout(t);
    }
  }, [phase, onComplete]);

  /* Safety fallback */
  useEffect(() => {
    const t = setTimeout(() => {
      if (phase !== 'done') {
        setPhase('done');
        onComplete();
      }
    }, 8000);
    return () => clearTimeout(t);
  }, [onComplete, phase]);

  return (
    <AnimatePresence>
      {phase !== 'done' && (
        <motion.div
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#0a0a0a] overflow-hidden"
          exit={{ opacity: 0 }}
          transition={{ duration: 0.8 }}
        >
          {/* Ambient gold glow */}
          <motion.div
            className="absolute w-[600px] h-[600px] rounded-full pointer-events-none"
            style={{ background: 'radial-gradient(circle, rgba(212,175,55,0.10) 0%, transparent 70%)' }}
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1.2 }}
            transition={{ duration: 3, ease: 'easeOut' }}
          />

          {/* Floating particles */}
          {Array.from({ length: 18 }).map((_, i) => (
            <motion.div
              key={i}
              className="absolute rounded-full pointer-events-none"
              style={{
                width: 2 + Math.random() * 4,
                height: 2 + Math.random() * 4,
                background: `rgba(212,175,55,${0.15 + Math.random() * 0.35})`,
                left: `${10 + Math.random() * 80}%`,
                top: `${20 + Math.random() * 60}%`,
              }}
              initial={{ opacity: 0, y: 30 }}
              animate={{
                opacity: [0, 0.8, 0],
                y: [30, -40 - Math.random() * 60],
              }}
              transition={{
                duration: 2.5 + Math.random() * 2,
                delay: 0.5 + Math.random() * 2,
                repeat: Infinity,
                repeatDelay: Math.random() * 1.5,
                ease: 'easeOut',
              }}
            />
          ))}

          {/* ── Bird Phase ── */}
          {phase === 'bird' && (
            <motion.div
              className="relative z-10 flex flex-col items-center"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6 }}
            >
              {/* Hero hummingbird — same image as landing page */}
              <motion.div
                className="relative w-[320px] h-[320px] sm:w-[440px] sm:h-[440px]"
                initial={{ opacity: 0, y: 80, scale: 0.7 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 1.8, ease: [0.22, 1, 0.36, 1] }}
              >
                <Image
                  src="/hero-hummingbird.png"
                  alt="Golden hummingbird descending into a glowing open book"
                  fill
                  className="object-contain"
                  style={{
                    filter: 'drop-shadow(0 0 40px rgba(212,175,55,0.5)) drop-shadow(0 0 80px rgba(100,200,150,0.2))',
                  }}
                  priority
                  sizes="440px"
                />
                {/* Breathing glow beneath */}
                <motion.div
                  className="absolute -bottom-6 left-1/2 -translate-x-1/2 w-[70%] h-20 rounded-full"
                  style={{ background: 'radial-gradient(ellipse, rgba(212,175,55,0.25) 0%, transparent 70%)' }}
                  animate={{ opacity: [0.3, 0.7, 0.3] }}
                  transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
                />
              </motion.div>

              {/* Tagline fades in below the bird */}
              <motion.p
                className="text-platinum-400 text-sm tracking-[0.25em] uppercase font-formal mt-8"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 0.6, y: 0 }}
                transition={{ duration: 0.8, delay: 1.6 }}
              >
                Where Stories Take Flight
              </motion.p>
            </motion.div>
          )}

          {/* ── Brand Phase ── */}
          {phase === 'brand' && (
            <motion.div
              className="flex flex-col items-center gap-4 z-10"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.8, ease: 'easeOut' }}
            >
              {/* Smaller bird + brand name together */}
              <motion.div
                className="relative w-[180px] h-[180px] sm:w-[220px] sm:h-[220px]"
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
              >
                <Image
                  src="/hero-hummingbird.png"
                  alt="Golden hummingbird"
                  fill
                  className="object-contain"
                  style={{
                    filter: 'drop-shadow(0 0 20px rgba(212,175,55,0.4))',
                    maskImage: 'radial-gradient(ellipse 85% 85% at center, black 50%, transparent 100%)',
                    WebkitMaskImage: 'radial-gradient(ellipse 85% 85% at center, black 50%, transparent 100%)',
                  }}
                  sizes="220px"
                />
              </motion.div>
              <motion.span
                className="text-3xl md:text-4xl font-formal font-semibold text-white tracking-wide"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.2 }}
              >
                Semona&apos;s Dreams
              </motion.span>
              <motion.p
                className="text-platinum-400 text-sm tracking-[0.2em] uppercase font-formal"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 0.7, y: 0 }}
                transition={{ duration: 0.6, delay: 0.4 }}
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