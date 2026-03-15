"use client";
import { useState } from 'react';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { Check, Sparkles, Crown, Zap, Star, Loader2 } from 'lucide-react';
import { CloudBackground } from '../components/cloud-background';
import { HummingbirdBackground } from '../components/hummingbird-bg';

const tiers = [
  {
    id: 'dreamer',
    name: 'Dreamer',
    price: 'Free',
    period: '',
    description: 'Perfect for exploring the magic',
    icon: Star,
    features: [
      '1 project per month',
      '720p video output',
      'Watermarked videos',
      '3 voice styles',
      'Up to 10 scenes per project',
      'Community support',
    ],
    cta: 'Start Dreaming',
    popular: false,
    gradient: 'from-white/10 to-white/5',
    borderColor: 'border-white/10',
  },
  {
    id: 'storyteller',
    name: 'Storyteller',
    price: '$9.99',
    period: '/mo',
    description: 'For passionate readers & creators',
    icon: Sparkles,
    features: [
      '5 projects per month',
      '1080p HD output',
      'No watermark',
      'All voice styles',
      'Up to 15 scenes per project',
      'Download & share videos',
      'Priority processing',
    ],
    cta: 'Become a Storyteller',
    popular: true,
    gradient: 'from-[#D4AF37]/20 to-[#D4AF37]/5',
    borderColor: 'border-[#D4AF37]/40',
  },
  {
    id: 'visionary',
    name: 'Visionary',
    price: '$24.99',
    period: '/mo',
    description: 'For serious creators & educators',
    icon: Crown,
    features: [
      '20 projects per month',
      '1080p HD output',
      'All Storyteller features',
      'Up to 20 scenes per project',
      'Custom voice tones',
      'Commercial usage rights',
      'Early access to new features',
    ],
    cta: 'Unlock Your Vision',
    popular: false,
    gradient: 'from-purple-500/15 to-purple-500/5',
    borderColor: 'border-purple-400/30',
  },
  {
    id: 'studio',
    name: 'Studio',
    price: '$49.99',
    period: '/mo',
    description: 'For professionals & publishers',
    icon: Zap,
    features: [
      'Unlimited projects',
      '4K output (when available)',
      'All Visionary features',
      'API access',
      'Bulk processing',
      'White-label exports',
      'Dedicated support',
    ],
    cta: 'Go Studio',
    popular: false,
    gradient: 'from-emerald-500/15 to-emerald-500/5',
    borderColor: 'border-emerald-400/30',
  },
];

const creditPacks = [
  { id: 'pack_5', credits: 5, price: '$7.99', perCredit: '$1.60' },
  { id: 'pack_15', credits: 15, price: '$19.99', perCredit: '$1.33', popular: true },
  { id: 'pack_50', credits: 50, price: '$49.99', perCredit: '$1.00' },
];

