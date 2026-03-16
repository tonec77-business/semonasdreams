"use client";
import { useState, useEffect } from 'react';
import { X, Download, Smartphone, Zap, Bell, Wifi } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Image from 'next/image';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function InstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showBanner, setShowBanner] = useState(false);
  const [showBenefits, setShowBenefits] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);

  useEffect(() => {
    // Check if already installed
    if (typeof window !== 'undefined' && window.matchMedia('(display-mode: standalone)').matches) {
      setIsInstalled(true);
      return;
    }

    const dismissed = localStorage.getItem('pwa_install_dismissed');
    if (dismissed) {
      const dismissedDate = new Date(dismissed);
      const daysSince = (Date.now() - dismissedDate.getTime()) / (1000 * 60 * 60 * 24);
      if (daysSince < 7) return; // Don't show for 7 days after dismiss
    }

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      // Show banner after 10 seconds of usage
      setTimeout(() => setShowBanner(true), 10000);
    };

    window.addEventListener('beforeinstallprompt', handler);
    window.addEventListener('appinstalled', () => setIsInstalled(true));

    return () => {
      window.removeEventListener('beforeinstallprompt', handler);
    };
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setShowBanner(false);
    }
    setDeferredPrompt(null);
  };

  const handleDismiss = () => {
    setShowBanner(false);
    localStorage.setItem('pwa_install_dismissed', new Date().toISOString());
  };

  if (isInstalled || !showBanner) return null;

  const benefits = [
    { icon: Zap, title: 'Instant Access', desc: 'Launch directly from your home screen — no browser needed' },
    { icon: Bell, title: 'Chapter Drop Alerts', desc: 'Get notified when your favorite authors release new chapters' },
    { icon: Wifi, title: 'Faster Experience', desc: 'Cached resources mean quicker load times on every visit' },
    { icon: Smartphone, title: 'Full-Screen Mode', desc: 'Immersive cinematic viewing without browser bars' },
  ];

  return (
    <AnimatePresence>
      {showBanner && (
        <motion.div
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
          className="fixed bottom-4 left-4 right-4 md:left-auto md:right-6 md:w-[420px] z-[60] rounded-2xl bg-[#111111] border border-gold-400/30 shadow-2xl shadow-gold-400/10 overflow-hidden"
        >
          {/* Main banner */}
          <div className="p-5">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 relative flex-shrink-0 rounded-xl bg-gradient-to-br from-gold-400/20 to-gold-600/20 p-2">
                <Image src="/hummingbird-logo.png" alt="" fill className="object-contain p-1" sizes="48px" />
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="text-white font-semibold text-sm font-formal mb-1">Add Semona&apos;s Dreams to Your Device</h4>
                <p className="text-platinum-400 text-xs leading-relaxed">
                  Install for instant access, chapter drop notifications, and a full-screen cinematic experience.
                </p>
              </div>
              <button onClick={handleDismiss} className="text-platinum-500 hover:text-white transition p-1 -mt-1 -mr-1">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Expand benefits */}
            <AnimatePresence>
              {showBenefits && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden"
                >
                  <div className="grid grid-cols-2 gap-3 mt-4 pt-4 border-t border-white/5">
                    {benefits.map((b, i) => (
                      <div key={i} className="flex items-start gap-2">
                        <b.icon className="w-4 h-4 text-gold-400 flex-shrink-0 mt-0.5" />
                        <div>
                          <p className="text-white text-xs font-medium">{b.title}</p>
                          <p className="text-platinum-500 text-[10px] leading-tight">{b.desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="flex items-center gap-3 mt-4">
              <button
                onClick={handleInstall}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-gradient-to-r from-gold-400 to-gold-500 text-black font-semibold text-sm hover:shadow-lg hover:shadow-gold-400/20 transition-all"
              >
                <Download className="w-4 h-4" /> Install App
              </button>
              <button
                onClick={() => setShowBenefits(!showBenefits)}
                className="px-3 py-2.5 rounded-lg border border-white/10 text-platinum-400 text-xs hover:bg-white/5 transition-all"
              >
                {showBenefits ? 'Less' : 'Why?'}
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
