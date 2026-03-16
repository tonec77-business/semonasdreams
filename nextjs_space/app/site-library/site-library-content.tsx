"use client";
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useCallback } from 'react';
import { Header } from '../components/header';
import { CloudBackground } from '../components/cloud-background';
import { HummingbirdBackground } from '../components/hummingbird-bg';
import { BookOpen, Plus, Check, Loader2, Search, Library, Sparkles, BookMarked } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface SiteBook {
  id: string;
  title: string;
  author: string;
  genre: string | null;
  description: string | null;
  totalChapters: number;
  coverImageUrl: string | null;
  masterVideoUrl: string | null;
  isAdded: boolean;
}

export function SiteLibraryContent() {
  const { data: session, status } = useSession() || {};
  const router = useRouter();
  const [books, setBooks] = useState<SiteBook[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [togglingId, setTogglingId] = useState<string | null>(null);

  useEffect(() => {
    if (status === 'unauthenticated') router.replace('/login');
  }, [status, router]);

  const fetchBooks = useCallback(async () => {
    try {
      const res = await fetch('/api/site-library');
      if (res.ok) {
        const data = await res.json();
        setBooks(data?.books ?? []);
      }
    } catch (err) { console.error(err); }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (status === 'authenticated') fetchBooks();
  }, [status, fetchBooks]);

  const toggleBook = async (bookId: string, currentlyAdded: boolean) => {
    setTogglingId(bookId);
    try {
      const endpoint = currentlyAdded ? '/api/site-library/remove' : '/api/site-library/add';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookId }),
      });
      if (res.ok) {
        setBooks((prev) =>
          prev.map((b) => (b.id === bookId ? { ...b, isAdded: !currentlyAdded } : b))
        );
      }
    } catch (err) { console.error(err); }
    setTogglingId(null);
  };

  const filtered = books.filter((b) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      b.title?.toLowerCase().includes(q) ||
      b.author?.toLowerCase().includes(q) ||
      b.genre?.toLowerCase().includes(q)
    );
  });

  const addedCount = books.filter((b) => b.isAdded).length;

  if (status === 'loading' || status === 'unauthenticated') {
    return <div className="flex items-center justify-center min-h-screen bg-[#0a0a0a]"><Loader2 className="w-8 h-8 animate-spin text-gold-400" /></div>;
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] relative overflow-hidden">
      <CloudBackground variant="dark" />
      <HummingbirdBackground variant="dark" />
      <div className="relative z-10">
        <Header />
        <main className="max-w-6xl mx-auto px-4 py-8">
          {/* Header */}
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-8 gap-4">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500/20 to-gold-400/20 flex items-center justify-center">
                  <Library className="w-5 h-5 text-gold-400" />
                </div>
                <h1 className="text-3xl font-bold text-white">Site Library</h1>
              </div>
              <p className="text-platinum-500">Browse our curated collection of public domain classics. Add any book to your personal library to start creating.</p>
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-gold-400/10 border border-gold-400/20">
              <BookMarked className="w-4 h-4 text-gold-400" />
              <span className="text-sm text-gold-400 font-medium">{addedCount} in your library</span>
            </div>
          </div>

          {/* Search */}
          <div className="relative mb-8">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-platinum-600" />
            <input
              type="text"
              placeholder="Search by title, author, or genre..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-[#111111] border border-white/5 rounded-xl text-white placeholder:text-platinum-600 focus:outline-none focus:border-gold-400/30 transition-colors"
            />
          </div>

          {/* Book Grid */}
          {loading ? (
            <div className="flex items-center justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-gold-400" /></div>
          ) : filtered.length === 0 ? (
            <div className="bg-[#111111] border border-white/5 rounded-2xl p-12 text-center">
              <BookOpen className="w-12 h-12 text-platinum-700 mx-auto mb-4" />
              <h3 className="text-lg font-medium mb-2 text-white">{searchQuery ? 'No books match your search' : 'No public books available yet'}</h3>
              <p className="text-platinum-500">Check back soon for new additions.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              <AnimatePresence>
                {filtered.map((book, i) => (
                  <motion.div
                    key={book.id}
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.04 }}
                    className={`bg-[#111111] border rounded-2xl overflow-hidden transition-all hover:shadow-lg hover:shadow-gold-400/5 ${
                      book.isAdded ? 'border-gold-400/30' : 'border-white/5 hover:border-white/10'
                    }`}
                  >
                    {/* Book Visual */}
                    <div className="h-36 bg-gradient-to-br from-[#1a1a2e] to-[#16213e] relative flex items-center justify-center">
                      <BookOpen className="w-12 h-12 text-white/10" />
                      {book.isAdded && (
                        <div className="absolute top-3 right-3 w-7 h-7 rounded-full bg-gold-400 flex items-center justify-center shadow-lg shadow-gold-400/30">
                          <Check className="w-4 h-4 text-black" />
                        </div>
                      )}
                      {book.genre && (
                        <div className="absolute bottom-3 left-3 px-2.5 py-1 rounded-full bg-black/50 backdrop-blur-sm border border-white/10">
                          <span className="text-xs text-platinum-300">{book.genre}</span>
                        </div>
                      )}
                    </div>

                    {/* Book Info */}
                    <div className="p-5">
                      <h3 className="font-semibold text-white text-lg mb-1 line-clamp-1">{book.title}</h3>
                      <p className="text-sm text-platinum-400 mb-3">by {book.author}</p>
                      {book.description && (
                        <p className="text-sm text-platinum-500 mb-4 line-clamp-2">{book.description}</p>
                      )}
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-platinum-600">{book.totalChapters} chapter{book.totalChapters !== 1 ? 's' : ''}</span>
                        <button
                          onClick={() => toggleBook(book.id, book.isAdded)}
                          disabled={togglingId === book.id}
                          className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                            book.isAdded
                              ? 'bg-gold-400/10 text-gold-400 hover:bg-red-500/10 hover:text-red-400'
                              : 'bg-gold-400/10 text-gold-400 hover:bg-gold-400/20'
                          }`}
                        >
                          {togglingId === book.id ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : book.isAdded ? (
                            <><Check className="w-4 h-4" /><span>Added</span></>
                          ) : (
                            <><Plus className="w-4 h-4" /><span>Add to Library</span></>
                          )}
                        </button>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}

          {/* Tip */}
          {!loading && books.length > 0 && (
            <div className="mt-8 flex items-start gap-3 p-4 rounded-xl bg-purple-500/5 border border-purple-500/10">
              <Sparkles className="w-5 h-5 text-purple-400 flex-shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="font-medium text-purple-300 mb-1">How it works</p>
                <p className="text-platinum-500">Add books to your personal library, then head to <strong className="text-platinum-300">My Books</strong> to create cinematic videos, analyze adaptation scores, and more.</p>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
