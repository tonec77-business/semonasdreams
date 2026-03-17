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
              <div className="relative w-[280px] h-[280px] sm:w-[360px] sm:h-[360px] z-10 mb-2">
                <Image
                  src="/hero-hummingbird.png"
                  alt="Golden hummingbird descending into a glowing open book"
                  fill
                  className="object-contain"
                  style={{
                    filter: 'drop-shadow(0 0 30px rgba(212,175,55,0.4)) drop-shadow(0 0 60px rgba(100,200,150,0.2))',
                    maskImage: 'radial-gradient(ellipse 80% 80% at center, black 50%, transparent 100%)',
                    WebkitMaskImage: 'radial-gradient(ellipse 80% 80% at center, black 50%, transparent 100%)',
                  }}
                  priority
                  sizes="360px"
                />
              </div>
              <span className="text-3xl md:text-4xl font-formal font-semibold text-white tracking-wide relative z-10">
                Semona&apos;s Dreams
              </span>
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