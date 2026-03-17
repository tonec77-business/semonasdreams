"use client";
import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Image from 'next/image';

export function SplashIntro({ onComplete }: { onComplete: () => void }) {
  const [phase, setPhase] = useState<'video' | 'brand' | 'done'>('video');
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    // Fallback timer — if video doesn't load or play, auto-advance after 7s
    const fallback = setTimeout(() => {
      if (phase !== 'done') {
        setPhase('done');
        onComplete();
      }
    }, 8000);
    return () => clearTimeout(fallback);
  }, [onComplete, phase]);

  const handleVideoEnd = () => {
    setPhase('brand');
    // Show brand text briefly, then complete
    setTimeout(() => {
      setPhase('done');
      onComplete();
    }, 2000);
  };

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
          {/* Video phase */}
          {phase === 'video' && (
            <motion.div
              className="absolute inset-0 flex items-center justify-center"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5 }}
            >
              <video
                ref={videoRef}
                className="w-full h-full object-cover"
                autoPlay
                muted
                playsInline
                onEnded={handleVideoEnd}
                onError={() => handleVideoEnd()}
                style={{ maxWidth: '100vw', maxHeight: '100vh' }}
              >
                <source src="/intro-video.mp4" type="video/mp4" />
              </video>

              {/* Vignette overlay for cinematic feel */}
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background: 'radial-gradient(ellipse at center, transparent 50%, rgba(10,10,10,0.6) 100%)',
                }}
              />

              {/* Rainbow hummingbird overlay — rises gently during video */}
              <motion.div
                className="absolute w-[160px] h-[160px] sm:w-[220px] sm:h-[220px] pointer-events-none"
                style={{ right: '10%', bottom: '15%' }}
                initial={{ opacity: 0, y: 40, scale: 0.8 }}
                animate={{ opacity: 0.9, y: -20, scale: 1 }}
                transition={{ duration: 3, delay: 1, ease: 'easeOut' }}
              >
                <Image
                  src="/hero-hummingbird.png"
                  alt="Rainbow hummingbird"
                  fill
                  className="object-contain"
                  style={{
                    filter: 'drop-shadow(0 0 30px rgba(212,175,55,0.4)) drop-shadow(0 0 60px rgba(100,200,150,0.2))',
                  }}
                  priority
                  sizes="220px"
                />
              </motion.div>
            </motion.div>
          )}

          {/* Brand reveal phase — after video */}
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