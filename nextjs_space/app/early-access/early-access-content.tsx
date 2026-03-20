'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Sparkles, BookOpen, Film, Zap, ArrowRight, Check, Mail } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

export function EarlyAccessContent() {
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [interest, setInterest] = useState('author');
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    setError('');
    try {
      const res = await fetch('/api/waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), name: name.trim(), interest }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Something went wrong');
      }
      setSubmitted(true);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to join waitlist';
      setError(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] relative overflow-hidden">
      {/* Ambient glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[600px] bg-[#D4AF37]/5 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-0 right-0 w-[400px] h-[400px] bg-[#D4AF37]/3 rounded-full blur-[100px] pointer-events-none" />

      <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
        {/* Logo */}
        <div className="text-center mb-12">
          <Link href="/">
            <div className="relative w-16 h-16 mx-auto mb-6">
              <Image src="/hummingbird-logo.png" alt="Semona's Dreams" fill className="object-contain" />
            </div>
          </Link>
        </div>

        {submitted ? (
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="text-center max-w-lg mx-auto">
            <div className="w-20 h-20 rounded-full bg-green-500/10 border border-green-500/30 flex items-center justify-center mx-auto mb-8">
              <Check className="w-10 h-10 text-green-400" />
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold text-white mb-4" style={{ fontFamily: 'Playfair Display, serif' }}>
              You&apos;re on the List!
            </h1>
            <p className="text-gray-400 mb-8">
              We&apos;ll reach out soon with your early access invitation. In the meantime, check out what Semona&apos;s Dreams can do.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link href="/showcase" className="inline-flex items-center gap-2 bg-[#D4AF37] text-black font-semibold px-6 py-3 rounded-xl hover:bg-[#F4E5A3] transition-colors">
                Watch Showcase <Film className="w-4 h-4" />
              </Link>
              <Link href="/for-authors" className="inline-flex items-center gap-2 border border-gray-600 text-gray-300 hover:text-white hover:border-gray-400 px-6 py-3 rounded-xl transition-colors">
                Learn More <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </motion.div>
        ) : (
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            {/* Left — Pitch */}
            <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
              <div className="inline-flex items-center gap-2 bg-[#D4AF37]/10 text-[#D4AF37] px-4 py-2 rounded-full text-sm mb-6 border border-[#D4AF37]/20">
                <Sparkles className="w-4 h-4" /> Early Access
              </div>
              <h1 className="text-4xl sm:text-5xl font-bold text-white mb-6 leading-tight" style={{ fontFamily: 'Playfair Display, serif' }}>
                Your Book Deserves to Be a <span className="bg-gradient-to-r from-[#D4AF37] to-[#F4E5A3] bg-clip-text text-transparent">Movie</span>
              </h1>
              <p className="text-lg text-gray-400 mb-8 leading-relaxed">
                Semona&apos;s Dreams uses AI to transform your written words into stunning cinematic videos — complete with illustrated scenes, professional narration, and cinematic motion. No studio required.
              </p>

              <div className="space-y-4 mb-8">
                {[
                  { icon: BookOpen, text: 'Upload any book or manuscript — published or unpublished' },
                  { icon: Film, text: 'AI generates illustrated scenes with cinematic motion' },
                  { icon: Zap, text: 'Professional narration and music added automatically' },
                ].map((item, i) => (
                  <div key={i} className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-[#D4AF37]/10 flex items-center justify-center shrink-0 mt-0.5">
                      <item.icon className="w-4 h-4 text-[#D4AF37]" />
                    </div>
                    <p className="text-gray-300 text-sm">{item.text}</p>
                  </div>
                ))}
              </div>

              <p className="text-xs text-gray-600">
                Already have an account? <Link href="/login" className="text-[#D4AF37] hover:underline">Sign in</Link>
              </p>
            </motion.div>

            {/* Right — Form */}
            <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 }}>
              <div className="bg-gradient-to-br from-gray-900/80 to-gray-950/80 border border-gray-800/50 rounded-2xl p-8">
                <div className="flex items-center gap-3 mb-6">
                  <Mail className="w-5 h-5 text-[#D4AF37]" />
                  <h2 className="text-xl font-semibold text-white" style={{ fontFamily: 'Playfair Display, serif' }}>
                    Request Early Access
                  </h2>
                </div>

                <form onSubmit={handleSubmit} className="space-y-5">
                  <div>
                    <label className="block text-sm text-gray-400 mb-1.5">Your Name</label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="First and last name"
                      className="w-full bg-black/50 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:border-[#D4AF37]/50 transition-colors"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-400 mb-1.5">Email Address <span className="text-[#D4AF37]">*</span></label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="author@example.com"
                      required
                      className="w-full bg-black/50 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:border-[#D4AF37]/50 transition-colors"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-400 mb-1.5">I am a...</label>
                    <select
                      value={interest}
                      onChange={(e) => setInterest(e.target.value)}
                      className="w-full bg-black/50 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[#D4AF37]/50 transition-colors appearance-none"
                    >
                      <option value="author">Published Author</option>
                      <option value="aspiring-author">Aspiring Author</option>
                      <option value="publisher">Publisher / Agent</option>
                      <option value="reader">Book Lover / Reader</option>
                      <option value="other">Other</option>
                    </select>
                  </div>

                  {error && (
                    <p className="text-red-400 text-sm">{error}</p>
                  )}

                  <button
                    type="submit"
                    disabled={submitting || !email.trim()}
                    className="w-full bg-gradient-to-r from-[#D4AF37] to-[#B8962E] text-black font-semibold py-3.5 rounded-xl hover:shadow-lg hover:shadow-[#D4AF37]/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {submitting ? (
                      <div className="w-5 h-5 border-2 border-black border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <>Join the Waitlist <ArrowRight className="w-4 h-4" /></>
                    )}
                  </button>
                </form>

                <p className="text-xs text-gray-600 mt-4 text-center">
                  No spam — we&apos;ll only email you about early access.
                </p>
              </div>
            </motion.div>
          </div>
        )}
      </div>
    </div>
  );
}
