'use client';

import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Header } from '../components/header';
import { CloudBackground } from '../components/cloud-background';
import { HummingbirdBackground } from '../components/hummingbird-bg';
import { GitBranch, Book, ChevronRight, Sparkles, Loader2 } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

interface BookItem {
  id: string;
  title: string;
  author: string;
  coverImageUrl?: string;
  totalChapters: number;
}

export default function WhatIfContent() {
  const { data: session, status } = useSession() || {};
  const router = useRouter();
  const [books, setBooks] = useState<BookItem[]>([]);
  const [loading, setLoading] = useState(true);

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
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {books.map((book) => (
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
        </div>
      </main>
    </div>
  );
}
