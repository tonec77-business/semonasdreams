"use client";
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Header } from '../components/header';
import { CloudBackground } from '../components/cloud-background';
import { HummingbirdBackground } from '../components/hummingbird-bg';
import Link from 'next/link';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Loader2, Users, BookOpen, Calendar, Heart, PenTool, Crown,
  Sparkles, Baby, Sword, Rocket, Skull, Search, Zap, ArrowRight, Filter
} from 'lucide-react';

interface CommunityBook {
  id: string;
  title: string;
  genre: string;
  weekNumber: number;
  year: number;
  status: string;
  synopsis: string;
  coverImageUrl: string;
  totalChapters: number;
  _count: { chapters: number };
  chapters: {
    id: string;
    chapterNumber: number;
    title: string;
    authorName: string;
    isAIGenerated: boolean;
    likes: number;
  }[];
}

const GENRE_CONFIG: Record<string, { icon: React.ElementType; label: string; color: string }> = {
  kids: { icon: Baby, label: "Children's", color: 'from-pink-500 to-orange-400' },
  fantasy: { icon: Sword, label: 'Fantasy', color: 'from-violet-500 to-purple-400' },
  romance: { icon: Heart, label: 'Romance', color: 'from-rose-500 to-pink-400' },
  mystery: { icon: Search, label: 'Mystery', color: 'from-slate-600 to-gray-500' },
  'sci-fi': { icon: Rocket, label: 'Sci-Fi', color: 'from-emerald-500 to-teal-400' },
  horror: { icon: Skull, label: 'Horror', color: 'from-red-600 to-rose-500' },
  adventure: { icon: Zap, label: 'Adventure', color: 'from-amber-500 to-yellow-400' },
};

