"use client";
import { useSession } from 'next-auth/react';
import { useRouter, useParams } from 'next/navigation';
import { useEffect, useState, useCallback } from 'react';
import { Header } from '../../components/header';
import { CloudBackground } from '../../components/cloud-background';
import { HummingbirdBackground } from '../../components/hummingbird-bg';
import Link from 'next/link';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Loader2, ArrowLeft, Heart, PenTool, User, Calendar, Lock, Crown,
  ChevronDown, ChevronUp, Sparkles, CheckCircle, Send, X
} from 'lucide-react';

interface CommunityChapter {
  id: string;
  chapterNumber: number;
  title: string;
  content: string;
  authorId: string | null;
  authorName: string;
  isAIGenerated: boolean;
  likes: number;
  createdAt: string;
}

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
  chapters: CommunityChapter[];
}

export function CommunityBookContent() {
  const { data: session, status: authStatus } = useSession() || {};
  const router = useRouter();
  const params = useParams();
  const bookId = params?.id as string;

  const [loading, setLoading] = useState(true);
  const [book, setBook] = useState<CommunityBook | null>(null);
  const [canContribute, setCanContribute] = useState(false);
  const [userPlan, setUserPlan] = useState('dreamer');
  const [isActive, setIsActive] = useState(false);
  const [expandedChapters, setExpandedChapters] = useState<Set<number>>(new Set([1]));
  const [showContributeModal, setShowContributeModal] = useState(false);
  const [contributeTitle, setContributeTitle] = useState('');
  const [contributeContent, setContributeContent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [likedChapters, setLikedChapters] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (authStatus === 'unauthenticated') router.replace('/login');
  }, [authStatus, router]);

  const fetchBook = useCallback(async () => {
    try {
      const res = await fetch(`/api/book-club/${bookId}`);
      if (res.ok) {
        const data = await res.json();
        setBook(data.book);
        setCanContribute(data.canContribute);
        setUserPlan(data.userPlan);
        setIsActive(data.isActive);
      } else {
        router.replace('/book-club');
      }
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  }, [bookId, router]);

  useEffect(() => {
    if (authStatus === 'authenticated' && bookId) fetchBook();
  }, [authStatus, bookId, fetchBook]);

  const toggleChapter = (num: number) => {
    setExpandedChapters(prev => {
      const next = new Set(prev);
      if (next.has(num)) next.delete(num);
      else next.add(num);
      return next;
    });
  };

  const handleLike = async (chapterId: string) => {
    if (likedChapters.has(chapterId)) return;
    try {
      const res = await fetch('/api/book-club/like', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chapterId }),
      });
      if (res.ok) {
        setLikedChapters(prev => new Set([...prev, chapterId]));
        setBook(prev => {
          if (!prev) return prev;
          return {
            ...prev,
            chapters: prev.chapters.map(c =>
              c.id === chapterId ? { ...c, likes: c.likes + 1 } : c
            ),
          };
        });
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSubmitChapter = async () => {
    if (!contributeContent.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/book-club/contribute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookId,
          title: contributeTitle.trim() || undefined,
          content: contributeContent.trim(),
        }),
      });
      if (res.ok) {
        setSubmitSuccess(true);
        setTimeout(() => {
          setShowContributeModal(false);
          setContributeTitle('');
          setContributeContent('');
          setSubmitSuccess(false);
          fetchBook();
        }, 1500);
      } else {
        const err = await res.json();
        alert(err.error || 'Failed to submit');
      }
    } catch (err) {
      console.error(err);
      alert('Failed to submit chapter');
    }
    setSubmitting(false);
  };

  if (authStatus === 'loading' || loading) {
    return <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-gold-400" /></div>;
  }

  if (!book) return null;

  const nextChapterNum = book.chapters.length + 1;

  return (
    <div className="min-h-screen bg-[#0a0a0a] relative overflow-hidden">
      <CloudBackground variant="dark" />
      <HummingbirdBackground variant="dark" />
      <div className="relative z-10">
        <Header />
        <main className="max-w-4xl mx-auto px-4 py-8">
          <Link href="/book-club" className="inline-flex items-center gap-1 text-sm text-platinum-500 hover:text-gold-400 mb-6 transition-all">
            <ArrowLeft className="w-4 h-4" /> Back to Book Club
          </Link>

          {/* Book Header */}
          <div className="grid md:grid-cols-[200px_1fr] gap-6 mb-8">
            {/* Cover */}
            <div className="aspect-[2/3] relative rounded-xl overflow-hidden bg-white/5">
              {book.coverImageUrl ? (
                <Image src={book.coverImageUrl} alt={book.title} fill className="object-cover" />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center text-platinum-600">
                  <PenTool className="w-16 h-16" />
                </div>
              )}
            </div>

            {/* Info */}
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                  book.status === 'active'
                    ? 'bg-green-500/20 text-green-400'
                    : 'bg-platinum-500/20 text-platinum-400'
                }`}>
                  {book.status === 'active' ? 'Active' : 'Completed'}
                </span>
                <span className="text-xs text-platinum-500 flex items-center gap-1">
                  <Calendar className="w-3 h-3" /> Week {book.weekNumber}, {book.year}
                </span>
              </div>
              <h1 className="text-3xl font-bold text-white mb-2 font-formal">{book.title}</h1>
              <p className="text-platinum-400 mb-4">{book.synopsis}</p>

              <div className="flex items-center gap-4 text-sm text-platinum-500 mb-6">
                <span className="flex items-center gap-1">
                  <PenTool className="w-4 h-4" /> {book.chapters.length} chapters
                </span>
                <span className="capitalize bg-white/5 px-2 py-1 rounded-lg">{book.genre}</span>
              </div>

              {/* Contribute Button */}
              {isActive && (
                <div>
                  {canContribute ? (
                    <button
                      onClick={() => setShowContributeModal(true)}
                      className="flex items-center gap-2 px-6 py-3 rounded-xl bg-gold-500 text-black font-semibold hover:bg-gold-400 transition-all"
                    >
                      <PenTool className="w-5 h-5" /> Write Chapter {nextChapterNum}
                    </button>
                  ) : (
                    <div className="bg-gold-500/10 border border-gold-500/30 rounded-xl p-4">
                      <div className="flex items-center gap-2 text-gold-400 mb-2">
                        <Lock className="w-5 h-5" />
                        <span className="font-semibold">Upgrade to Contribute</span>
                      </div>
                      <p className="text-sm text-platinum-400 mb-3">
                        Only Storyteller, Visionary, and Studio members can add chapters.
                      </p>
                      <Link href="/pricing" className="text-sm text-gold-400 hover:text-gold-300 flex items-center gap-1">
                        <Crown className="w-4 h-4" /> View Plans
                      </Link>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Chapters */}
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <PenTool className="w-5 h-5 text-gold-400" /> Chapters
            </h2>

            {book.chapters.map((chapter) => (
              <motion.div
                key={chapter.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="bg-[#111111] border border-white/5 rounded-xl overflow-hidden"
              >
                {/* Chapter Header */}
                <button
                  onClick={() => toggleChapter(chapter.chapterNumber)}
                  className="w-full px-5 py-4 flex items-center justify-between hover:bg-white/[0.02] transition-all"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-8 h-8 rounded-lg bg-gold-500/20 flex items-center justify-center text-gold-400 font-semibold text-sm">
                      {chapter.chapterNumber}
                    </span>
                    <div className="text-left">
                      <h3 className="font-medium text-white">{chapter.title}</h3>
                      <p className="text-xs text-platinum-500 flex items-center gap-2">
                        {chapter.isAIGenerated ? (
                          <><Sparkles className="w-3 h-3" /> AI</>   
                        ) : (
                          <><User className="w-3 h-3" /> {chapter.authorName}</>
                        )}
                        <span className="flex items-center gap-1">
                          <Heart className="w-3 h-3" /> {chapter.likes}
                        </span>
                      </p>
                    </div>
                  </div>
                  {expandedChapters.has(chapter.chapterNumber) ? (
                    <ChevronUp className="w-5 h-5 text-platinum-500" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-platinum-500" />
                  )}
                </button>

                {/* Chapter Content */}
                <AnimatePresence>
                  {expandedChapters.has(chapter.chapterNumber) && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="px-5 pb-5">
                        <div className="border-t border-white/5 pt-4">
                          <div className="prose prose-invert max-w-none text-platinum-300 leading-relaxed whitespace-pre-wrap">
                            {chapter.content}
                          </div>
                          <div className="flex items-center gap-3 mt-4 pt-4 border-t border-white/5">
                            <button
                              onClick={() => handleLike(chapter.id)}
                              disabled={likedChapters.has(chapter.id)}
                              className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm transition-all ${
                                likedChapters.has(chapter.id)
                                  ? 'bg-rose-500/20 text-rose-400'
                                  : 'bg-white/5 text-platinum-400 hover:bg-white/10'
                              }`}
                            >
                              <Heart className={`w-4 h-4 ${likedChapters.has(chapter.id) ? 'fill-current' : ''}`} />
                              {chapter.likes}
                            </button>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            ))}
          </div>
        </main>
      </div>

      {/* Contribute Modal */}
      <AnimatePresence>
        {showContributeModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setShowContributeModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-[#111111] border border-white/10 rounded-2xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              {submitSuccess ? (
                <div className="text-center py-8">
                  <CheckCircle className="w-16 h-16 text-green-400 mx-auto mb-4" />
                  <h3 className="text-xl font-bold text-white mb-2">Chapter Submitted!</h3>
                  <p className="text-platinum-400">Your contribution has been added to the story.</p>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="text-xl font-bold text-white">Write Chapter {nextChapterNum}</h3>
                    <button
                      onClick={() => setShowContributeModal(false)}
                      className="p-2 rounded-lg hover:bg-white/5 text-platinum-400"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-platinum-400 mb-2">Chapter Title (optional)</label>
                      <input
                        type="text"
                        value={contributeTitle}
                        onChange={(e) => setContributeTitle(e.target.value)}
                        placeholder={`Chapter ${nextChapterNum}: ...`}
                        className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder:text-platinum-600 focus:border-gold-400 focus:ring-1 focus:ring-gold-400 outline-none transition-all"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-platinum-400 mb-2">Your Chapter</label>
                      <textarea
                        value={contributeContent}
                        onChange={(e) => setContributeContent(e.target.value)}
                        rows={12}
                        placeholder="Continue the story... (minimum 100 characters)"
                        className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder:text-platinum-600 focus:border-gold-400 focus:ring-1 focus:ring-gold-400 outline-none transition-all resize-none"
                      />
                      <div className="flex justify-between text-xs text-platinum-500 mt-2">
                        <span>{contributeContent.length} characters</span>
                        <span>{contributeContent.length < 100 ? `${100 - contributeContent.length} more needed` : '✓ Ready'}</span>
                      </div>
                    </div>

                    <div className="flex gap-3 pt-4">
                      <button
                        onClick={() => setShowContributeModal(false)}
                        className="flex-1 px-4 py-3 rounded-xl bg-white/5 text-platinum-300 hover:bg-white/10 transition-all"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={handleSubmitChapter}
                        disabled={submitting || contributeContent.length < 100}
                        className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gold-500 text-black font-semibold hover:bg-gold-400 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                      >
                        {submitting ? (
                          <Loader2 className="w-5 h-5 animate-spin" />
                        ) : (
                          <><Send className="w-5 h-5" /> Submit Chapter</>
                        )}
                      </button>
                    </div>
                  </div>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
