"use client";
import { useEffect, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Share2, Twitter, Facebook, Link2, Copy, Check, Sparkles, X, Play, ExternalLink } from 'lucide-react';
import confetti from 'canvas-confetti';

interface VideoCelebrationProps {
  show: boolean;
  onClose: () => void;
  projectTitle: string;
  bookTitle: string;
  bookAuthor: string;
  projectId: string;
  videoUrl?: string;
}

export function VideoCelebration({ show, onClose, projectTitle, bookTitle, bookAuthor, projectId, videoUrl }: VideoCelebrationProps) {
  const [copied, setCopied] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const fireConfetti = useCallback(() => {
    // Gold confetti burst from both sides
    const colors = ['#D4AF37', '#FFD700', '#B8860B', '#FFFFFF', '#FFA500'];
    
    // Left burst
    confetti({
      particleCount: 80,
      spread: 70,
      origin: { x: 0.1, y: 0.6 },
      colors,
      angle: 60,
      gravity: 0.8,
      ticks: 300,
    });
    // Right burst
    confetti({
      particleCount: 80,
      spread: 70,
      origin: { x: 0.9, y: 0.6 },
      colors,
      angle: 120,
      gravity: 0.8,
      ticks: 300,
    });
    // Center shower
    setTimeout(() => {
      confetti({
        particleCount: 120,
        spread: 100,
        origin: { x: 0.5, y: 0.3 },
        colors,
        gravity: 1,
        ticks: 400,
        scalar: 1.2,
      });
    }, 300);
    // Star shapes
    setTimeout(() => {
      confetti({
        particleCount: 40,
        spread: 160,
        origin: { x: 0.5, y: 0.5 },
        colors: ['#D4AF37', '#FFD700'],
        shapes: ['star'],
        scalar: 2,
        gravity: 0.5,
        ticks: 500,
      });
    }, 600);
  }, []);

  useEffect(() => {
    if (show && mounted) {
      fireConfetti();
    }
  }, [show, mounted, fireConfetti]);

  const shareUrl = typeof window !== 'undefined' ? `${window.location.origin}/showcase` : '';
  const shareText = `I just turned "${bookTitle}" by ${bookAuthor} into a cinematic AI movie with @SemonasDreams! ✨🎬`;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: projectTitle, text: shareText, url: shareUrl });
      } catch {}
    }
  };

  if (!mounted) return null;

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] flex items-center justify-center p-4"
          onClick={onClose}
        >
          {/* Backdrop */}
          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" />
          
          {/* Modal */}
          <motion.div
            initial={{ scale: 0.8, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 10 }}
            transition={{ type: 'spring', damping: 20, stiffness: 300 }}
            onClick={e => e.stopPropagation()}
            className="relative w-full max-w-md bg-[#111111] border border-gold-400/30 rounded-2xl overflow-hidden shadow-2xl shadow-gold-400/10"
          >
            {/* Close button */}
            <button onClick={onClose} className="absolute top-4 right-4 z-10 text-platinum-500 hover:text-white transition p-1">
              <X className="w-5 h-5" />
            </button>

            {/* Header gradient */}
            <div className="bg-gradient-to-br from-gold-400/20 via-amber-500/10 to-transparent p-8 pb-6 text-center">
              <motion.div
                animate={{ rotate: [0, -10, 10, -5, 5, 0], scale: [1, 1.2, 1] }}
                transition={{ duration: 1.5, ease: 'easeInOut' }}
                className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-gradient-to-br from-gold-400 to-gold-600 mb-4"
              >
                <Sparkles className="w-10 h-10 text-black" />
              </motion.div>
              <motion.h2
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="text-2xl font-bold text-white mb-2"
              >
                Your Movie is Ready! 🎬
              </motion.h2>
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.5 }}
                className="text-platinum-400 text-sm"
              >
                &ldquo;{bookTitle}&rdquo; has been transformed into a cinematic experience
              </motion.p>
            </div>

            {/* Actions */}
            <div className="p-6 space-y-4">
              {/* Watch button */}
              {videoUrl && (
                <button
                  onClick={onClose}
                  className="w-full flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-white text-black font-semibold hover:bg-platinum-100 transition-all"
                >
                  <Play className="w-5 h-5" /> Watch Your Movie
                </button>
              )}

              {/* Share section */}
              <div className="pt-2">
                <p className="text-xs text-platinum-500 uppercase tracking-wider mb-3 text-center">Share your creation</p>
                <div className="grid grid-cols-4 gap-2">
                  <a
                    href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-white/5 hover:bg-[#1DA1F2]/20 border border-white/5 hover:border-[#1DA1F2]/30 transition-all group"
                  >
                    <Twitter className="w-5 h-5 text-platinum-400 group-hover:text-[#1DA1F2]" />
                    <span className="text-[10px] text-platinum-500">Twitter</span>
                  </a>
                  <a
                    href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-white/5 hover:bg-[#4267B2]/20 border border-white/5 hover:border-[#4267B2]/30 transition-all group"
                  >
                    <Facebook className="w-5 h-5 text-platinum-400 group-hover:text-[#4267B2]" />
                    <span className="text-[10px] text-platinum-500">Facebook</span>
                  </a>
                  <button
                    onClick={handleCopyLink}
                    className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-white/5 hover:bg-gold-400/20 border border-white/5 hover:border-gold-400/30 transition-all group"
                  >
                    {copied ? <Check className="w-5 h-5 text-green-400" /> : <Copy className="w-5 h-5 text-platinum-400 group-hover:text-gold-400" />}
                    <span className="text-[10px] text-platinum-500">{copied ? 'Copied!' : 'Copy'}</span>
                  </button>
                  {'share' in (typeof navigator !== 'undefined' ? navigator : {}) ? (
                    <button
                      onClick={handleNativeShare}
                      className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-white/5 hover:bg-purple-500/20 border border-white/5 hover:border-purple-500/30 transition-all group"
                    >
                      <Share2 className="w-5 h-5 text-platinum-400 group-hover:text-purple-400" />
                      <span className="text-[10px] text-platinum-500">More</span>
                    </button>
                  ) : (
                    <a
                      href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-white/5 hover:bg-[#0077B5]/20 border border-white/5 hover:border-[#0077B5]/30 transition-all group"
                    >
                      <ExternalLink className="w-5 h-5 text-platinum-400 group-hover:text-[#0077B5]" />
                      <span className="text-[10px] text-platinum-500">LinkedIn</span>
                    </a>
                  )}
                </div>
              </div>

              {/* Skip */}
              <button onClick={onClose} className="w-full text-center text-sm text-platinum-600 hover:text-platinum-400 transition py-1">
                Continue to project →
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
