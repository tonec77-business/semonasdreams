"use client";
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { BookOpen, Film, Sparkles, Upload, Play, Download, ArrowRight, Mic, Image as ImageIcon } from 'lucide-react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import Image from 'next/image';
import { CloudBackground } from './cloud-background';

export function LandingContent() {
  const { data: session, status } = useSession() || {};
  const router = useRouter();

  useEffect(() => {
    if (status === 'authenticated') router.replace('/dashboard');
  }, [status, router]);

  if (status === 'loading' || status === 'authenticated') {
    return <div className="flex items-center justify-center min-h-screen bg-[#0a0a0a]"><div className="shimmer w-16 h-16 rounded-full" /></div>;
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      {/* Announcement Bar */}
      <div className="bg-[#111111] border-b border-white/5 py-2">
        <p className="text-center text-xs text-platinum-400 tracking-wide font-formal font-medium">
          AI-Powered Book &amp; Thought Transformation — Illustrations, Narration &amp; Cinematic Videos
        </p>
      </div>

      {/* Header */}
      <header className="sticky top-0 z-50 bg-[#0a0a0a]/90 backdrop-blur-xl border-b border-white/5">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 relative flex-shrink-0">
              <Image src="/hummingbird-logo.png" alt="Semona's Dreams hummingbird logo" fill className="object-contain drop-shadow-[0_0_6px_rgba(212,175,55,0.4)]" sizes="36px" />
            </div>
            <span className="text-xl font-semibold text-white tracking-wide font-formal">Semona&apos;s Dreams</span>
          </Link>
          <nav className="hidden md:flex items-center gap-8">
            <a href="#how-it-works" className="text-sm font-formal font-medium text-platinum-400 hover:text-white transition-colors">How It Works</a>
            <a href="#features" className="text-sm font-formal font-medium text-platinum-400 hover:text-white transition-colors">Features</a>
            <Link href="/pricing" className="text-sm font-formal font-medium text-platinum-400 hover:text-white transition-colors">Pricing</Link>
            <Link href="/for-authors" className="text-sm font-formal font-medium text-gold-400 hover:text-gold-300 transition-colors">For Authors</Link>
          </nav>
          <div className="flex items-center gap-3">
            <Link href="/login" className="text-sm font-formal font-medium text-platinum-300 hover:text-white transition-colors">
              Login
            </Link>
            <Link href="/signup" className="px-5 py-2 rounded-lg text-sm font-formal font-medium border border-white/20 text-white hover:bg-white hover:text-black transition-all">
              Get Started
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section — EngineDealScout Style */}
      <section className="relative overflow-hidden bg-[#0a0a0a]">
        {/* Cloud background animation */}
        <CloudBackground variant="dark" />

        <div className="max-w-6xl mx-auto px-4 pt-20 pb-8 relative">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            {/* Left — Large Editorial Heading */}
            <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}>
              <h1 className="heading-editorial text-5xl md:text-6xl lg:text-7xl text-white">
                Turn Your<br />
                Books Into<br />
                <em>Cinematic</em><br />
                <em>Stories</em>
              </h1>
            </motion.div>

            {/* Right — Description + CTA */}
            <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.2 }}>
              <p className="text-platinum-400 text-base md:text-lg leading-relaxed mb-8">
                Semona&apos;s Dreams transforms your favorite books and thoughts into beautifully animated videos — with AI-generated illustrations, professional narration, and cinematic transitions.
              </p>
              <Link href="/signup" className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-white text-black font-medium text-sm hover:bg-platinum-100 transition-all">
                Get Started <ArrowRight className="w-4 h-4" />
              </Link>
            </motion.div>
          </div>
        </div>

        {/* Feature Strip — Below Hero */}
        <div className="max-w-6xl mx-auto px-4 pb-20">
          <div className="grid md:grid-cols-3 border-t border-white/10 mt-12">
            {[
              { title: 'Multi-Format Upload', desc: 'PDF, TXT, and EPUB files — upload your books and we extract the text automatically.', link: 'Upload Now' },
              { title: 'AI Illustration', desc: 'Every scene analyzed against your story, generating stunning cinematic illustrations.', link: 'See Examples' },
              { title: 'Professional Narration', desc: 'Choose from dramatic, neutral, or warm narration styles — all AI-generated.', link: 'Learn More' },
            ].map((item, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 + i * 0.1 }}
                className={`py-8 ${i < 2 ? 'md:border-r border-white/10' : ''} ${i > 0 ? 'md:pl-8' : ''} ${i < 2 ? 'md:pr-8' : ''}`}>
                <h3 className="text-white font-semibold text-sm mb-2">{item.title}</h3>
                <p className="text-platinum-500 text-sm leading-relaxed mb-4">{item.desc}</p>
                <Link href="/signup" className="text-sm text-platinum-400 hover:text-gold-400 inline-flex items-center gap-1 transition-colors">
                  {item.link} <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works — White Section */}
      <section id="how-it-works" className="bg-white py-24">
        <div className="max-w-6xl mx-auto px-4">
          <motion.div initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }}>
            <p className="text-xs font-medium tracking-[0.2em] uppercase text-platinum-500 mb-4">HOW IT WORKS</p>
            <h2 className="heading-editorial text-4xl md:text-5xl text-black mb-16">
              Dream Creation, <em>Automated</em>
            </h2>
          </motion.div>

          <div className="grid md:grid-cols-4 gap-5">
            {[
              { icon: Upload, title: 'Upload Your Book', desc: 'Upload PDF, TXT, or EPUB files. Our system extracts text and detects chapters automatically.' },
              { icon: Sparkles, title: 'AI Scene Analysis', desc: 'Select a chapter and AI identifies the most powerful visual moments in your story.' },
              { icon: ImageIcon, title: 'Generate Artwork', desc: 'Stunning cinematic illustrations are created for each key scene using AI image generation.' },
              { icon: Mic, title: 'Add Narration', desc: 'Choose a voice style — dramatic, neutral, or warm. Professional audio brings your story to life.' },
            ].map((item, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }}
                className="feature-card rounded-xl p-6">
                <h3 className="text-black font-semibold text-sm mb-2">{item.title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed mb-8">{item.desc}</p>
                <item.icon className="w-5 h-5 text-gray-400" />
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="bg-[#0a0a0a] py-24">
        <div className="max-w-6xl mx-auto px-4">
          <motion.div initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }}>
            <p className="text-xs font-medium tracking-[0.2em] uppercase text-platinum-500 mb-4">WHAT YOU GET</p>
            <h2 className="heading-editorial text-4xl md:text-5xl text-white mb-16">
              Every Tool You <em>Need</em>
            </h2>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-6">
            {[
              { icon: BookOpen, title: 'Smart Text Extraction', desc: 'AI-powered text extraction supports multiple formats with automatic chapter detection and organization.' },
              { icon: Film, title: 'Cinematic Videos', desc: 'Your illustrations, narration, and music are assembled into polished videos with smooth transitions.' },
              { icon: Download, title: 'Instant Downloads', desc: 'Download your finished videos in MP4 format, ready to watch, share, or publish anywhere.' },
            ].map((item, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }}
                className="glass-card-light rounded-xl p-8">
                <div className="w-12 h-12 rounded-lg bg-gold-400/10 flex items-center justify-center mb-5">
                  <item.icon className="w-6 h-6 text-gold-400" />
                </div>
                <h3 className="text-white font-semibold mb-3">{item.title}</h3>
                <p className="text-platinum-500 text-sm leading-relaxed">{item.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section — White */}
      <section className="bg-white py-24">
        <div className="max-w-6xl mx-auto px-4">
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
            <h2 className="heading-editorial text-4xl md:text-5xl text-black mb-6">
              Ready to Create Your<br /><em>First Dream?</em>
            </h2>
            <p className="text-gray-500 mb-8 max-w-lg">
              Transform your favorite book chapters into cinematic animated videos. Sign up and start dreaming today.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/signup" className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-black text-white font-medium text-sm hover:bg-gray-900 transition-all">
                Create Free Account <ArrowRight className="w-4 h-4" />
              </Link>
              <a href="#how-it-works" className="inline-flex items-center px-6 py-3 rounded-lg border border-black/20 text-black font-medium text-sm hover:bg-black/5 transition-all">
                View How It Works
              </a>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Footer — Minimal */}
      <footer className="bg-[#0a0a0a] border-t border-white/5 py-10">
        <div className="max-w-6xl mx-auto px-4">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4 mb-6">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 relative flex-shrink-0">
                <Image src="/hummingbird-logo.png" alt="Semona's Dreams footer logo" fill className="object-contain drop-shadow-[0_0_4px_rgba(212,175,55,0.3)]" sizes="28px" />
              </div>
              <span className="text-sm font-semibold text-white font-formal">Semona&apos;s Dreams</span>
            </div>
            <div className="flex items-center gap-6">
              <a href="#how-it-works" className="text-xs tracking-wide uppercase font-formal font-medium text-platinum-500 hover:text-white transition-colors">How It Works</a>
              <a href="#features" className="text-xs tracking-wide uppercase font-formal font-medium text-platinum-500 hover:text-white transition-colors">Features</a>
            </div>
          </div>
          <div className="border-t border-white/5 pt-6">
            <p className="text-xs text-platinum-600 text-center md:text-left font-formal">&copy; 2026 Semona&apos;s Dreams. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}