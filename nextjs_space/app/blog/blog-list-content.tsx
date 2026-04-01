'use client';

import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { Calendar, Clock, ArrowRight, BookOpen } from 'lucide-react';
import type { BlogPost } from '@/lib/blog-data';
import { CloudBackground } from '../components/cloud-background';
import { HummingbirdBackground } from '../components/hummingbird-bg';

function LandingHeader() {
  return (
    <header className="sticky top-0 z-50 bg-[#0a0a0a]/90 backdrop-blur-xl border-b border-white/5">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5">
          <Image src="/hummingbird-logo.png" alt="Semona's Dreams" width={32} height={32} />
          <span className="text-lg sm:text-xl font-serif font-bold bg-gradient-to-r from-[#D4AF37] to-[#F4D03F] bg-clip-text text-transparent">
            Semona&apos;s Dreams
          </span>
        </Link>
        <div className="flex items-center gap-4">
          <Link href="/" className="text-sm text-platinum-400 hover:text-white transition-colors">Home</Link>
          <Link href="/login" className="text-sm text-platinum-300 hover:text-white transition-colors">Sign In</Link>
          <Link href="/signup" className="hidden sm:inline-flex px-4 py-2 rounded-lg text-sm font-medium bg-gradient-to-r from-gold-400 to-gold-500 text-black">
            Get Started
          </Link>
        </div>
      </div>
    </header>
  );
}

export function BlogListContent({ posts }: { posts: BlogPost[] }) {
  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white relative">
      <CloudBackground />
      <HummingbirdBackground />
      <LandingHeader />

      <main className="relative z-10 max-w-5xl mx-auto px-4 py-16">
        {/* Hero */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-16"
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[#D4AF37]/30 bg-[#D4AF37]/10 mb-6">
            <BookOpen className="w-4 h-4 text-[#D4AF37]" />
            <span className="text-sm text-[#D4AF37] font-medium">Our Blog</span>
          </div>
          <h1 className="text-4xl sm:text-5xl font-serif font-bold mb-4">
            <span className="bg-gradient-to-r from-[#D4AF37] to-[#F4D03F] bg-clip-text text-transparent">
              Stories About Storytelling
            </span>
          </h1>
          <p className="text-lg text-platinum-400 max-w-2xl mx-auto">
            Explore the technology, creativity, and future of AI-powered book-to-movie transformation.
          </p>
        </motion.div>

        {/* Blog Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {posts.map((post, i) => (
            <motion.article
              key={post.slug}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className="group"
            >
              <Link href={`/blog/${post.slug}`}>
                <div className="bg-white/[0.03] border border-white/10 rounded-2xl overflow-hidden hover:border-[#D4AF37]/30 transition-all duration-300 hover:shadow-[0_0_30px_rgba(212,175,55,0.1)]">
                  {/* Cover Image */}
                  <div className="relative aspect-[16/9] bg-gradient-to-br from-[#D4AF37]/20 to-purple-600/20 overflow-hidden">
                    <div className="absolute inset-0 flex items-center justify-center">
                      <BookOpen className="w-12 h-12 text-[#D4AF37]/40" />
                    </div>
                  </div>

                  {/* Content */}
                  <div className="p-6">
                    {/* Tags */}
                    <div className="flex flex-wrap gap-2 mb-3">
                      {post.tags.slice(0, 3).map((tag) => (
                        <span
                          key={tag}
                          className="text-xs px-2.5 py-1 rounded-full bg-[#D4AF37]/10 text-[#D4AF37] border border-[#D4AF37]/20"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>

                    <h2 className="text-xl font-serif font-bold text-white group-hover:text-[#D4AF37] transition-colors mb-2 line-clamp-2">
                      {post.title}
                    </h2>
                    <p className="text-sm text-platinum-400 mb-4 line-clamp-3">
                      {post.description}
                    </p>

                    {/* Meta */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4 text-xs text-platinum-500">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" />
                          {new Date(post.publishedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          {post.readingTime}
                        </span>
                      </div>
                      <ArrowRight className="w-4 h-4 text-[#D4AF37] opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                  </div>
                </div>
              </Link>
            </motion.article>
          ))}
        </div>

        {/* CTA */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="text-center mt-20 p-10 rounded-2xl border border-white/10 bg-white/[0.02]"
        >
          <h2 className="text-2xl font-serif font-bold mb-3">Ready to Try It Yourself?</h2>
          <p className="text-platinum-400 mb-6">Transform any book into a cinematic movie experience in minutes.</p>
          <Link
            href="/signup"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-gradient-to-r from-[#D4AF37] to-[#F4D03F] text-black font-semibold text-sm"
          >
            Get Started Free <ArrowRight className="w-4 h-4" />
          </Link>
        </motion.div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/5 py-8 mt-16">
        <div className="max-w-5xl mx-auto px-4 text-center text-xs text-platinum-600">
          © {new Date().getFullYear()} Semona&apos;s Dreams. All rights reserved. Patent Pending.
        </div>
      </footer>
    </div>
  );
}
