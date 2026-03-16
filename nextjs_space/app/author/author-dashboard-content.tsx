"use client";
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useCallback } from 'react';
import { AuthorHeader } from '../components/author-header';
import { CloudBackground } from '../components/cloud-background';
import { HummingbirdBackground } from '../components/hummingbird-bg';
import { BookOpen, Upload, Eye, Film, TrendingUp, Clock, Plus, CalendarClock } from 'lucide-react';
import { motion } from 'framer-motion';
import Link from 'next/link';

interface BookStat {
  id: string;
  title: string;
  author: string;
  genre: string | null;
  status: string;
  totalChapters: number;
  downloadCount: number;
  projectCount: number;
  createdAt: string;
}

export function AuthorDashboardContent() {
  const { data: session, status } = useSession() || {};
  const router = useRouter();
  const [books, setBooks] = useState<BookStat[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchBooks = useCallback(async () => {
    try {
      const res = await fetch('/api/author/books');
      if (res.ok) {
        const data = await res.json();
        setBooks(data.books || []);
      }
    } catch (e) {
      console.error('Failed to fetch author books', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (status === 'unauthenticated') router.replace('/login');
    if (status === 'authenticated') fetchBooks();
  }, [status, router, fetchBooks]);

  if (status === 'loading' || loading) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-gold-400 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const totalBooks = books.length;
  const totalChapters = books.reduce((sum, b) => sum + b.totalChapters, 0);
  const totalProjects = books.reduce((sum, b) => sum + b.projectCount, 0);
  const activeBooks = books.filter(b => b.status === 'active').length;

  const stats = [
    { label: 'Total Books', value: totalBooks, icon: BookOpen, color: 'text-gold-400' },
    { label: 'Active', value: activeBooks, icon: TrendingUp, color: 'text-emerald-400' },
    { label: 'Chapters', value: totalChapters, icon: Eye, color: 'text-platinum-300' },
    { label: 'Video Projects', value: totalProjects, icon: Film, color: 'text-blue-400' },
  ];

  return (
    <div className="min-h-screen bg-[#0a0a0a] relative overflow-hidden">
      <CloudBackground variant="dark" />
      <HummingbirdBackground variant="dark" />
      <div className="relative z-10">
        <AuthorHeader />
        <main className="max-w-6xl mx-auto px-4 py-10">
          <div className="mb-10">
            <h1 className="text-3xl font-bold text-white font-formal mb-2">Author Dashboard</h1>
            <p className="text-platinum-500 font-formal">Manage your book catalog and track engagement</p>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
            {stats.map((stat, i) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                className="bg-[#111111] border border-white/10 rounded-xl p-5"
              >
                <stat.icon className={`w-5 h-5 ${stat.color} mb-2`} />
                <p className="text-2xl font-bold text-white font-formal">{stat.value}</p>
                <p className="text-xs text-platinum-500 font-formal">{stat.label}</p>
              </motion.div>
            ))}
          </div>

          {/* Quick Actions */}
          <div className="flex flex-wrap gap-3 mb-10">
            <Link
              href="/author/upload"
              className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-gold-500 to-gold-600 text-black rounded-lg text-sm font-formal font-semibold hover:from-gold-400 hover:to-gold-500 transition-all"
            >
              <Plus className="w-4 h-4" /> Upload New Book
            </Link>
            <Link
              href="/author/books"
              className="flex items-center gap-2 px-5 py-2.5 border border-white/20 text-white rounded-lg text-sm font-formal font-medium hover:bg-white/5 transition-all"
            >
              <BookOpen className="w-4 h-4" /> Manage Library
            </Link>
            <Link
              href="/author/chapter-drops"
              className="flex items-center gap-2 px-5 py-2.5 border border-gold-400/30 text-gold-400 rounded-lg text-sm font-formal font-medium hover:bg-gold-400/5 transition-all"
            >
              <CalendarClock className="w-4 h-4" /> Chapter Drops
            </Link>
          </div>

          {/* Recent Books */}
          <div>
            <h2 className="text-xl font-semibold text-white font-formal mb-4">Recent Uploads</h2>
            {books.length === 0 ? (
              <div className="bg-[#111111] border border-white/10 rounded-xl p-10 text-center">
                <Upload className="w-10 h-10 text-platinum-600 mx-auto mb-3" />
                <p className="text-platinum-400 font-formal mb-4">No books uploaded yet</p>
                <Link
                  href="/author/upload"
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-gold-500 to-gold-600 text-black rounded-lg text-sm font-formal font-semibold"
                >
                  <Plus className="w-4 h-4" /> Upload Your First Book
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {books.slice(0, 5).map((book, i) => (
                  <motion.div
                    key={book.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className="bg-[#111111] border border-white/10 rounded-xl p-5 flex items-center justify-between hover:border-gold-500/30 transition-all"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-lg bg-gold-500/10 flex items-center justify-center">
                        <BookOpen className="w-5 h-5 text-gold-400" />
                      </div>
                      <div>
                        <h3 className="text-white font-formal font-medium">{book.title}</h3>
                        <p className="text-xs text-platinum-500 font-formal">
                          {book.totalChapters} chapter{book.totalChapters !== 1 ? 's' : ''}
                          {book.genre ? ` · ${book.genre}` : ''}
                          {' · '}
                          <Clock className="w-3 h-3 inline" />{' '}
                          {new Date(book.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right hidden sm:block">
                        <p className="text-sm text-white font-formal">{book.projectCount}</p>
                        <p className="text-[10px] text-platinum-500">projects</p>
                      </div>
                      <span className={`px-2 py-1 rounded text-[10px] uppercase tracking-wider font-formal font-semibold ${
                        book.status === 'active' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-platinum-500/20 text-platinum-400'
                      }`}>
                        {book.status}
                      </span>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
