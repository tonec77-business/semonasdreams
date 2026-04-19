"use client";
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useCallback } from 'react';
import { BookOpen, Film, Sparkles, Upload, Play, Download, ArrowRight, Mic, Image as ImageIcon, Menu, X } from 'lucide-react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import Image from 'next/image';
import { CloudBackground } from './cloud-background';
import { SplashIntro } from './splash-intro';
import { HummingbirdBackground } from './hummingbird-bg';
import { useSiteSettings } from '@/hooks/use-site-settings';

function LandingHeader() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { pricing_page_enabled } = useSiteSettings();

  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [mobileOpen]);

  const allNavLinks = [
    { href: '#how-it-works', label: 'How It Works' },
    { href: '#features', label: 'Features' },
    { href: '/showcase', label: 'Showcase' },
    { href: '/pricing', label: 'Pricing', hidden: !pricing_page_enabled },
    { href: '/compare', label: 'Compare' },
    { href: '/blog', label: 'Blog' },
    { href: '/for-authors', label: 'For Authors', gold: true },
    { href: '/founding-member', label: 'Founding Member', gold: true },
  ];
  const navLinks = allNavLinks.filter((l) => !('hidden' in l && l.hidden));

  return (
    <>
      <header className="sticky top-0 z-50 bg-[#0a0a0a]/90 backdrop-blur-xl border-b border-white/5">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          {/* Mobile hamburger */}
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="md:hidden flex items-center justify-center w-12 h-12 rounded-xl hover:bg-white/10 active:bg-white/15 transition-all flex-shrink-0"
            aria-label="Toggle navigation"
          >
            {mobileOpen ? <X className="w-7 h-7 text-gold-400" /> : <Menu className="w-7 h-7 text-platinum-200" />}
          </button>

          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 relative flex-shrink-0">
              <Image src="/hummingbird-logo.png" alt="Semona's Dreams hummingbird logo" fill className="object-contain drop-shadow-[0_0_6px_rgba(212,175,55,0.4)]" sizes="36px" />
            </div>
            <span className="text-lg sm:text-xl font-semibold text-white tracking-wide font-formal">Semona&apos;s Dreams</span>
          </Link>
          <nav className="hidden md:flex items-center gap-8">
            {navLinks.map((link) => (
              link.href.startsWith('#') ? (
                <a key={link.href} href={link.href} className={`text-sm font-formal font-medium ${link.gold ? 'text-gold-400 hover:text-gold-300' : 'text-platinum-400 hover:text-white'} transition-colors`}>{link.label}</a>
              ) : (
                <Link key={link.href} href={link.href} className={`text-sm font-formal font-medium ${link.gold ? 'text-gold-400 hover:text-gold-300' : 'text-platinum-400 hover:text-white'} transition-colors`}>{link.label}</Link>
              )
            ))}
          </nav>
          <div className="flex items-center gap-3">
            <Link href="/login" className="text-sm font-formal font-medium text-platinum-300 hover:text-white transition-colors">
              Login
            </Link>
            <Link href="/signup" className="hidden sm:inline-flex px-5 py-2 rounded-lg text-sm font-formal font-medium border border-white/20 text-white hover:bg-white hover:text-black transition-all">
              Get Started
            </Link>
          </div>
        </div>
      </header>

      {/* Mobile nav overlay — outside header to avoid stacking context */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 top-16 z-[999] bg-black/60 backdrop-blur-sm" onClick={() => setMobileOpen(false)}>
          <nav
            className="bg-[#0a0a0a] border-r border-white/10 w-[85vw] max-w-[320px] h-full overflow-y-auto py-6 shadow-2xl animate-slide-in-left"
            onClick={(e) => e.stopPropagation()}
          >
            {navLinks.map((link) => (
              link.href.startsWith('#') ? (
                <a key={link.href} href={link.href} onClick={() => setMobileOpen(false)}
                  className={`flex items-center px-6 py-4 text-[17px] font-formal font-medium ${link.gold ? 'text-gold-400' : 'text-platinum-200'} hover:bg-white/5 active:bg-white/10 transition-all`}
                >{link.label}</a>
              ) : (
                <Link key={link.href} href={link.href} onClick={() => setMobileOpen(false)}
                  className={`flex items-center px-6 py-4 text-[17px] font-formal font-medium ${link.gold ? 'text-gold-400' : 'text-platinum-200'} hover:bg-white/5 active:bg-white/10 transition-all`}
                >{link.label}</Link>
              )
            ))}
            <div className="border-t border-white/10 mt-4 pt-4 px-6 space-y-3">
              <Link href="/login" onClick={() => setMobileOpen(false)} className="block w-full text-center py-3.5 rounded-lg text-base font-formal font-medium text-platinum-200 border border-white/10 hover:bg-white/5 transition-all">
                Login
              </Link>
              <Link href="/signup" onClick={() => setMobileOpen(false)} className="block w-full text-center py-3.5 rounded-lg text-base font-formal font-semibold bg-gradient-to-r from-gold-400 to-gold-500 text-black transition-all">
                Get Started
              </Link>
            </div>
          </nav>
        </div>
      )}
    </>
  );
}