export function PricingContent() {
  const { data: session } = useSession() || {};
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);
  const [loadingCredits, setLoadingCredits] = useState<string | null>(null);

  const handleSubscribe = async (planId: string) => {
    if (planId === 'dreamer') {
      window.location.href = '/signup';
      return;
    }

    if (!session) {
      window.location.href = '/signup';
      return;
    }

    setLoadingPlan(planId);
    try {
      const res = await fetch('/api/stripe/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planId }),
      });

      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        console.error('No checkout URL returned');
        alert('Failed to start checkout. Please try again.');
      }
    } catch (error) {
      console.error('Checkout error:', error);
      alert('Failed to start checkout. Please try again.');
    } finally {
      setLoadingPlan(null);
    }
  };

  const handleBuyCredits = async (packId: string) => {
    if (!session) {
      window.location.href = '/signup';
      return;
    }

    setLoadingCredits(packId);
    try {
      const res = await fetch('/api/stripe/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ creditPack: packId }),
      });

      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        console.error('No checkout URL returned');
        alert('Failed to start checkout. Please try again.');
      }
    } catch (error) {
      console.error('Checkout error:', error);
      alert('Failed to start checkout. Please try again.');
    } finally {
      setLoadingCredits(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] relative overflow-hidden">
      <CloudBackground />
      <HummingbirdBackground variant="dark" />
      <div className="relative z-10">
        {/* Header */}
        <header className="sticky top-0 z-50 bg-[#0a0a0a]/90 backdrop-blur-xl border-b border-white/5">
          <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="w-9 h-9 relative flex-shrink-0">
                <Image src="/hummingbird-logo.png" alt="Semona's Dreams hummingbird logo" fill className="object-contain drop-shadow-[0_0_6px_rgba(212,175,55,0.4)]" sizes="36px" />
              </div>
              <span className="text-xl font-semibold text-white tracking-wide font-formal">Semona&apos;s Dreams</span>
            </Link>
            <div className="flex items-center gap-4">
              <Link href="/for-authors" className="text-sm font-formal font-medium text-[#D4AF37] hover:text-[#E8CC5A] transition-colors">For Authors</Link>
              {session ? (
                <Link href="/dashboard" className="px-5 py-2 rounded-lg text-sm font-formal font-medium border border-white/20 text-white hover:bg-white hover:text-black transition-all">Dashboard</Link>
              ) : (
                <Link href="/signup" className="px-5 py-2 rounded-lg text-sm font-formal font-medium border border-white/20 text-white hover:bg-white hover:text-black transition-all">Get Started</Link>
              )}
            </div>
          </div>
        </header>

        {/* Hero */}
        <section className="pt-20 pb-8 px-4">
          <div className="max-w-4xl mx-auto text-center">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
              <span className="inline-block px-4 py-1.5 rounded-full text-xs font-medium bg-[#D4AF37]/10 text-[#D4AF37] border border-[#D4AF37]/20 mb-6">
                Simple, Transparent Pricing
              </span>
              <h1 className="text-4xl md:text-5xl font-formal font-bold text-white mb-4">
                Bring Your Stories to <span className="gradient-text">Life</span>
              </h1>
              <p className="text-lg text-[#E5E4E2]/70 max-w-2xl mx-auto">
                Choose the plan that fits your creative journey. Start free, upgrade when you&apos;re ready.
              </p>
            </motion.div>
          </div>
        </section>

        {/* Pricing Tiers */}
        <section className="pb-16 px-4">
          <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {tiers.map((tier, i) => {
              const Icon = tier.icon;
              const isLoading = loadingPlan === tier.id;
              return (
                <motion.div
                  key={tier.name}
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: i * 0.1 }}
                  className={`relative rounded-2xl bg-gradient-to-b ${tier.gradient} border ${tier.borderColor} p-6 flex flex-col backdrop-blur-sm ${tier.popular ? 'ring-1 ring-[#D4AF37]/50' : ''}`}
                >
                  {tier.popular && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full bg-[#D4AF37] text-black text-xs font-bold">
                      Most Popular
                    </div>
                  )}
                  <div className="flex items-center gap-2 mb-4">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${tier.popular ? 'bg-[#D4AF37]/20' : 'bg-white/5'}`}>
                      <Icon className={`w-5 h-5 ${tier.popular ? 'text-[#D4AF37]' : 'text-[#E5E4E2]'}`} />
                    </div>
                    <h3 className="text-lg font-formal font-semibold text-white">{tier.name}</h3>
                  </div>
                  <div className="mb-2">
                    <span className="text-3xl font-bold text-white">{tier.price}</span>
                    {tier.period && <span className="text-sm text-[#E5E4E2]/60">{tier.period}</span>}
                  </div>
                  <p className="text-sm text-[#E5E4E2]/50 mb-6">{tier.description}</p>
                  <ul className="space-y-3 mb-8 flex-1">
                    {tier.features.map((f) => (
                      <li key={f} className="flex items-start gap-2 text-sm text-[#E5E4E2]/80">
                        <Check className={`w-4 h-4 mt-0.5 flex-shrink-0 ${tier.popular ? 'text-[#D4AF37]' : 'text-[#E5E4E2]/40'}`} />
                        {f}
                      </li>
                    ))}
                  </ul>
                  <button
                    onClick={() => handleSubscribe(tier.id)}
                    disabled={isLoading}
                    className={`w-full py-3 rounded-xl text-center text-sm font-formal font-semibold transition-all flex items-center justify-center gap-2 disabled:opacity-70 ${tier.popular
                      ? 'bg-[#D4AF37] text-black hover:bg-[#E8CC5A]'
                      : 'border border-white/20 text-white hover:bg-white/10'
                    }`}
                  >
                    {isLoading ? (
                      <><Loader2 className="w-4 h-4 animate-spin" /> Processing...</>
                    ) : (
                      tier.cta
                    )}
                  </button>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* Credit Packs */}
        <section className="pb-16 px-4">
          <div className="max-w-3xl mx-auto">
            <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-center mb-10">
              <h2 className="text-2xl font-formal font-bold text-white mb-2">Or Buy Credit Packs</h2>
              <p className="text-sm text-[#E5E4E2]/60">No subscription needed — pay for what you use</p>
            </motion.div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {creditPacks.map((pack, i) => {
                const isLoading = loadingCredits === pack.id;
                return (
                  <motion.div
                    key={pack.credits}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.1 }}
                    className={`rounded-xl border p-6 text-center backdrop-blur-sm ${pack.popular
                      ? 'border-[#D4AF37]/40 bg-[#D4AF37]/5'
                      : 'border-white/10 bg-white/[0.02]'
                    }`}
                  >
                    <div className="text-3xl font-bold text-white mb-1">{pack.credits}</div>
                    <div className="text-xs text-[#E5E4E2]/50 mb-3">credits</div>
                    <div className="text-xl font-bold text-[#D4AF37] mb-1">{pack.price}</div>
                    <div className="text-xs text-[#E5E4E2]/40 mb-4">{pack.perCredit} per credit</div>
                    <button
                      onClick={() => handleBuyCredits(pack.id)}
                      disabled={isLoading}
                      className={`w-full py-2.5 rounded-lg text-sm font-semibold transition-all flex items-center justify-center gap-2 disabled:opacity-70 ${pack.popular
                        ? 'bg-[#D4AF37] text-black hover:bg-[#E8CC5A]'
                        : 'border border-white/20 text-white hover:bg-white/10'
                      }`}
                    >
                      {isLoading ? (
                        <><Loader2 className="w-4 h-4 animate-spin" /> Processing...</>
                      ) : (
                        'Buy Credits'
                      )}
                    </button>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Premium Add-Ons */}
        <section className="pb-16 px-4">
          <div className="max-w-3xl mx-auto">
            <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-center mb-10">
              <h2 className="text-2xl font-formal font-bold text-white mb-2">Premium Add-Ons</h2>
              <p className="text-sm text-[#E5E4E2]/60">Enhance any project with extras</p>
            </motion.div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {[
                { title: 'Premium Voice Packs', desc: 'Celebrity-style or custom-trained narration voices', price: '$2.99/project', icon: '🎙️' },
                { title: 'Commercial License', desc: 'Full commercial usage rights for generated videos', price: '$4.99/video', icon: '📄' },
                { title: 'AI Book Trailer', desc: 'Professional cinematic trailer for your book', price: '$14.99', icon: '🎬' },
              ].map((addon, i) => (
                <motion.div
                  key={addon.title}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1 }}
                  className="rounded-xl border border-white/10 bg-white/[0.02] backdrop-blur-sm p-6"
                >
                  <div className="text-2xl mb-3">{addon.icon}</div>
                  <h3 className="text-lg font-formal font-semibold text-white mb-2">{addon.title}</h3>
                  <p className="text-sm text-[#E5E4E2]/60 mb-4">{addon.desc}</p>
                  <div className="text-[#D4AF37] font-bold">{addon.price}</div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="border-t border-white/5 py-10 px-4">
          <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 relative">
                <Image src="/hummingbird-logo.png" alt="Semona's Dreams pricing footer logo" fill className="object-contain" sizes="32px" />
              </div>
              <span className="text-sm text-[#E5E4E2]/50 font-formal">Semona&apos;s Dreams</span>
            </div>
            <p className="text-xs text-[#E5E4E2]/30">© 2026 Semona&apos;s Dreams. All rights reserved.</p>
          </div>
        </footer>
      </div>
    </div>
  );
}
