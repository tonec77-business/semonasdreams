"use client";
import { useSession } from 'next-auth/react';
import { useRouter, useParams } from 'next/navigation';
import { useEffect, useState, useCallback } from 'react';
import { Header } from '../../components/header';
import { BookOpen, ChevronRight, Loader2, Mic, Play, ArrowLeft, Film, Sparkles, RefreshCw } from 'lucide-react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { CloudBackground } from '../../components/cloud-background';
import { HummingbirdBackground } from '../../components/hummingbird-bg';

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
  masterVideoUrl?: string | null;
  masterThumbnailUrl?: string | null;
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
  const [showCreateOwn, setShowCreateOwn] = useState(false);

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
    return <div className="flex items-center justify-center min-h-screen bg-[#0a0a0a]"><Loader2 className="w-8 h-8 animate-spin text-gold-400" /></div>;
  }

  const hasMasterVideo = !!book?.masterVideoUrl;

  return (
    <div className="min-h-screen bg-[#0a0a0a] relative overflow-hidden">
      <CloudBackground variant="dark" />
      <HummingbirdBackground variant="dark" />
      <div className="relative z-10">
      <Header />
      <main className="max-w-6xl mx-auto px-4 py-8">
        <Link href="/books" className="inline-flex items-center gap-1 text-sm text-platinum-500 hover:text-gold-400 mb-6 transition-all">
          <ArrowLeft className="w-4 h-4" /> Back to Books
        </Link>

        {loading ? (
          <div className="flex items-center justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-gold-400" /></div>
        ) : !book ? (
          <div className="bg-[#111111] border border-white/5 rounded-2xl p-12 text-center">
            <BookOpen className="w-12 h-12 text-platinum-700 mx-auto mb-4" />
            <p className="text-platinum-500">Book not found</p>
          </div>
        ) : (
          <>
            <div className="mb-8">
              <h1 className="text-3xl font-bold text-white">{book?.title ?? 'Untitled'}</h1>
              <p className="text-platinum-500 mt-1">by {book?.author ?? 'Unknown'} • {chapters?.length ?? 0} chapters</p>
            </div>

            {/* Master Video Section */}
            {hasMasterVideo && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
                <div className="bg-[#111111] border border-gold-400/20 rounded-2xl overflow-hidden">
                  <div className="p-5 border-b border-white/5 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gold-400/10 flex items-center justify-center">
                      <Film className="w-5 h-5 text-gold-400" />
                    </div>
                    <div>
                      <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                        Watch Now <Sparkles className="w-4 h-4 text-gold-400" />
                      </h2>
                      <p className="text-sm text-platinum-500">Cinematic adaptation ready to play</p>
                    </div>
                  </div>
                  <div className="relative aspect-video bg-black">
                    <video
                      controls
                      controlsList="nodownload"
                      poster={book.masterThumbnailUrl || undefined}
                      className="w-full h-full"
                      playsInline
                    >
                      <source src={book.masterVideoUrl!} type="video/mp4" />
                      Your browser does not support the video tag.
                    </video>
                  </div>
                </div>
              </motion.div>
            )}

            {/* Create My Version Toggle */}
            {hasMasterVideo && !showCreateOwn && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mb-8 text-center">
                <button
                  onClick={() => setShowCreateOwn(true)}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-gold-400/30 text-gold-400 hover:bg-gold-400/10 transition-all text-sm font-medium"
                >
                  <RefreshCw className="w-4 h-4" />
                  Create My Own Version
                </button>
                <p className="text-xs text-platinum-600 mt-2">Generate a unique cinematic interpretation for your profile</p>
              </motion.div>
            )}

            {/* Show chapter selection if no master video OR if user opted to create their own */}
            {(!hasMasterVideo || showCreateOwn) && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                {showCreateOwn && (
                  <div className="mb-4 flex items-center gap-2">
                    <button onClick={() => setShowCreateOwn(false)} className="text-sm text-platinum-500 hover:text-gold-400 transition-colors flex items-center gap-1">
                      <ArrowLeft className="w-3 h-3" /> Back to video
                    </button>
                  </div>
                )}

                {/* Voice Style Selection */}
                <div className="bg-[#111111] border border-white/5 rounded-2xl p-6 mb-6">
                  <h2 className="text-lg font-semibold mb-4 flex items-center gap-2 text-white">
                    <Mic className="w-5 h-5 text-gold-400" /> Narration Voice Style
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
                            ? 'border-gold-400 bg-gold-400/10'
                            : 'border-white/5 hover:border-white/10 bg-white/[0.02]'
                        }`}>
                        <p className="font-medium text-sm text-white">{v.label}</p>
                        <p className="text-xs text-platinum-500 mt-1">{v.desc}</p>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Chapter Selection */}
                <div className="bg-[#111111] border border-white/5 rounded-2xl p-6 mb-6">
                  <h2 className="text-lg font-semibold mb-4 text-white">Select a Chapter</h2>
                  <div className="space-y-2 max-h-96 overflow-y-auto scrollbar-hide">
                    {chapters?.map?.((ch, i) => (
                      <motion.button key={i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.03 }}
                        onClick={() => setSelectedChapter(i)}
                        className={`w-full p-4 rounded-xl text-left transition-all flex items-center gap-3 ${
                          selectedChapter === i
                            ? 'bg-gold-400/10 border-2 border-gold-400'
                            : 'bg-white/[0.02] border-2 border-transparent hover:bg-white/[0.04]'
                        }`}>
                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${
                          selectedChapter === i ? 'bg-gold-500 text-black' : 'bg-white/5 text-platinum-500'
                        }`}>
                          <span className="text-sm font-bold">{i + 1}</span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-medium truncate text-white">{ch?.title ?? `Chapter ${i + 1}`}</p>
                          <p className="text-xs text-platinum-600 truncate">{(ch?.text ?? '').substring(0, 100)}...</p>
                        </div>
                        <ChevronRight className={`w-4 h-4 flex-shrink-0 ${selectedChapter === i ? 'text-gold-400' : 'text-platinum-700'}`} />
                      </motion.button>
                    )) ?? []}
                  </div>
                </div>

                {/* Create Button */}
                {selectedChapter !== null && (
                  <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                    <button onClick={handleCreateProject} disabled={creating}
                      className="w-full md:w-auto flex items-center justify-center gap-2 px-8 py-4 rounded-xl bg-white text-black hover:bg-platinum-100 disabled:opacity-50 font-semibold text-lg transition-all">
                      {creating ? <><Loader2 className="w-5 h-5 animate-spin" /> Creating Project...</> : <><Play className="w-5 h-5" /> Create My Version</>}
                    </button>
                  </motion.div>
                )}
              </motion.div>
            )}
          </>
        )}
      </main>
      </div>
    </div>
  );
}