export function LandingContent() {
  const { data: session, status } = useSession() || {};
  const router = useRouter();
  const [showSplash, setShowSplash] = useState(true);
  const [contentReady, setContentReady] = useState(false);

  useEffect(() => {
    if (status === 'authenticated') router.replace('/dashboard');
  }, [status, router]);

  // Check if user has seen splash this session
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const seen = sessionStorage.getItem('splash_seen');
      if (seen) {
        setShowSplash(false);
        setContentReady(true);
      }
    }
  }, []);

  const handleSplashComplete = useCallback(() => {
    setShowSplash(false);
    setContentReady(true);
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('splash_seen', '1');
    }
  }, []);

  if (status === 'loading' || status === 'authenticated') {
    return <div className="flex items-center justify-center min-h-screen bg-[#0a0a0a]"><div className="shimmer w-16 h-16 rounded-full" /></div>;
  }

  return (
    <>
      {showSplash && <SplashIntro onComplete={handleSplashComplete} />}

      <motion.div
        className="min-h-screen bg-[#0a0a0a]"
        initial={{ opacity: 0 }}
        animate={{ opacity: contentReady ? 1 : 0 }}
        transition={{ duration: 0.8 }}
      >
      {/* Announcement Bar */}
      <div className="bg-[#111111] border-b border-white/5 py-2.5 sm:py-2">
        <p className="text-center text-[13px] sm:text-xs text-platinum-400 tracking-wide font-formal font-medium px-4">
          AI-Powered Book &amp; Thought Transformation — Illustrations, Narration &amp; Cinematic Videos
        </p>
      </div>

      {/* Header */}
      <LandingHeader />

      {/* Hero Section — with hummingbird hero illustration */}
      <section className="relative overflow-hidden bg-[#0a0a0a]">
        {/* Cloud background animation */}
        <CloudBackground variant="dark" />
        {/* Subtle hummingbird watermark layer */}
        <HummingbirdBackground variant="dark" />

        <div className="max-w-6xl mx-auto px-4 pt-12 pb-4 relative z-10">
          {/* Hero Illustration — hummingbird flying into book */}
          <motion.div
            className="relative w-full max-w-[800px] mx-auto aspect-video mb-8"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1, ease: 'easeOut' }}
            style={{
              maskImage: 'radial-gradient(ellipse 70% 65% at center, black 40%, transparent 100%)',
              WebkitMaskImage: 'radial-gradient(ellipse 70% 65% at center, black 40%, transparent 100%)',
            }}
          >
            <Image
              src="/hero-hummingbird.png"
              alt="A golden hummingbird descending into a glowing open book"
              fill
              className="object-contain"
              priority
              sizes="(max-width: 768px) 90vw, 800px"
            />
            {/* Animated glow beneath the illustration */}
            <motion.div
              className="absolute -bottom-4 left-1/2 -translate-x-1/2 w-[60%] h-24 rounded-full"
              style={{ background: 'radial-gradient(ellipse, rgba(212,175,55,0.2) 0%, transparent 70%)' }}
              animate={{ opacity: [0.4, 0.8, 0.4] }}
              transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
            />
          </motion.div>

          <div className="grid md:grid-cols-2 gap-12 items-center">
            {/* Left — Large Editorial Heading */}
            <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.3 }}>
              <h1 className="heading-editorial text-4xl sm:text-5xl md:text-6xl lg:text-7xl text-white leading-tight">
                Turn Your<br />
                Books Into<br />
                <em>Cinematic</em><br />
                <em>Stories</em>
              </h1>
            </motion.div>

            {/* Right — Description + CTA */}
            <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.5 }}>
              <p className="text-platinum-400 text-base sm:text-lg leading-relaxed mb-8">
                Semona&apos;s Dreams transforms your favorite books and thoughts into beautifully animated videos — with AI-generated illustrations, professional narration, and cinematic transitions.
              </p>
              <Link href="/signup" className="inline-flex items-center gap-2 px-7 py-3.5 rounded-lg bg-gradient-to-r from-gold-400 to-gold-500 text-black font-semibold text-base sm:text-sm btn-primary-gold">
                Get Started <ArrowRight className="w-5 h-5 sm:w-4 sm:h-4" />
                <img src="/hummingbird-logo.png" alt="" className="hummingbird-icon" />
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

      {/* How It Works — White Section with watermark */}
      <section id="how-it-works" className="relative bg-white py-24 overflow-hidden">
        <HummingbirdBackground variant="light" />
        <div className="max-w-6xl mx-auto px-4">
          <motion.div initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }}>
            <p className="text-xs font-medium tracking-[0.2em] uppercase text-platinum-500 mb-4">HOW IT WORKS</p>
            <h2 className="heading-editorial text-4xl md:text-5xl text-black mb-16">
              Dream Creation, <em>Automated</em>
            </h2>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-6 mb-16">
            {[
              { icon: Upload, step: '01', title: 'Upload Your Book', desc: 'Upload PDF, TXT, or EPUB files. Our system extracts text, detects chapters, and identifies characters automatically.' },
              { icon: Sparkles, step: '02', title: 'Choose Your Vision', desc: 'Pick an Aesthetic Engine (Vintage Noir, Cyberpunk, Watercolor), select a voice in 40+ languages, and cast your characters with face uploads.' },
              { icon: Film, step: '03', title: 'Watch the Magic', desc: 'AI analyzes scenes, generates cinematic illustrations, adds professional narration, and assembles your movie — all in minutes.' },
            ].map((item, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }}
                className="feature-card rounded-xl p-6 relative">
                <span className="text-5xl font-bold text-gray-100 absolute top-4 right-5 font-formal select-none">{item.step}</span>
                <div className="w-10 h-10 rounded-lg bg-black/5 flex items-center justify-center mb-4">
                  <item.icon className="w-5 h-5 text-gray-700" />
                </div>
                <h3 className="text-black font-semibold text-sm mb-2">{item.title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{item.desc}</p>
              </motion.div>
            ))}
          </div>

          {/* Extra row: advanced features */}
          <div className="grid md:grid-cols-3 gap-6">
            {[
              { icon: ImageIcon, step: '04', title: 'Explore "What If" Branches', desc: 'Discover alternate storylines at key plot points. AI rewrites the narrative and generates entirely new cinematic videos.' },
              { icon: Mic, step: '05', title: 'Subscribe & Follow Authors', desc: 'Follow your favorite authors and get notified of Chapter Drops — periodic exclusive releases for subscribers.' },
              { icon: Play, step: '06', title: 'Install & Go', desc: 'Add Semona\'s Dreams to your device for instant access, push notifications, and a full-screen cinematic experience.' },
            ].map((item, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: 0.3 + i * 0.1 }}
                className="feature-card rounded-xl p-6 relative">
                <span className="text-5xl font-bold text-gray-100 absolute top-4 right-5 font-formal select-none">{item.step}</span>
                <div className="w-10 h-10 rounded-lg bg-black/5 flex items-center justify-center mb-4">
                  <item.icon className="w-5 h-5 text-gray-700" />
                </div>
                <h3 className="text-black font-semibold text-sm mb-2">{item.title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{item.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Big Logo Showcase — dramatic brand moment */}
      <section className="relative bg-[#0a0a0a] py-20 overflow-hidden">
        {/* Background radial glow */}
        <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[700px] rounded-full" style={{ background: 'radial-gradient(circle, rgba(212,175,55,0.08) 0%, rgba(212,175,55,0.03) 40%, transparent 70%)' }} />
        </div>

        <div className="max-w-6xl mx-auto px-4 flex flex-col items-center relative z-10">
          {/* Large animated logo */}
          <motion.div
            className="relative w-[220px] h-[220px] md:w-[300px] md:h-[300px] mb-8"
            initial={{ opacity: 0, scale: 0.7 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
          >
            {/* Pulsing gold ring behind logo */}
            <motion.div
              className="absolute inset-[-20px] rounded-full border border-[#D4AF37]/20"
              animate={{ scale: [1, 1.08, 1], opacity: [0.3, 0.6, 0.3] }}
              transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
            />
            <motion.div
              className="absolute inset-[-40px] rounded-full border border-[#D4AF37]/10"
              animate={{ scale: [1, 1.05, 1], opacity: [0.2, 0.4, 0.2] }}
              transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut', delay: 0.5 }}
            />
            {/* Glow beneath */}
            <div className="absolute inset-0 rounded-full" style={{ background: 'radial-gradient(circle, rgba(212,175,55,0.15) 0%, transparent 60%)' }} />
            <Image
              src="/hummingbird-logo.png"
              alt="Semona's Dreams golden hummingbird emblem"
              fill
              className="object-contain drop-shadow-[0_0_30px_rgba(212,175,55,0.4)] z-10"
              sizes="(max-width: 768px) 220px, 300px"
            />
          </motion.div>

          {/* Brand text under the big logo */}
          <motion.h2
            className="heading-editorial text-3xl md:text-4xl text-white text-center mb-3"
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            Semona&apos;s <em>Dreams</em>
          </motion.h2>
          <motion.p
            className="text-platinum-500 text-sm tracking-[0.2em] uppercase font-formal"
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 0.6 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.4 }}
          >
            Where Stories Take Flight
          </motion.p>
        </div>
      </section>

      {/* Features Section with watermark */}
      <section id="features" className="relative bg-[#0a0a0a] py-24 overflow-hidden">
        <HummingbirdBackground variant="dark" />
        <div className="max-w-6xl mx-auto px-4">
          <motion.div initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }}>
            <p className="text-xs font-medium tracking-[0.2em] uppercase text-platinum-500 mb-4">WHAT YOU GET</p>
            <h2 className="heading-editorial text-4xl md:text-5xl text-white mb-16">
              Every Tool You <em>Need</em>
            </h2>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-6 mb-8">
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

          {/* App Install + Chapter Drops benefits row */}
          <div className="grid md:grid-cols-2 gap-6">
            <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: 0.3 }}
              className="glass-card-light rounded-xl p-8 border border-gold-400/10">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 rounded-lg bg-gold-400/10 flex items-center justify-center">
                  <Download className="w-6 h-6 text-gold-400" />
                </div>
                <div>
                  <h3 className="text-white font-semibold">Install the App</h3>
                  <p className="text-platinum-500 text-xs">Works on any device</p>
                </div>
              </div>
              <ul className="space-y-2.5">
                {[
                  '\u26a1 Launch instantly from your home screen — no browser needed',
                  '\ud83d\udd14 Get notified when your favorite authors drop new chapters',
                  '\ud83d\udcf1 Full-screen cinematic viewing without browser bars',
                  '\ud83d\ude80 Faster load times with cached resources',
                ].map((benefit, i) => (
                  <li key={i} className="text-platinum-400 text-sm leading-relaxed">{benefit}</li>
                ))}
              </ul>
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: 0.4 }}
              className="glass-card-light rounded-xl p-8 border border-gold-400/10">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 rounded-lg bg-gold-400/10 flex items-center justify-center">
                  <Sparkles className="w-6 h-6 text-gold-400" />
                </div>
                <div>
                  <h3 className="text-white font-semibold">Chapter Drops</h3>
                  <p className="text-platinum-500 text-xs">Exclusive author releases</p>
                </div>
              </div>
              <ul className="space-y-2.5">
                {[
                  '\ud83d\udcda Authors schedule periodic chapter releases for subscribers',
                  '\u23f0 Countdown timers build anticipation for upcoming drops',
                  '\ud83d\udd12 Subscribers get early exclusive access before public release',
                  '\ud83c\udfac Each dropped chapter can be instantly turned into a video',
                ].map((benefit, i) => (
                  <li key={i} className="text-platinum-400 text-sm leading-relaxed">{benefit}</li>
                ))}
              </ul>
            </motion.div>
          </div>
        </div>
      </section>

      {/* CTA Section — White with watermark */}
      <section className="relative bg-white py-24 overflow-hidden">
        <HummingbirdBackground variant="light" />
        <div className="max-w-6xl mx-auto px-4">
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
            <h2 className="heading-editorial text-4xl md:text-5xl text-black mb-6">
              Ready to Create Your<br /><em>First Dream?</em>
            </h2>
            <p className="text-gray-500 mb-8 max-w-lg">
              Transform your favorite book chapters into cinematic animated videos. Sign up and start dreaming today.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/signup" className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-gradient-to-r from-gold-400 to-gold-500 text-black font-semibold text-sm btn-primary-gold">
                Create Free Account <ArrowRight className="w-4 h-4" />
                <img src="/hummingbird-logo.png" alt="" className="hummingbird-icon" />
              </Link>
              <a href="#how-it-works" className="inline-flex items-center px-6 py-3 rounded-lg border border-black/20 text-black font-medium text-sm hover:bg-black/5 transition-all">
                View How It Works
              </a>
            </div>
            <div className="mt-6 pt-6 border-t border-black/10">
              <p className="text-gray-500 text-sm mb-3">Are you a publisher, educator, or author?</p>
              <a href="https://calendly.com/semonasdreams/demo" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-sm font-medium text-[#D4AF37] hover:text-[#b8941f] transition-colors">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                Book a Live Demo
                <ArrowRight className="w-3 h-3" />
              </a>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Footer — with hummingbird accent */}
      <footer className="relative bg-[#0a0a0a] border-t border-white/5 py-10 overflow-hidden">
        {/* Large faint hummingbird in footer background */}
        <div className="absolute right-[-40px] bottom-[-20px] w-[200px] h-[200px] opacity-[0.04] pointer-events-none" aria-hidden="true">
          <Image src="/hummingbird-logo.png" alt="" width={200} height={200} className="object-contain" sizes="200px" />
        </div>
        <div className="max-w-6xl mx-auto px-4 relative z-10">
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
              <a href="/terms" className="text-xs tracking-wide uppercase font-formal font-medium text-platinum-500 hover:text-white transition-colors">Terms</a>
              <a href="/privacy" className="text-xs tracking-wide uppercase font-formal font-medium text-platinum-500 hover:text-white transition-colors">Privacy</a>
              <a href="/donate" className="text-xs tracking-wide uppercase font-formal font-medium text-[#D4AF37] hover:text-[#F4D03F] transition-colors flex items-center gap-1">♥ Donate</a>
              <a href="https://www.instagram.com/semonasdreams/" target="_blank" rel="noopener noreferrer" className="text-platinum-500 hover:text-[#E1306C] transition-colors" aria-label="Follow us on Instagram">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/></svg>
              </a>
            </div>
          </div>
          {/* Footer divider with centered hummingbird */}
          <div className="relative border-t border-white/5 pt-6">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-[#0a0a0a] px-3">
              <div className="w-5 h-5 relative">
                <Image src="/hummingbird-logo.png" alt="" width={20} height={20} className="object-contain opacity-40" sizes="20px" />
              </div>
            </div>
            <p className="text-xs text-platinum-600 text-center md:text-left font-formal">&copy; 2026 Semona&apos;s Dreams. All rights reserved. <span className="text-platinum-700 ml-1">Patent Pending.</span></p>
          </div>
        </div>
      </footer>
      </motion.div>
    </>
  );
}