export function BookClubContent() {
  const { data: session, status: authStatus } = useSession() || {};
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [books, setBooks] = useState<CommunityBook[]>([]);
  const [filter, setFilter] = useState<'current' | 'completed'>('current');
  const [selectedGenre, setSelectedGenre] = useState<string | null>(null);
  const [currentWeek, setCurrentWeek] = useState(0);
  const [currentYear, setCurrentYear] = useState(2026);
  const [startingWeek, setStartingWeek] = useState(false);
  const userRole = (session?.user as { role?: string })?.role;

  useEffect(() => {
    if (authStatus === 'unauthenticated') router.replace('/login');
  }, [authStatus, router]);

  useEffect(() => {
    if (authStatus === 'authenticated') fetchBooks();
  }, [authStatus, filter, selectedGenre]);

  const fetchBooks = async () => {
    setLoading(true);
    try {
      let url = `/api/book-club?filter=${filter}`;
      if (selectedGenre) url += `&genre=${selectedGenre}`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setBooks(data.books || []);
        setCurrentWeek(data.currentWeek);
        setCurrentYear(data.currentYear);
      }
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  const handleStartWeek = async () => {
    setStartingWeek(true);
    try {
      const res = await fetch('/api/book-club', { method: 'POST' });
      if (res.ok) {
        fetchBooks();
      } else {
        const err = await res.json();
        alert(err.error || 'Failed to start week');
      }
    } catch (err) {
      console.error(err);
    }
    setStartingWeek(false);
  };

  if (authStatus === 'loading') {
    return <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-gold-400" /></div>;
  }

  const currentBooks = books.filter(b => b.weekNumber === currentWeek && b.year === currentYear);
  const displayBooks = filter === 'current' ? currentBooks : books;

  return (
    <div className="min-h-screen bg-[#0a0a0a] relative overflow-hidden">
      <CloudBackground variant="dark" />
      <HummingbirdBackground variant="dark" />
      <div className="relative z-10">
        <Header />
        <main className="max-w-6xl mx-auto px-4 py-8">
          {/* Hero */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-10"
          >
            <div className="w-20 h-20 rounded-2xl bg-gold-500/20 flex items-center justify-center mx-auto mb-4">
              <Users className="w-10 h-10 text-gold-400" />
            </div>
            <h1 className="text-4xl font-bold text-white mb-3 font-formal">Book <span className="text-gold-400">Club</span></h1>
            <p className="text-platinum-400 max-w-2xl mx-auto mb-2">
              Weekly community stories — AI starts, you continue. One book per genre, new stories every week.
            </p>
            <div className="flex items-center justify-center gap-2 text-sm text-platinum-500">
              <Calendar className="w-4 h-4" />
              <span>Week {currentWeek}, {currentYear}</span>
            </div>
          </motion.div>

          {/* Admin: Start Week Button */}
          {userRole === 'admin' && filter === 'current' && currentBooks.length === 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="bg-gold-500/10 border border-gold-500/30 rounded-xl p-6 mb-8 text-center"
            >
              <Sparkles className="w-8 h-8 text-gold-400 mx-auto mb-3" />
              <h3 className="text-lg font-semibold text-white mb-2">Start This Week&apos;s Stories</h3>
              <p className="text-platinum-400 text-sm mb-4">Generate AI-started stories for all genres to kick off the week.</p>
              <button
                onClick={handleStartWeek}
                disabled={startingWeek}
                className="px-6 py-3 rounded-xl bg-gold-500 text-black font-semibold hover:bg-gold-400 disabled:opacity-70 transition-all"
              >
                {startingWeek ? <><Loader2 className="w-4 h-4 animate-spin inline mr-2" /> Generating...</> : 'Start Week\'s Books'}
              </button>
            </motion.div>
          )}

          {/* Filters */}
          <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
            <div className="flex gap-2">
              <button
                onClick={() => setFilter('current')}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  filter === 'current'
                    ? 'bg-gold-500 text-black'
                    : 'bg-white/5 text-platinum-400 hover:bg-white/10'
                }`}
              >
                This Week
              </button>
              <button
                onClick={() => setFilter('completed')}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  filter === 'completed'
                    ? 'bg-gold-500 text-black'
                    : 'bg-white/5 text-platinum-400 hover:bg-white/10'
                }`}
              >
                Completed
              </button>
            </div>

            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-platinum-500" />
              <select
                value={selectedGenre || ''}
                onChange={(e) => setSelectedGenre(e.target.value || null)}
                className="bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-platinum-300 focus:outline-none focus:border-gold-400"
              >
                <option value="">All Genres</option>
                {Object.entries(GENRE_CONFIG).map(([key, { label }]) => (
                  <option key={key} value={key}>{label}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Loading */}
          {loading && (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="w-8 h-8 animate-spin text-gold-400" />
            </div>
          )}

          {/* Empty State */}
          {!loading && displayBooks.length === 0 && (
            <div className="text-center py-20">
              <BookOpen className="w-16 h-16 text-platinum-600 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-white mb-2">No Stories Yet</h3>
              <p className="text-platinum-500">
                {filter === 'current'
                  ? "This week's stories haven't been started yet."
                  : 'No completed stories to show.'}
              </p>
            </div>
          )}

          {/* Book Grid */}
          {!loading && displayBooks.length > 0 && (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              <AnimatePresence>
                {displayBooks.map((book, i) => {
                  const genreConfig = GENRE_CONFIG[book.genre] || GENRE_CONFIG.fantasy;
                  const GenreIcon = genreConfig.icon;
                  return (
                    <motion.div
                      key={book.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ delay: i * 0.05 }}
                    >
                      <Link href={`/book-club/${book.id}`}>
                        <div className="bg-[#111111] border border-white/5 rounded-xl overflow-hidden hover:border-gold-500/30 transition-all group">
                          {/* Cover */}
                          <div className="aspect-[3/4] relative bg-gradient-to-br from-white/5 to-white/[0.02]">
                            {book.coverImageUrl ? (
                              <Image
                                src={book.coverImageUrl}
                                alt={book.title}
                                fill
                                className="object-cover group-hover:scale-105 transition-transform duration-500"
                              />
                            ) : (
                              <div className="absolute inset-0 flex items-center justify-center">
                                <GenreIcon className="w-16 h-16 text-platinum-700" />
                              </div>
                            )}
                            {/* Status Badge */}
                            <div className="absolute top-3 right-3">
                              <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                                book.status === 'active'
                                  ? 'bg-green-500/20 text-green-400'
                                  : 'bg-platinum-500/20 text-platinum-400'
                              }`}>
                                {book.status === 'active' ? 'Active' : 'Completed'}
                              </span>
                            </div>
                            {/* Genre Badge */}
                            <div className="absolute bottom-3 left-3">
                              <span className={`px-2 py-1 rounded-full text-xs font-medium bg-gradient-to-r ${genreConfig.color} text-white`}>
                                {genreConfig.label}
                              </span>
                            </div>
                          </div>

                          {/* Info */}
                          <div className="p-4">
                            <h3 className="font-semibold text-platinum-200 mb-1 line-clamp-1 group-hover:text-gold-400 transition-colors">
                              {book.title}
                            </h3>
                            <p className="text-sm text-platinum-400 line-clamp-2 mb-3">
                              {book.synopsis}
                            </p>
                            <div className="flex items-center justify-between text-xs text-platinum-500">
                              <span className="flex items-center gap-1">
                                <PenTool className="w-3 h-3" /> {book._count?.chapters || book.totalChapters} chapters
                              </span>
                              <span className="flex items-center gap-1">
                                <Calendar className="w-3 h-3" /> Week {book.weekNumber}
                              </span>
                            </div>
                          </div>
                        </div>
                      </Link>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          )}

          {/* Info Cards */}
          <div className="grid md:grid-cols-3 gap-6 mt-12">
            <div className="bg-[#111111] border border-white/5 rounded-xl p-6">
              <Sparkles className="w-8 h-8 text-gold-400 mb-3" />
              <h3 className="font-semibold text-white mb-2">AI-Started</h3>
              <p className="text-sm text-platinum-500">Every week, AI creates compelling opening chapters for each genre to spark your creativity.</p>
            </div>
            <div className="bg-[#111111] border border-white/5 rounded-xl p-6">
              <Crown className="w-8 h-8 text-gold-400 mb-3" />
              <h3 className="font-semibold text-white mb-2">Paid Contributors</h3>
              <p className="text-sm text-platinum-500">Storyteller, Visionary, and Studio members can add chapters and shape the story.</p>
            </div>
            <div className="bg-[#111111] border border-white/5 rounded-xl p-6">
              <BookOpen className="w-8 h-8 text-gold-400 mb-3" />
              <h3 className="font-semibold text-white mb-2">Read for Free</h3>
              <p className="text-sm text-platinum-500">Everyone can read completed stories. The best community tales, available to all.</p>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}