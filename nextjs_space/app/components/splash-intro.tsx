"use client";
import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

/**
 * Cinematic splash intro — plays the 10-second hummingbird video,
 * then auto-advances to the landing page.
 */
export function SplashIntro({ onComplete }: { onComplete: () => void }) {
  const [visible, setVisible] = useState(true);
  const videoRef = useRef<HTMLVideoElement>(null);

  const handleFinish = useCallback(() => {
    setVisible(false);
    onComplete();
  }, [onComplete]);

  /* When video ends, advance */
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    const onEnded = () => handleFinish();
    v.addEventListener('ended', onEnded);
    return () => v.removeEventListener('ended', onEnded);
  }, [handleFinish]);

  /* Safety fallback — auto-dismiss after 30s in case video stalls */
  useEffect(() => {
    const t = setTimeout(() => {
      if (visible) handleFinish();
    }, 30000);
    return () => clearTimeout(t);
  }, [visible, handleFinish]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-black overflow-hidden"
          exit={{ opacity: 0 }}
          transition={{ duration: 0.8 }}
        >
          {/* Video */}
          <video
            ref={videoRef}
            src="/intro-video.mp4"
            autoPlay
            muted
            playsInline
            className="w-full h-full object-contain"
            style={{ background: '#000' }}
          />

          {/* Skip button */}
          <motion.button
            className="absolute bottom-6 right-6 text-xs text-platinum-600 hover:text-white transition-colors font-formal tracking-wider uppercase z-50"
            onClick={handleFinish}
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