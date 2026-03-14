"use client";
import { useSession } from 'next-auth/react';
import { useRouter, useParams } from 'next/navigation';
import { useEffect, useState, useCallback } from 'react';
import { Header } from '../../components/header';
import { BookOpen, ChevronRight, Loader2, Mic, Play, ArrowLeft } from 'lucide-react';
import { motion } from 'framer-motion';
import Link from 'next/link';

interface Chapter {
  title: string;
  text: string;
}

interface BookData {
  id: string;
  title: string;
  author: string;
  totalChapters: number;
  chapterData: string;
}

export function BookDetailContent() {
  const { data: session, status } = useSession() || {};
  const router = useRouter();
  const params = useParams();
  const bookId = params?.id as string;
  const [book, setBook] = useState<BookData | null>(null);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedChapter, setSelectedChapter] = useState<number | null>(null);
  const [voiceStyle, setVoiceStyle] = useState('dramatic');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (status === 'unauthenticated') router.replace('/login');
  }, [status, router]);

  const fetchBook = useCallback(async () => {
    try {
      const res = await fetch(`/api/books/${bookId}`);
      if (res.ok) {
        const data = await res.json();
        const b = data?.book;
        setBook(b);
        try {
          const ch = JSON.parse(b?.chapterData ?? '[]');
          setChapters(ch ?? []);
        } catch { setChapters([]); }
      }
    } catch (err) { console.error(err); }
    setLoading(false);
  }, [bookId]);

  useEffect(() => {
    if (status === 'authenticated' && bookId) fetchBook();
  }, [status, bookId, fetchBook]);

  const handleCreateProject = async () => {
    if (selectedChapter === null || !book) return;
    const chapter = chapters?.[selectedChapter];
    if (!chapter) return;
    setCreating(true);
    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookId: book.id,
          chapterIndex: selectedChapter,
          chapterTitle: chapter.title,
          chapterText: chapter.text,
          voiceStyle,
          title: `${book.title} - ${chapter.title}`,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        router.push(`/projects/${data?.project?.id}`);
      }
    } catch (err) { console.error(err); }
    setCreating(false);
  };

  if (status === 'loading' || status === 'unauthenticated') {
    return <div className="flex items-center justify-center min-h-screen"><Loader2 className="w-8 h-8 animate-spin text-purple-400" /></div>;
  }

  return (
    <div className="min-h-screen">
      <Header />
      <main className="max-w-6xl mx-auto px-4 py-8">
        <Link href="/books" className="inline-flex items-center gap-1 text-sm text-gray-400 hover:text-purple-400 mb-6 transition-all">
          <ArrowLeft className="w-4 h-4" /> Back to Books
        </Link>

        {loading ? (
          <div className="flex items-center justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-purple-400" /></div>
        ) : !book ? (
          <div className="glass-card rounded-2xl p-12 text-center">
            <BookOpen className="w-12 h-12 text-gray-600 mx-auto mb-4" />
            <p className="text-gray-400">Book not found</p>
          </div>
        ) : (
          <>
            <div className="mb-8">
              <h1 className="text-3xl font-bold">{book?.title ?? 'Untitled'}</h1>
              <p className="text-gray-400 mt-1">by {book?.author ?? 'Unknown'} • {chapters?.length ?? 0} chapters</p>
            </div>

            {/* Voice Style Selection */}
            <div className="glass-card rounded-2xl p-6 mb-6">
              <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <Mic className="w-5 h-5 text-purple-400" /> Narration Voice Style
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {[
                  { id: 'dramatic', label: 'Dramatic Storytelling', desc: 'Cinematic, vivid narration with emotional depth' },
                  { id: 'neutral', label: 'Neutral Narrator', desc: 'Clear, professional, balanced delivery' },
                  { id: 'warm', label: 'Warm & Friendly', desc: 'Conversational, inviting, approachable tone' },
                ].map(v => (
                  <button key={v.id} onClick={() => setVoiceStyle(v.id)}
                    className={`p-4 rounded-xl text-left transition-all border-2 ${
                      voiceStyle === v.id
                        ? 'border-purple-500 bg-purple-500/10'
                        : 'border-gray-700/50 hover:border-gray-600 bg-gray-800/30'
                    }`}>
                    <p className="font-medium text-sm">{v.label}</p>
                    <p className="text-xs text-gray-400 mt-1">{v.desc}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Chapter Selection */}
            <div className="glass-card rounded-2xl p-6 mb-6">
              <h2 className="text-lg font-semibold mb-4">Select a Chapter</h2>
              <div className="space-y-2 max-h-96 overflow-y-auto scrollbar-hide">
                {chapters?.map?.((ch, i) => (
                  <motion.button key={i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.03 }}
                    onClick={() => setSelectedChapter(i)}
                    className={`w-full p-4 rounded-xl text-left transition-all flex items-center gap-3 ${
                      selectedChapter === i
                        ? 'bg-purple-500/15 border-2 border-purple-500'
                        : 'bg-gray-800/30 border-2 border-transparent hover:bg-gray-800/50'
                    }`}>
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${
                      selectedChapter === i ? 'bg-purple-600 text-white' : 'bg-gray-700/50 text-gray-400'
                    }`}>
                      <span className="text-sm font-bold">{i + 1}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium truncate">{ch?.title ?? `Chapter ${i + 1}`}</p>
                      <p className="text-xs text-gray-500 truncate">{(ch?.text ?? '').substring(0, 100)}...</p>
                    </div>
                    <ChevronRight className={`w-4 h-4 flex-shrink-0 ${selectedChapter === i ? 'text-purple-400' : 'text-gray-600'}`} />
                  </motion.button>
                )) ?? []}
              </div>
            </div>

            {/* Create Button */}
            {selectedChapter !== null && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                <button onClick={handleCreateProject} disabled={creating}
                  className="w-full md:w-auto flex items-center justify-center gap-2 px-8 py-4 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 disabled:opacity-50 text-white font-semibold text-lg transition-all shadow-2xl shadow-purple-600/30">
                  {creating ? <><Loader2 className="w-5 h-5 animate-spin" /> Creating Project...</> : <><Play className="w-5 h-5" /> Create Video Project</>}
                </button>
              </motion.div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
