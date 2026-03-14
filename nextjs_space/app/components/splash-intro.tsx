"use client";
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Image from 'next/image';

export function SplashIntro({ onComplete }: { onComplete: () => void }) {
  const [phase, setPhase] = useState<'bird' | 'glow' | 'reveal' | 'done'>('bird');

  useEffect(() => {
    const t1 = setTimeout(() => setPhase('glow'), 1800);
    const t2 = setTimeout(() => setPhase('reveal'), 3200);
    const t3 = setTimeout(() => {
      setPhase('done');
      onComplete();
    }, 5000);
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
  }, [onComplete]);

  return (
    <AnimatePresence>
      {phase !== 'done' && (
        <motion.div
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#0a0a0a] overflow-hidden"
          exit={{ opacity: 0 }}
          transition={{ duration: 0.8 }}
        >
          {/* Ambient gold particles */}
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            {Array.from({ length: 30 }).map((_, i) => (
              <motion.div
                key={i}
                className="absolute w-1 h-1 rounded-full bg-[#D4AF37]"
                style={{
                  left: `${10 + (i * 37) % 80}%`,
                  top: `${5 + (i * 53) % 90}%`,
                }}
                initial={{ opacity: 0, scale: 0 }}
                animate={{
                  opacity: [0, 0.6, 0],
                  scale: [0, 1.5, 0],
                }}
                transition={{
                  duration: 3 + (i % 3),
                  delay: 0.5 + (i * 0.12),
                  repeat: 0,
                }}
              />
            ))}
          </div>

          {/* Radial glow behind the book */}
          <motion.div
            className="absolute w-[600px] h-[600px] rounded-full"
            style={{
              background: 'radial-gradient(circle, rgba(212,175,55,0.15) 0%, rgba(212,175,55,0.05) 40%, transparent 70%)',
            }}
            initial={{ opacity: 0, scale: 0.5 }}
            animate={phase === 'glow' || phase === 'reveal' ? { opacity: 1, scale: 1.2 } : { opacity: 0, scale: 0.5 }}
            transition={{ duration: 1.5, ease: 'easeOut' }}
          />

          {/* Hero illustration — hummingbird flying into book */}
          <motion.div
            className="relative w-[90vw] max-w-[700px] aspect-video"
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1.2, ease: 'easeOut' }}
          >
            <Image
              src="/hero-hummingbird.png"
              alt="A golden hummingbird flying into a glowing open book"
              fill
              className="object-contain"
              priority
              sizes="(max-width: 768px) 90vw, 700px"
            />

            {/* Animated gold trails behind the bird */}
            <motion.div
              className="absolute top-[15%] left-[20%] w-32 h-[2px]"
              style={{
                background: 'linear-gradient(90deg, transparent, rgba(212,175,55,0.6), transparent)',
              }}
              initial={{ opacity: 0, x: -50, rotate: -15 }}
              animate={{ opacity: [0, 0.8, 0], x: [  -50, 80], rotate: -15 }}
              transition={{ duration: 2, delay: 0.8, ease: 'easeOut' }}
            />
            <motion.div
              className="absolute top-[25%] left-[15%] w-24 h-[1.5px]"
              style={{
                background: 'linear-gradient(90deg, transparent, rgba(229,228,226,0.5), transparent)',
              }}
              initial={{ opacity: 0, x: -40, rotate: -10 }}
              animate={{ opacity: [0, 0.6, 0], x: [-40, 60], rotate: -10 }}
              transition={{ duration: 2.2, delay: 1.0, ease: 'easeOut' }}
            />
          </motion.div>

          {/* Brand text — reveals after glow */}
          <motion.div
            className="absolute bottom-[12%] flex flex-col items-center gap-4"
            initial={{ opacity: 0, y: 30 }}
            animate={phase === 'reveal' ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 1, ease: 'easeOut' }}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 relative">
                <Image
                  src="/hummingbird-logo.png"
                  alt="Semona's Dreams logo"
                  fill
                  className="object-contain drop-shadow-[0_0_10px_rgba(212,175,55,0.5)]"
                  sizes="40px"
                />
              </div>
              <span className="text-2xl md:text-3xl font-formal font-semibold text-white tracking-wide">
                Semona&apos;s Dreams
              </span>
            </div>
            <motion.p
              className="text-platinum-400 text-sm tracking-[0.15em] uppercase font-formal"
              initial={{ opacity: 0 }}
              animate={phase === 'reveal' ? { opacity: 0.7 } : {}}
              transition={{ duration: 1, delay: 0.4 }}
            >
              Where Stories Take Flight
            </motion.p>
          </motion.div>

          {/* Skip button */}
          <motion.button
            className="absolute bottom-6 right-6 text-xs text-platinum-600 hover:text-white transition-colors font-formal tracking-wider uppercase"
            onClick={() => { setPhase('done'); onComplete(); }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.5 }}
            transition={{ delay: 1.5 }}
            whileHover={{ opacity: 1 }}
          >
            Skip
          </motion.button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
