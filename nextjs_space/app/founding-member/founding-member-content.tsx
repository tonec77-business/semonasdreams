'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, useInView } from 'framer-motion';
import {
  Crown, Sparkles, Film, BookOpen, Zap, Shield, Star,
  ArrowRight, Check, Mail, Clock, Users, Infinity as InfinityIcon,
  ChevronDown, Play, Lock, Gift, Heart
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

const TOTAL_SPOTS = 50;

const FEATURES = [
  {
    icon: InfinityIcon,
    title: 'Unlimited Projects — Forever',
    desc: 'Create as many book-to-movie projects as you want with no monthly caps.',
  },
  {
    icon: Film,
    title: 'AI Motion Video',
    desc: 'Full access to our AI motion video pipeline — cinematic, Ken Burns, and AI-generated motion.',
  },
  {
    icon: Sparkles,
    title: 'All Future Features',
    desc: 'Every feature we build in the future is yours. No upsells, no extra charges.',
  },
  {
    icon: BookOpen,
    title: '400+ Book Library',
    desc: 'Instant access to our curated library of public domain classics ready to transform.',
  },
  {
    icon: Zap,
    title: 'Priority Processing',
    desc: 'Founding Members get priority queue access for video generation.',
  },
  {
    icon: Shield,
    title: 'No Watermarks',
    desc: 'Clean, professional output. Your videos, your brand — no Semona\'s Dreams watermark.',
  },
];

const COMPARISON = [
  { feature: 'Monthly Cost', deal: '$0/mo forever', regular: 'Up to $59.99/mo' },
  { feature: 'Lifetime Value', deal: '$199 once', regular: '$360–$720/year' },
  { feature: 'AI Motion Videos', deal: 'Unlimited', regular: '10/month (Visionary)' },
  { feature: 'Projects per Month', deal: 'Unlimited', regular: '5–20 depending on plan' },
  { feature: 'Future Features', deal: 'All included', regular: 'Plan-dependent' },
  { feature: 'Priority Support', deal: '✓', regular: 'Studio+ only' },
];

function CountdownTimer() {
  const [mounted, setMounted] = useState(false);
  // Evergreen "urgency" — show a rolling 72h window
  useEffect(() => setMounted(true), []);
  if (!mounted) return <div className="h-16" />;
  return (
    <div className="flex items-center justify-center gap-2 text-sm text-amber-300/80">
      <Clock className="w-4 h-4" />
      <span>Limited spots — once they&apos;re gone, price goes up</span>
    </div>
  );
}

function SpotsCounter({ className }: { className?: string }) {
  return (
    <div className={`flex items-center gap-2 ${className || ''}`}>
      <Users className="w-4 h-4 text-[#D4AF37]" />
      <span className="text-sm text-gray-400">
        <span className="text-white font-semibold">{TOTAL_SPOTS}</span> founding member spots
      </span>
    </div>
  );
}

export function FoundingMemberContent() {
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const formRef = useRef<HTMLDivElement>(null);
  const featuresRef = useRef<HTMLDivElement>(null);
  const featuresInView = useInView(featuresRef, { once: true, margin: '-100px' });

  const scrollToForm = () => {
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    setError('');
    try {
      const res = await fetch('/api/waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          name: name.trim(),
          interest: 'founding-member',
          source: 'founding-member',
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Something went wrong');
      }
      setSubmitted(true);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to join';
      setError(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] relative overflow-hidden">
      {/* Ambient background effects */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[900px] h-[700px] bg-[#D4AF37]/5 rounded-full blur-[150px] pointer-events-none" />
      <div className="absolute bottom-1/3 right-0 w-[500px] h-[500px] bg-amber-900/5 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute top-1/2 left-0 w-[400px] h-[400px] bg-[#D4AF37]/3 rounded-full blur-[100px] pointer-events-none" />

      {/* Navigation */}
      <nav className="relative z-20 flex items-center justify-between max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <Link href="/" className="flex items-center gap-3">
          <div className="relative w-10 h-10">
            <Image src="/hummingbird-logo.png" alt="Semona's Dreams" fill className="object-contain" />
          </div>
          <span className="text-white font-semibold text-lg hidden sm:block" style={{ fontFamily: 'Playfair Display, serif' }}>
            Semona&apos;s Dreams
          </span>
        </Link>
        <button
          onClick={scrollToForm}
          className="bg-[#D4AF37] text-black font-semibold px-5 py-2.5 rounded-xl text-sm hover:bg-[#F4E5A3] transition-colors"
        >
          Reserve Your Spot
        </button>
      </nav>

      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* ─── HERO ─── */}
        <section className="pt-8 sm:pt-16 pb-16 sm:pb-24 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            {/* Badge */}
            <div className="inline-flex items-center gap-2 bg-[#D4AF37]/10 border border-[#D4AF37]/30 rounded-full px-4 py-1.5 mb-8">
              <Crown className="w-4 h-4 text-[#D4AF37]" />
              <span className="text-[#D4AF37] text-sm font-medium">Founding Member Offer</span>
            </div>

            <h1
              className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold text-white mb-6 leading-tight"
              style={{ fontFamily: 'Playfair Display, serif' }}
            >
              Lifetime Access.
              <br />
              <span className="text-[#D4AF37]">One Price. Forever.</span>
            </h1>

            <p className="text-lg sm:text-xl text-gray-400 max-w-2xl mx-auto mb-4 leading-relaxed">
              Transform any book into a cinematic AI movie — with unlimited projects,
              AI motion video, and every future feature we build. For one payment of
            </p>

            <div className="mb-6">
              <div className="inline-flex items-baseline gap-1">
                <span className="text-5xl sm:text-6xl font-bold text-white" style={{ fontFamily: 'Playfair Display, serif' }}>$199</span>
                <span className="text-gray-500 text-lg line-through ml-3">$720/yr</span>
              </div>
              <p className="text-amber-300/70 text-sm mt-2">One-time payment · No subscriptions · No renewals</p>
            </div>

            <SpotsCounter className="justify-center mb-8" />

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <button
                onClick={scrollToForm}
                className="group flex items-center gap-2 bg-[#D4AF37] text-black font-bold px-8 py-4 rounded-xl text-lg hover:bg-[#F4E5A3] transition-all hover:scale-[1.02] shadow-lg shadow-[#D4AF37]/20"
              >
                Get on the Waitlist
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </button>
              <Link
                href="/showcase"
                className="flex items-center gap-2 border border-gray-700 text-gray-300 hover:text-white hover:border-gray-500 px-6 py-4 rounded-xl transition-colors"
              >
                <Play className="w-4 h-4" />
                Watch Examples
              </Link>
            </div>
          </motion.div>

          {/* Down arrow */}
          <motion.div
            className="mt-16"
            animate={{ y: [0, 8, 0] }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            <ChevronDown className="w-6 h-6 text-gray-600 mx-auto" />
          </motion.div>
        </section>

        {/* ─── THE STORY ─── */}
        <section className="py-16 sm:py-24">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            className="max-w-3xl mx-auto"
          >
            <div className="bg-white/[0.02] border border-white/[0.06] rounded-2xl p-8 sm:p-12">
              <div className="flex items-center gap-3 mb-6">
                <Heart className="w-5 h-5 text-[#D4AF37]" />
                <span className="text-[#D4AF37] text-sm font-medium uppercase tracking-wider">The Story Behind the Dream</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-white mb-6" style={{ fontFamily: 'Playfair Display, serif' }}>
                Built for Readers Who See Movies in Their Minds
              </h2>
              <div className="space-y-4 text-gray-400 leading-relaxed">
                <p>
                  Semona&apos;s Dreams started with a simple observation: when Semona reads a book,
                  she doesn&apos;t just read words — she sees the scenes, hears the dialogue, feels the
                  atmosphere. Like a private movie theater in her mind.
                </p>
                <p>
                  We built this platform so that every reader and author can experience that same magic —
                  watching their favorite stories come to life as cinematic AI-generated films.
                </p>
                <p className="text-white/80 font-medium">
                  As a Founding Member, you&apos;re not just getting a deal. You&apos;re joining us at the very
                  beginning — shaping what Semona&apos;s Dreams becomes.
                </p>
              </div>
            </div>
          </motion.div>
        </section>

        {/* ─── WHAT YOU GET ─── */}
        <section className="py-16 sm:py-24" ref={featuresRef}>
          <div className="text-center mb-14">
            <span className="text-[#D4AF37] text-sm font-medium uppercase tracking-wider">What You Get</span>
            <h2 className="text-3xl sm:text-4xl font-bold text-white mt-3" style={{ fontFamily: 'Playfair Display, serif' }}>
              Everything. No Limits.
            </h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map((f, i) => (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 20 }}
                animate={featuresInView ? { opacity: 1, y: 0 } : {}}
                transition={{ duration: 0.4, delay: i * 0.1 }}
                className="bg-white/[0.02] border border-white/[0.06] rounded-xl p-6 hover:border-[#D4AF37]/20 transition-colors"
              >
                <div className="w-10 h-10 rounded-lg bg-[#D4AF37]/10 flex items-center justify-center mb-4">
                  <f.icon className="w-5 h-5 text-[#D4AF37]" />
                </div>
                <h3 className="text-white font-semibold text-lg mb-2">{f.title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </section>

        {/* ─── COMPARISON TABLE ─── */}
        <section className="py-16 sm:py-24">
          <div className="text-center mb-14">
            <span className="text-[#D4AF37] text-sm font-medium uppercase tracking-wider">The Math</span>
            <h2 className="text-3xl sm:text-4xl font-bold text-white mt-3" style={{ fontFamily: 'Playfair Display, serif' }}>
              Founding Member vs. Regular Plans
            </h2>
          </div>
          <div className="max-w-2xl mx-auto">
            <div className="bg-white/[0.02] border border-white/[0.06] rounded-2xl overflow-hidden">
              {/* Header */}
              <div className="grid grid-cols-3 bg-white/[0.04] border-b border-white/[0.06]">
                <div className="p-4 text-sm text-gray-500 font-medium">Feature</div>
                <div className="p-4 text-center">
                  <div className="inline-flex items-center gap-1.5">
                    <Crown className="w-3.5 h-3.5 text-[#D4AF37]" />
                    <span className="text-sm font-semibold text-[#D4AF37]">Founding</span>
                  </div>
                </div>
                <div className="p-4 text-center text-sm text-gray-500 font-medium">Regular</div>
              </div>
              {/* Rows */}
              {COMPARISON.map((row, i) => (
                <div
                  key={row.feature}
                  className={`grid grid-cols-3 ${i !== COMPARISON.length - 1 ? 'border-b border-white/[0.04]' : ''}`}
                >
                  <div className="p-4 text-sm text-gray-400">{row.feature}</div>
                  <div className="p-4 text-center text-sm text-white font-medium">{row.deal}</div>
                  <div className="p-4 text-center text-sm text-gray-500">{row.regular}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ─── HOW IT WORKS ─── */}
        <section className="py-16 sm:py-24">
          <div className="text-center mb-14">
            <span className="text-[#D4AF37] text-sm font-medium uppercase tracking-wider">How It Works</span>
            <h2 className="text-3xl sm:text-4xl font-bold text-white mt-3" style={{ fontFamily: 'Playfair Display, serif' }}>
              Three Steps to Your Movie
            </h2>
          </div>
          <div className="grid md:grid-cols-3 gap-8 max-w-4xl mx-auto">
            {[
              { step: '01', title: 'Choose a Book', desc: 'Pick from our library of 400+ classics or upload your own manuscript.', icon: BookOpen },
              { step: '02', title: 'Customize Your Vision', desc: 'Set the mood, pick your aesthetic, choose your scenes. Make it yours.', icon: Sparkles },
              { step: '03', title: 'Watch Your Movie', desc: 'Our AI generates cinematic scenes with motion, music, and narration.', icon: Film },
            ].map((s) => (
              <div key={s.step} className="text-center">
                <div className="text-[#D4AF37]/30 text-5xl font-bold mb-4" style={{ fontFamily: 'Playfair Display, serif' }}>{s.step}</div>
                <div className="w-12 h-12 rounded-full bg-[#D4AF37]/10 flex items-center justify-center mx-auto mb-4">
                  <s.icon className="w-6 h-6 text-[#D4AF37]" />
                </div>
                <h3 className="text-white font-semibold text-lg mb-2">{s.title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ─── SOCIAL PROOF / TRUST ─── */}
        <section className="py-16 sm:py-24">
          <div className="max-w-3xl mx-auto">
            <div className="grid sm:grid-cols-3 gap-6 text-center">
              <div className="bg-white/[0.02] border border-white/[0.06] rounded-xl p-6">
                <div className="text-3xl font-bold text-white mb-1" style={{ fontFamily: 'Playfair Display, serif' }}>400+</div>
                <p className="text-gray-500 text-sm">Books in Library</p>
              </div>
              <div className="bg-white/[0.02] border border-white/[0.06] rounded-xl p-6">
                <div className="text-3xl font-bold text-white mb-1" style={{ fontFamily: 'Playfair Display, serif' }}>AI Motion</div>
                <p className="text-gray-500 text-sm">Multi-Provider Video</p>
              </div>
              <div className="bg-white/[0.02] border border-white/[0.06] rounded-xl p-6">
                <div className="text-3xl font-bold text-white mb-1" style={{ fontFamily: 'Playfair Display, serif' }}>$199</div>
                <p className="text-gray-500 text-sm">One-Time, Lifetime</p>
              </div>
            </div>
          </div>
        </section>

        {/* ─── FAQ ─── */}
        <section className="py-16 sm:py-24">
          <div className="text-center mb-14">
            <h2 className="text-3xl sm:text-4xl font-bold text-white" style={{ fontFamily: 'Playfair Display, serif' }}>
              Common Questions
            </h2>
          </div>
          <div className="max-w-2xl mx-auto space-y-4">
            {[
              {
                q: 'What exactly do I get for $199?',
                a: 'Lifetime access to Semona\'s Dreams at the Visionary tier and above — unlimited projects, AI motion video, no watermarks, priority processing, and every feature we ever build. No monthly fees. Ever.',
              },
              {
                q: 'When does the deal launch?',
                a: 'We\'re opening Founding Member spots soon. Join the waitlist now to be first in line when we go live. Waitlist members get first access before we open to the public.',
              },
              {
                q: 'Is this a subscription?',
                a: 'No. It\'s a one-time payment of $199. You keep access forever. We never charge you again.',
              },
              {
                q: 'What if I already have a subscription?',
                a: 'You can switch to the Founding Member deal and cancel your subscription. The lifetime deal replaces any recurring plan.',
              },
              {
                q: 'Why only 50 spots?',
                a: 'We\'re keeping this small intentionally. Founding Members help shape the product — we want a tight community we can actually listen to. Once they\'re gone, we go back to regular monthly pricing.',
              },
              {
                q: 'Can I get a refund?',
                a: 'Because this is a deeply discounted lifetime deal, all sales are final. We want members who are genuinely excited to build with us.',
              },
            ].map((faq) => (
              <details key={faq.q} className="group bg-white/[0.02] border border-white/[0.06] rounded-xl">
                <summary className="flex items-center justify-between cursor-pointer p-5 text-white font-medium text-sm sm:text-base">
                  {faq.q}
                  <ChevronDown className="w-4 h-4 text-gray-500 group-open:rotate-180 transition-transform flex-shrink-0 ml-4" />
                </summary>
                <div className="px-5 pb-5 text-gray-400 text-sm leading-relaxed">
                  {faq.a}
                </div>
              </details>
            ))}
          </div>
        </section>

        {/* ─── EMAIL CAPTURE FORM ─── */}
        <section className="py-16 sm:py-24" ref={formRef}>
          <div className="max-w-xl mx-auto">
            {submitted ? (
              <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="text-center">
                <div className="w-20 h-20 rounded-full bg-green-500/10 border border-green-500/30 flex items-center justify-center mx-auto mb-8">
                  <Check className="w-10 h-10 text-green-400" />
                </div>
                <h2 className="text-3xl font-bold text-white mb-4" style={{ fontFamily: 'Playfair Display, serif' }}>
                  You&apos;re on the Founding Member List!
                </h2>
                <p className="text-gray-400 mb-3">
                  We&apos;ll email you the moment the Founding Member deal goes live.
                  You&apos;ll have first access before anyone else.
                </p>
                <p className="text-gray-500 text-sm mb-8">
                  In the meantime, check out what we&apos;ve built:
                </p>
                <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                  <Link
                    href="/showcase"
                    className="inline-flex items-center gap-2 bg-[#D4AF37] text-black font-semibold px-6 py-3 rounded-xl hover:bg-[#F4E5A3] transition-colors"
                  >
                    Watch Showcase <Film className="w-4 h-4" />
                  </Link>
                  <Link
                    href="/"
                    className="inline-flex items-center gap-2 border border-gray-600 text-gray-300 hover:text-white hover:border-gray-400 px-6 py-3 rounded-xl transition-colors"
                  >
                    Explore the Platform <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </motion.div>
            ) : (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
              >
                <div className="bg-gradient-to-b from-[#D4AF37]/5 to-transparent border border-[#D4AF37]/20 rounded-2xl p-8 sm:p-10">
                  <div className="text-center mb-8">
                    <div className="inline-flex items-center gap-2 bg-[#D4AF37]/10 border border-[#D4AF37]/20 rounded-full px-3 py-1 mb-4">
                      <Gift className="w-3.5 h-3.5 text-[#D4AF37]" />
                      <span className="text-xs text-[#D4AF37] font-medium">Waitlist members get first access</span>
                    </div>
                    <h2 className="text-2xl sm:text-3xl font-bold text-white mb-3" style={{ fontFamily: 'Playfair Display, serif' }}>
                      Reserve Your Founding Member Spot
                    </h2>
                    <p className="text-gray-400 text-sm">
                      Be first to know when the $199 lifetime deal goes live.
                      No commitment — just a heads up.
                    </p>
                  </div>

                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                      <input
                        type="text"
                        placeholder="Your first name (optional)"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full bg-white/[0.04] border border-white/[0.08] rounded-xl px-4 py-3.5 text-white placeholder:text-gray-600 focus:outline-none focus:border-[#D4AF37]/40 transition-colors text-sm"
                      />
                    </div>
                    <div>
                      <input
                        type="email"
                        required
                        placeholder="Your best email *"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full bg-white/[0.04] border border-white/[0.08] rounded-xl px-4 py-3.5 text-white placeholder:text-gray-600 focus:outline-none focus:border-[#D4AF37]/40 transition-colors text-sm"
                      />
                    </div>
                    {error && <p className="text-red-400 text-sm">{error}</p>}
                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full bg-[#D4AF37] text-black font-bold py-4 rounded-xl text-base hover:bg-[#F4E5A3] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                      {submitting ? (
                        'Joining...'
                      ) : (
                        <>
                          <Crown className="w-5 h-5" />
                          Join the Founding Member Waitlist
                        </>
                      )}
                    </button>
                    <p className="text-center text-gray-600 text-xs">
                      <Lock className="w-3 h-3 inline mr-1" />
                      No spam. Unsubscribe anytime. We respect your inbox.
                    </p>
                  </form>
                </div>
              </motion.div>
            )}
          </div>
        </section>

        {/* ─── FINAL CTA ─── */}
        {!submitted && (
          <section className="py-16 sm:py-24 text-center">
            <CountdownTimer />
            <h2 className="text-2xl sm:text-3xl font-bold text-white mt-6 mb-4" style={{ fontFamily: 'Playfair Display, serif' }}>
              $199 Today. Free Forever.
            </h2>
            <p className="text-gray-500 mb-8 max-w-md mx-auto">
              The price goes up after the first 50 spots are filled. Don&apos;t wait.
            </p>
            <button
              onClick={scrollToForm}
              className="group inline-flex items-center gap-2 bg-[#D4AF37] text-black font-bold px-8 py-4 rounded-xl text-lg hover:bg-[#F4E5A3] transition-all hover:scale-[1.02] shadow-lg shadow-[#D4AF37]/20"
            >
              Reserve My Spot
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </button>
          </section>
        )}

        {/* Footer */}
        <footer className="py-12 border-t border-white/[0.04] text-center">
          <Link href="/" className="flex items-center gap-2 justify-center mb-4">
            <div className="relative w-8 h-8">
              <Image src="/hummingbird-logo.png" alt="Semona's Dreams" fill className="object-contain" />
            </div>
            <span className="text-gray-500 text-sm" style={{ fontFamily: 'Playfair Display, serif' }}>Semona&apos;s Dreams</span>
          </Link>
          <div className="flex items-center justify-center gap-4 text-xs text-gray-600">
            <Link href="/showcase" className="hover:text-gray-400 transition-colors">Showcase</Link>
            <Link href="/for-authors" className="hover:text-gray-400 transition-colors">For Authors</Link>
            <Link href="/blog" className="hover:text-gray-400 transition-colors">Blog</Link>
          </div>
        </footer>
      </div>
    </div>
  );
}
