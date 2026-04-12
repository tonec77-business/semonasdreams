'use client';

import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useMemo } from 'react';
import { Header } from '../components/header';
import { CloudBackground } from '../components/cloud-background';
import { HummingbirdBackground } from '../components/hummingbird-bg';
import { GitBranch, Book, ChevronRight, Sparkles, Loader2, Search, ArrowUpDown, X } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

interface BookItem {
  id: string;
  title: string;
  author: string;
  coverImageUrl?: string;
  totalChapters: number;
  createdAt?: string;
}

type SortOption = 'title-asc' | 'title-desc' | 'author-asc' | 'author-desc' | 'chapters-desc' | 'chapters-asc' | 'newest' | 'oldest';

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: 'title-asc', label: 'Title A → Z' },
  { value: 'title-desc', label: 'Title Z → A' },
  { value: 'author-asc', label: 'Author A → Z' },
  { value: 'author-desc', label: 'Author Z → A' },
  { value: 'chapters-desc', label: 'Most Chapters' },
  { value: 'chapters-asc', label: 'Fewest Chapters' },
  { value: 'newest', label: 'Newest First' },
  { value: 'oldest', label: 'Oldest First' },
];

export default function WhatIfContent() {
  const { data: session, status } = useSession() || {};
  const router = useRouter();
  const [books, setBooks] = useState<BookItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('title-asc');
  const [showSortDropdown, setShowSortDropdown] = useState(false);

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login');
    }
  }, [status, router]);

  useEffect(() => {
    if (status === 'authenticated') {
      fetchBooks();
    }
  }, [status]);

  const fetchBooks = async () => {
    try {
      const res = await fetch('/api/books');
      const data = await res.json();
      setBooks(data.books || []);
    } catch (err) {
      console.error('Failed to fetch books:', err);
    } finally {
      setLoading(false);
    }
  };

  const filteredAndSorted = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    let result = books;

    // Filter by search query
    if (q) {
      result = result.filter(b =>
        b.title.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q)
      );
    }

    // Sort
    const sorted = [...result];
    switch (sortBy) {
      case 'title-asc': sorted.sort((a, b) => a.title.localeCompare(b.title)); break;
      case 'title-desc': sorted.sort((a, b) => b.title.localeCompare(a.title)); break;
      case 'author-asc': sorted.sort((a, b) => a.author.localeCompare(b.author)); break;
      case 'author-desc': sorted.sort((a, b) => b.author.localeCompare(a.author)); break;
      case 'chapters-desc': sorted.sort((a, b) => b.totalChapters - a.totalChapters); break;
      case 'chapters-asc': sorted.sort((a, b) => a.totalChapters - b.totalChapters); break;
      case 'newest': sorted.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')); break;
      case 'oldest': sorted.sort((a, b) => (a.createdAt || '').localeCompare(b.createdAt || '')); break;
    }
    return sorted;
  }, [books, searchQuery, sortBy]);

  if (status === 'loading' || loading) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-amber-400 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white">
      <CloudBackground />
      <HummingbirdBackground variant="dark" />
      <Header />

      <main className="relative z-10 pt-24 pb-16 px-4">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-500/20 to-amber-500/20 rounded-full border border-purple-500/30 mb-6">
              <GitBranch className="w-4 h-4 text-purple-400" />
              <span className="text-sm text-purple-300">Branching Narratives</span>
            </div>
            <h1 className="text-4xl md:text-5xl font-serif font-bold mb-4">
              <span className="bg-gradient-to-r from-purple-400 via-amber-400 to-purple-400 bg-clip-text text-transparent">
                What If?
              </span>
            </h1>
            <p className="text-lg text-white/60 max-w-2xl mx-auto">
              Explore alternate storylines. Choose a book to discover key plot points where
              the story could have gone differently, then generate your own "What If" videos.
            </p>
          </div>

          {/* Book Selection */}
          {books.length === 0 ? (
            <div className="text-center py-16">
              <Book className="w-16 h-16 text-white/20 mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-2">No Books Yet</h3>
              <p className="text-white/60 mb-6">Upload a book to start exploring alternate storylines</p>
              <Link
                href="/books"
                className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-amber-500 to-amber-600 rounded-lg font-medium hover:from-amber-400 hover:to-amber-500 transition-all"
              >
                <Book className="w-5 h-5" />
                Upload a Book
              </Link>
            </div>
          ) : (
            <>
              {/* Search & Sort Toolbar */}
              <div className="flex flex-col sm:flex-row gap-3 mb-8">
                {/* Search */}
                <div className="relative flex-1">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-platinum-500 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="Search by title or author..."
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-10 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder:text-platinum-600 focus:border-purple-500/50 focus:outline-none focus:bg-white/[0.07] transition-all text-sm"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-0.5 rounded-full hover:bg-white/10 text-platinum-500 transition-all"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {/* Sort dropdown */}
                <div className="relative">
                  <button
                    onClick={() => setShowSortDropdown(!showSortDropdown)}
                    className="flex items-center gap-2 px-4 py-3 rounded-xl bg-white/5 border border-white/10 hover:border-white/20 text-sm text-platinum-300 transition-all whitespace-nowrap"
                  >
                    <ArrowUpDown className="w-4 h-4 text-purple-400" />
                    {SORT_OPTIONS.find(o => o.value === sortBy)?.label}
                  </button>
                  {showSortDropdown && (
                    <>
                      <div className="fixed inset-0 z-40" onClick={() => setShowSortDropdown(false)} />
                      <div className="absolute right-0 top-full mt-2 z-50 w-48 py-1 rounded-xl bg-[#1a1a1a] border border-white/10 shadow-2xl overflow-hidden">
                        {SORT_OPTIONS.map(opt => (
                          <button
                            key={opt.value}
                            onClick={() => { setSortBy(opt.value); setShowSortDropdown(false); }}
                            className={`w-full text-left px-4 py-2.5 text-sm transition-colors ${
                              sortBy === opt.value
                                ? 'bg-purple-500/20 text-purple-300'
                                : 'text-platinum-400 hover:bg-white/5 hover:text-white'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Results count */}
              {searchQuery && (
                <p className="text-sm text-platinum-500 mb-4">
                  {filteredAndSorted.length} book{filteredAndSorted.length !== 1 ? 's' : ''} found
                  {searchQuery && <> for &ldquo;<span className="text-purple-400">{searchQuery}</span>&rdquo;</>}
                </p>
              )}

              {/* Book Grid or Empty Search */}
              {filteredAndSorted.length === 0 ? (
                <div className="text-center py-16">
                  <Search className="w-12 h-12 text-white/20 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No books match your search</h3>
                  <p className="text-white/60 text-sm">Try different keywords or <button onClick={() => setSearchQuery('')} className="text-purple-400 underline hover:text-purple-300">clear the search</button></p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredAndSorted.map((book) => (
                    <Link
                      key={book.id}
                      href={`/what-if/${book.id}`}
                      className="group relative bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl overflow-hidden hover:border-purple-500/50 hover:bg-white/10 transition-all duration-300"
                    >
                      {/* Cover Image */}
                      <div className="aspect-[3/4] relative bg-gradient-to-br from-purple-900/50 to-amber-900/50">
                        {book.coverImageUrl ? (
                          <Image
                            src={book.coverImageUrl}
                            alt={book.title}
                            fill
                            className="object-cover"
                          />
                        ) : (
                          <div className="absolute inset-0 flex items-center justify-center">
                            <Book className="w-16 h-16 text-white/20" />
                          </div>
                        )}
                        {/* Hover Overlay */}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-center pb-8">
                          <div className="flex items-center gap-2 text-purple-400">
                            <GitBranch className="w-5 h-5" />
                            <span className="font-medium">Explore Branches</span>
                            <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                          </div>
                        </div>
                      </div>

                      {/* Info */}
                      <div className="p-4">
                        <h3 className="font-semibold text-lg mb-1 line-clamp-1 group-hover:text-amber-400 transition-colors">
                          {book.title}
                        </h3>
                        <p className="text-sm text-white/60 mb-2">{book.author}</p>
                        <div className="flex items-center gap-2 text-xs text-white/40">
                          <Sparkles className="w-3 h-3" />
                          <span>{book.totalChapters} chapter{book.totalChapters !== 1 ? 's' : ''}</span>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}
