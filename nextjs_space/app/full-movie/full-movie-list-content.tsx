"use client";
import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
import { Film, Loader2, Clock, CheckCircle2, AlertCircle, Clapperboard, ArrowRight, BookOpen, Trash2 } from 'lucide-react';
import { CloudBackground } from '../components/cloud-background';
import { HummingbirdBackground } from '../components/hummingbird-bg';

interface FullMovieItem {
  id: string;
  title: string;
  status: string;
  progress: number;
  totalChapters: number;
  completedChapters: number;
  videoUrl?: string;
  thumbnailUrl?: string;
  currentStep?: string;
  createdAt: string;
  book: {
    id: string;
    title: string;
    author: string;
    coverImageUrl?: string;
  };
  chapterProjects: {
    id: string;
    chapterTitle: string;
    status: string;
  }[];
}

export function FullMovieListContent() {
  const { data: session, status } = useSession() || {};
  const router = useRouter();
  const [movies, setMovies] = useState<FullMovieItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (status === 'unauthenticated') router.push('/login');
  }, [status, router]);

  useEffect(() => {
    if (status !== 'authenticated') return;
    fetch('/api/full-movie')
      .then(r => r.json())
      .then(d => setMovies(d.movies || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [status]);

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this movie? Individual chapter videos will remain.')) return;
    await fetch(`/api/full-movie/${id}`, { method: 'DELETE' });
    setMovies(prev => prev.filter(m => m.id !== id));
  };

  const statusIcon = (s: string) => {
    switch (s) {
      case 'completed': return <CheckCircle2 className="w-4 h-4 text-emerald-400" />;
      case 'generating': case 'assembling': return <Loader2 className="w-4 h-4 text-gold-400 animate-spin" />;
      case 'failed': return <AlertCircle className="w-4 h-4 text-red-400" />;
      default: return <Clock className="w-4 h-4 text-platinum-500" />;
    }
  };

  const statusLabel = (s: string) => {
    switch (s) {
      case 'completed': return 'Complete';
      case 'generating': return 'Generating...';
      case 'assembling': return 'Assembling...';
      case 'failed': return 'Failed';
      case 'queued': return 'Queued';
      default: return 'Draft';
    }
  };

  if (status === 'loading' || loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#0a0a0a]">
        <Loader2 className="w-8 h-8 animate-spin text-gold-400" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] relative overflow-hidden">
      <CloudBackground />
      <HummingbirdBackground variant="dark" />
      <div className="relative z-10 max-w-5xl mx-auto px-4 py-12">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-white flex items-center gap-3">
              <Clapperboard className="w-8 h-8 text-gold-400" />
              Full Movies
            </h1>
            <p className="text-platinum-500 mt-1">Your full-length AI movie adaptations</p>
          </div>
          <Link href="/books" className="px-5 py-2.5 rounded-xl bg-gold-400 text-black font-semibold text-sm hover:bg-gold-300 transition-all flex items-center gap-2">
            <Film className="w-4 h-4" /> New Movie
          </Link>
        </div>

        {movies.length === 0 ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-20">
            <Clapperboard className="w-16 h-16 text-platinum-600 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-white mb-2">No movies yet</h2>
            <p className="text-platinum-500 mb-6 max-w-md mx-auto">
              Create your first full-length AI movie by selecting a book and choosing Full Movie Mode.
              Available exclusively for Studio tier subscribers.
            </p>
            <Link href="/books" className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gold-400 text-black font-semibold hover:bg-gold-300 transition-all">
              <BookOpen className="w-4 h-4" /> Browse Your Books
            </Link>
          </motion.div>
        ) : (
          <div className="space-y-4">
            {movies.map((movie, i) => (
              <motion.div
                key={movie.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className="bg-[#111111] border border-white/5 rounded-2xl p-5 hover:border-white/10 transition-all group"
              >
                <div className="flex items-start gap-4">
                  {movie.book.coverImageUrl ? (
                    <div className="w-16 h-20 relative rounded-lg overflow-hidden flex-shrink-0 bg-white/5">
                      <Image src={movie.book.coverImageUrl} alt={movie.book.title} fill className="object-cover" sizes="64px" />
                    </div>
                  ) : (
                    <div className="w-16 h-20 rounded-lg bg-white/5 flex items-center justify-center flex-shrink-0">
                      <Film className="w-6 h-6 text-platinum-600" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      {statusIcon(movie.status)}
                      <span className="text-xs text-platinum-500 font-medium">{statusLabel(movie.status)}</span>
                      {movie.status !== 'draft' && movie.status !== 'completed' && (
                        <span className="text-xs text-platinum-600">
                          {movie.completedChapters}/{movie.totalChapters} chapters
                        </span>
                      )}
                    </div>
                    <h3 className="text-lg font-semibold text-white truncate">{movie.title}</h3>
                    <p className="text-sm text-platinum-500 truncate">
                      {movie.book.title} by {movie.book.author} • {movie.totalChapters} chapters
                    </p>
                    {movie.currentStep && movie.status === 'generating' && (
                      <div className="mt-2">
                        <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                          <div className="h-full bg-gold-400 rounded-full transition-all duration-500" style={{ width: `${movie.progress}%` }} />
                        </div>
                        <p className="text-xs text-platinum-600 mt-1">{movie.currentStep}</p>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button
                      onClick={() => handleDelete(movie.id)}
                      className="p-2 rounded-lg text-platinum-600 hover:text-red-400 hover:bg-red-400/10 transition-all opacity-0 group-hover:opacity-100"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <Link
                      href={`/full-movie/${movie.id}`}
                      className="px-4 py-2 rounded-xl border border-white/10 text-sm text-white hover:border-gold-400/50 hover:text-gold-400 transition-all flex items-center gap-1.5"
                    >
                      {movie.status === 'completed' ? 'Watch' : movie.status === 'draft' ? 'Continue' : 'View'}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
