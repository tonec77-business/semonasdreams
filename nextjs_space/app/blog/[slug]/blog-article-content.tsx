'use client';

import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { Calendar, Clock, ArrowLeft, ArrowRight, BookOpen, Share2 } from 'lucide-react';
import type { BlogPost } from '@/lib/blog-data';
import { CloudBackground } from '../../components/cloud-background';
import { HummingbirdBackground } from '../../components/hummingbird-bg';
import { useState } from 'react';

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
          <Link href="/blog" className="text-sm text-[#D4AF37] hover:text-[#F4D03F] transition-colors">Blog</Link>
          <Link href="/login" className="text-sm text-platinum-300 hover:text-white transition-colors">Sign In</Link>
          <Link href="/signup" className="hidden sm:inline-flex px-4 py-2 rounded-lg text-sm font-medium bg-gradient-to-r from-gold-400 to-gold-500 text-black">
            Get Started
          </Link>
        </div>
      </div>
    </header>
  );
}

function MarkdownRenderer({ content }: { content: string }) {
  const lines = content.trim().split('\n');
  const elements: React.ReactNode[] = [];
  let key = 0;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) {
      elements.push(<div key={key++} className="h-4" />);
    } else if (trimmed.startsWith('## ')) {
      elements.push(
        <h2 key={key++} className="text-2xl font-serif font-bold text-white mt-10 mb-4">
          {trimmed.slice(3)}
        </h2>
      );
    } else if (trimmed.startsWith('### ')) {
      elements.push(
        <h3 key={key++} className="text-xl font-serif font-bold text-[#D4AF37] mt-8 mb-3">
          {trimmed.slice(4)}
        </h3>
      );
    } else if (trimmed.startsWith('- ')) {
      elements.push(
        <li key={key++} className="text-platinum-300 leading-relaxed ml-4 list-disc">
          {renderInline(trimmed.slice(2))}
        </li>
      );
    } else if (/^\d+\.\s/.test(trimmed)) {
      const text = trimmed.replace(/^\d+\.\s/, '');
      elements.push(
        <li key={key++} className="text-platinum-300 leading-relaxed ml-4 list-decimal">
          {renderInline(text)}
        </li>
      );
    } else {
      elements.push(
        <p key={key++} className="text-platinum-300 leading-relaxed mb-4">
          {renderInline(trimmed)}
        </p>
      );
    }
  }

  return <div className="prose-custom">{elements}</div>;
}

function renderInline(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={i} className="text-white font-semibold">{part.slice(2, -2)}</strong>;
    }
    return part;
  });
}

export function BlogArticleContent({ post, relatedPosts }: { post: BlogPost; relatedPosts: BlogPost[] }) {
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    const url = typeof window !== 'undefined' ? window.location.href : '';
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white relative">
      <CloudBackground />
      <HummingbirdBackground />
      <LandingHeader />

      <main className="relative z-10 max-w-3xl mx-auto px-4 py-12">
        {/* Back link */}
        <Link
          href="/blog"
          className="inline-flex items-center gap-2 text-sm text-platinum-400 hover:text-[#D4AF37] transition-colors mb-8"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Blog
        </Link>

        <motion.article
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          {/* Tags */}
          <div className="flex flex-wrap gap-2 mb-4">
            {post.tags.map((tag) => (
              <span
                key={tag}
                className="text-xs px-2.5 py-1 rounded-full bg-[#D4AF37]/10 text-[#D4AF37] border border-[#D4AF37]/20"
              >
                {tag}
              </span>
            ))}
          </div>

          {/* Title */}
          <h1 className="text-3xl sm:text-4xl font-serif font-bold mb-4 leading-tight">
            {post.title}
          </h1>

          {/* Meta */}
          <div className="flex items-center gap-4 text-sm text-platinum-500 mb-8 pb-8 border-b border-white/10">
            <span className="flex items-center gap-1.5">
              <Calendar className="w-4 h-4" />
              {new Date(post.publishedAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
            </span>
            <span className="flex items-center gap-1.5">
              <Clock className="w-4 h-4" />
              {post.readingTime}
            </span>
            <button
              onClick={handleShare}
              className="ml-auto flex items-center gap-1.5 hover:text-[#D4AF37] transition-colors"
            >
              <Share2 className="w-4 h-4" />
              {copied ? 'Copied!' : 'Share'}
            </button>
          </div>

          {/* Article Body */}
          <MarkdownRenderer content={post.content} />

          {/* Author */}
          <div className="mt-12 p-6 rounded-2xl border border-white/10 bg-white/[0.02] flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#D4AF37] to-[#F4D03F] flex items-center justify-center">
              <BookOpen className="w-6 h-6 text-black" />
            </div>
            <div>
              <p className="text-sm font-medium text-white">{post.author}</p>
              <p className="text-xs text-platinum-500">Building the future of AI storytelling</p>
            </div>
          </div>
        </motion.article>

        {/* Related Posts */}
        {relatedPosts.length > 0 && (
          <section className="mt-16">
            <h2 className="text-xl font-serif font-bold mb-6">Continue Reading</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {relatedPosts.map((related) => (
                <Link key={related.slug} href={`/blog/${related.slug}`}>
                  <div className="p-5 rounded-xl border border-white/10 bg-white/[0.02] hover:border-[#D4AF37]/30 transition-all group">
                    <h3 className="text-base font-serif font-bold text-white group-hover:text-[#D4AF37] transition-colors mb-2 line-clamp-2">
                      {related.title}
                    </h3>
                    <p className="text-xs text-platinum-500 mb-3 line-clamp-2">{related.description}</p>
                    <span className="text-xs text-[#D4AF37] flex items-center gap-1">
                      Read more <ArrowRight className="w-3 h-3" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* CTA */}
        <div className="text-center mt-16 p-8 rounded-2xl border border-white/10 bg-white/[0.02]">
          <h2 className="text-xl font-serif font-bold mb-2">Transform Your Books Into Movies</h2>
          <p className="text-sm text-platinum-400 mb-5">Experience the technology we write about — turn any book into a cinematic experience.</p>
          <Link
            href="/signup"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-gradient-to-r from-[#D4AF37] to-[#F4D03F] text-black font-semibold text-sm"
          >
            Get Started Free <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </main>

      <footer className="relative z-10 border-t border-white/5 py-8 mt-16">
        <div className="max-w-3xl mx-auto px-4 text-center text-xs text-platinum-600">
          © {new Date().getFullYear()} Semona&apos;s Dreams. All rights reserved. Patent Pending.
        </div>
      </footer>
    </div>
  );
}
