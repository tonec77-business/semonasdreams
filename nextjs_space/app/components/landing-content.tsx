"use client";
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { BookOpen, Film, Sparkles, Upload, Play, Download } from 'lucide-react';
import { motion } from 'framer-motion';
import Link from 'next/link';

export function LandingContent() {
  const { data: session, status } = useSession() || {};
  const router = useRouter();

  useEffect(() => {
    if (status === 'authenticated') router.replace('/dashboard');
  }, [status, router]);

  if (status === 'loading' || status === 'authenticated') {
    return <div className="flex items-center justify-center min-h-screen"><div className="shimmer w-16 h-16 rounded-full" /></div>;
  }

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="sticky top-0 z-50 glass-card border-b border-purple-500/10">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Film className="w-7 h-7 text-purple-400" />
            <span className="text-xl font-bold gradient-text">BookToMovie</span>
          </div>
          <div className="flex gap-3">
            <Link href="/login" className="px-5 py-2 rounded-lg text-sm font-medium text-gray-300 hover:text-white hover:bg-white/5 transition-all">
              Sign In
            </Link>
            <Link href="/signup" className="px-5 py-2 rounded-lg text-sm font-medium bg-purple-600 hover:bg-purple-500 text-white transition-all shadow-lg shadow-purple-600/20">
              Get Started
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-purple-900/20 via-transparent to-pink-900/20" />
        <div className="max-w-6xl mx-auto px-4 pt-24 pb-20 relative">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }} className="text-center">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-300 text-sm mb-8">
              <Sparkles className="w-4 h-4" /> AI-Powered Book Transformation
            </div>
            <h1 className="text-5xl md:text-7xl font-bold mb-6 leading-tight">
              Transform Your <span className="gradient-text">Books</span><br />Into Animated Videos
            </h1>
            <p className="text-lg md:text-xl text-gray-400 max-w-2xl mx-auto mb-10">
              Upload any book, select a chapter, and watch as AI creates stunning illustrated videos with professional narration.
            </p>
            <Link href="/signup" className="inline-flex items-center gap-2 px-8 py-4 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-semibold text-lg transition-all shadow-2xl shadow-purple-600/30 hover:shadow-purple-500/40 hover:scale-105">
              <Play className="w-5 h-5" /> Start Creating
            </Link>
          </motion.div>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-6xl mx-auto px-4 py-20">
        <motion.h2 initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} className="text-3xl font-bold text-center mb-16">How It <span className="gradient-text">Works</span></motion.h2>
        <div className="grid md:grid-cols-3 gap-8">
          {[
            { icon: Upload, title: 'Upload Your Book', desc: 'Support for PDF, TXT, and EPUB formats. Simply upload and our AI extracts the text automatically.' },
            { icon: Sparkles, title: 'AI Scene Generation', desc: 'Select a chapter and AI identifies key moments, generates beautiful illustrations for each scene.' },
            { icon: Download, title: 'Download Your Video', desc: 'Get a professionally narrated animated video with smooth transitions, ready to watch and share.' },
          ].map((f, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.15 }}
              className="glass-card rounded-2xl p-8 hover:shadow-xl hover:shadow-purple-500/10 transition-all hover:-translate-y-1">
              <div className="w-14 h-14 rounded-xl bg-purple-500/10 flex items-center justify-center mb-5">
                <f.icon className="w-7 h-7 text-purple-400" />
              </div>
              <h3 className="text-xl font-semibold mb-3">{f.title}</h3>
              <p className="text-gray-400 leading-relaxed">{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-6xl mx-auto px-4 py-20">
        <div className="glass-card rounded-3xl p-12 text-center relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-purple-600/10 to-pink-600/10" />
          <div className="relative">
            <BookOpen className="w-12 h-12 text-purple-400 mx-auto mb-6" />
            <h2 className="text-3xl font-bold mb-4">Ready to bring your stories to life?</h2>
            <p className="text-gray-400 mb-8 max-w-lg mx-auto">Join and start transforming chapters into captivating animated videos today.</p>
            <Link href="/signup" className="inline-flex items-center gap-2 px-8 py-3 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-semibold transition-all shadow-lg shadow-purple-600/20">
              Create Free Account
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-800 py-8">
        <div className="max-w-6xl mx-auto px-4 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Film className="w-5 h-5 text-purple-400" />
            <span className="font-semibold gradient-text">BookToMovie</span>
          </div>
          <p className="text-sm text-gray-500">&copy; 2026 BookToMovie. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
