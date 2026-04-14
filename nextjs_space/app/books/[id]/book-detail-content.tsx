"use client";
import { useSession } from 'next-auth/react';
import { useRouter, useParams } from 'next/navigation';
import { useEffect, useState, useCallback } from 'react';
import { Header } from '../../components/header';
import { BookOpen, ChevronRight, Loader2, Mic, Play, ArrowLeft, Film, Sparkles, RefreshCw, Globe, Palette, Lock, Zap, Wand2, Dna, Target, ImageIcon, Star, Clapperboard, Crown, Plus, Upload } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import { CloudBackground } from '../../components/cloud-background';
import { HummingbirdBackground } from '../../components/hummingbird-bg';
import Image from 'next/image';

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
  allowUserVideos?: boolean;
  userVideoMessage?: string | null;
  aestheticEngine?: string | null;
  adaptationScore?: number | null;
  posterUrl?: string | null;
}

interface AdaptationAnalysis {
  visual: number;
  dialogue: number;
  pacing: number;
  emotional: number;
  worldbuilding: number;
  overall: number;
  summary: string;
}

interface BookDnaData {
  genres: { name: string; value: number }[];
  moods: { name: string; value: number }[];
  themes: { name: string; value: number }[];
  pacing: { slow: number; medium: number; fast: number; climactic: number };
  visualStyle: { name: string; value: number }[];
  era: string;
  complexity: number;
  colorPalette: string[];
}

interface AestheticEngine {
  id: string;
  name: string;
  displayName: string;
  description: string;
  colorPalette: { primary: string; secondary: string; accent: string };
  isPremium: boolean;
  isLocked?: boolean;
}

interface LanguageOption {
  code: string;
  name: string;
  voice: string;
}

interface VoiceOption {
  voiceId: string;
  name: string;
  language: string;
  languageName: string;
  gender: 'male' | 'female';
  style?: string;
}

export function BookDetailContent() {
  const { data: session, status } = useSession() || {};
  const router = useRouter();
  const params = useParams();
  const bookId = params?.id as string;
  const [book, setBook] = useState<BookData | null>(null);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedChapters, setSelectedChapters] = useState<number[]>([]);
  const [voiceStyle, setVoiceStyle] = useState('dramatic');
  const [creating, setCreating] = useState(false);
  const [showCreateOwn, setShowCreateOwn] = useState(false);
  
  // Simple vs Advanced generator mode
  const [generatorMode, setGeneratorMode] = useState<'simple' | 'advanced' | 'fullmovie'>('simple');
  const [creatingMovie, setCreatingMovie] = useState(false);
  
  // Multi-language voice selection
  const [voiceMode, setVoiceMode] = useState<'auto' | 'manual'>('auto');
  const [selectedLanguage, setSelectedLanguage] = useState('en-US');
  const [selectedVoice, setSelectedVoice] = useState<string | null>(null);
  const [availableVoices, setAvailableVoices] = useState<VoiceOption[]>([]);
  const [detectedLanguage, setDetectedLanguage] = useState<{ language: string; languageName: string; confidence: number } | null>(null);
  const [detectingLanguage, setDetectingLanguage] = useState(false);
  
  // Aesthetic engines
  const [aestheticEngines, setAestheticEngines] = useState<AestheticEngine[]>([]);
  const [selectedAesthetic, setSelectedAesthetic] = useState<string | null>(null);
  const [isPaidUser, setIsPaidUser] = useState(false);

  // Adaptation Score
  const [adaptationScore, setAdaptationScore] = useState<AdaptationAnalysis | null>(null);
  const [scoreLoading, setScoreLoading] = useState(false);
  // Book DNA
  const [bookDna, setBookDna] = useState<BookDnaData | null>(null);
  const [dnaLoading, setDnaLoading] = useState(false);
  // Dream Cast Poster
  const [posterUrl, setPosterUrl] = useState<string | null>(null);
  const [posterLoading, setPosterLoading] = useState(false);
  const [posterError, setPosterError] = useState<string | null>(null);
  const [posterStyle, setPosterStyle] = useState('cinematic');
  // Active tab for insights
  const [activeInsight, setActiveInsight] = useState<'score' | 'dna' | 'poster'>('score');
  const [showScoreTooltip, setShowScoreTooltip] = useState(false);
  
  // Add chapters
  const [addingChapters, setAddingChapters] = useState(false);
  const [addChapterProgress, setAddChapterProgress] = useState('');
  const [addChapterError, setAddChapterError] = useState('');

  const handleAddChapters = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e?.target?.files;
    if (!files || files.length === 0 || !bookId) return;
    const imageExts = ['jpg', 'jpeg', 'png', 'webp'];
    const allExts = [...Array.from(files)].map(f => f.name?.split?.('.')?.pop?.()?.toLowerCase?.() ?? '');
    const allImages = allExts.every(ext => imageExts.includes(ext));

    if (!allImages && files.length > 1) {
      setAddChapterError('Multiple files only supported for images. Upload one document at a time.');
      return;
    }
    if (allExts.some(ext => !['pdf', 'txt', 'epub', ...imageExts].includes(ext))) {
      setAddChapterError('Supported: PDF, TXT, EPUB, JPG, PNG, WEBP');
      return;
    }
    setAddChapterError('');
    setAddingChapters(true);

    try {
      // Upload all files to S3
      const uploaded: { fileName: string; fileType: string; cloud_storage_path: string }[] = [];
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const ext = file.name?.split?.('.')?.pop?.()?.toLowerCase?.() ?? '';
        setAddChapterProgress(allImages ? `Uploading image ${i + 1} of ${files.length}...` : 'Uploading file...');

        const presignRes = await fetch('/api/upload/presigned', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ fileName: file.name, contentType: file.type || 'application/octet-stream', isPublic: false }),
        });
        if (!presignRes.ok) throw new Error('Failed to get upload URL');
        const { uploadUrl, cloud_storage_path } = await presignRes.json();

        const hdrs: Record<string, string> = { 'Content-Type': file.type || 'application/octet-stream' };
        if (uploadUrl?.includes?.('content-disposition')) hdrs['Content-Disposition'] = 'attachment';
        const uploadRes = await fetch(uploadUrl, { method: 'PUT', headers: hdrs, body: file });
        if (!uploadRes.ok) throw new Error(`Failed to upload ${file.name}`);
        uploaded.push({ fileName: file.name, fileType: ext, cloud_storage_path });
      }

      setAddChapterProgress(allImages ? `Reading text from ${uploaded.length} image${uploaded.length > 1 ? 's' : ''}...` : 'Processing and merging chapters...');

      const patchBody = allImages && uploaded.length > 1
        ? { images: uploaded }
        : { fileName: uploaded[0].fileName, fileType: uploaded[0].fileType, cloud_storage_path: uploaded[0].cloud_storage_path };

      const patchRes = await fetch(`/api/books/${bookId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patchBody),
      });
      if (!patchRes.ok) {
        const errData = await patchRes.json().catch(() => ({}));
        throw new Error(errData?.error ?? 'Failed to add chapters');
      }
      const result = await patchRes.json();
      setAddChapterProgress(`Added ${result.newChaptersAdded} chapter${result.newChaptersAdded !== 1 ? 's' : ''}!`);
      await fetchBook();
      setTimeout(() => setAddChapterProgress(''), 3000);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to add chapters';
      setAddChapterError(msg);
    } finally {
      setAddingChapters(false);
      if (e?.target) e.target.value = '';
    }
  };

  // Don't redirect unauthenticated users — public books are viewable without login

  const fetchBook = useCallback(async () => {
    try {
      const res = await fetch(`/api/books/${bookId}`);
      if (res.ok) {
        const data = await res.json();
        const b = data?.book;
        setBook(b);
        if (b?.aestheticEngine) {
          setSelectedAesthetic(b.aestheticEngine);
        }
        try {
          const ch = JSON.parse(b?.chapterData ?? '[]');
          // Normalize: some books use 'content' instead of 'text'
          const normalized = (ch ?? []).map((c: Record<string, unknown>) => ({
            ...c,
            text: c.text ?? c.content ?? '',
          }));
          setChapters(normalized);
        } catch { setChapters([]); }
      }
    } catch (err) { console.error(err); }
    setLoading(false);
  }, [bookId]);

  // Fetch voices
  const fetchVoices = useCallback(async () => {
    try {
      const res = await fetch('/api/voices');
      if (res.ok) {
        const data = await res.json();
        setAvailableVoices(data.voices || []);
      }
    } catch (err) { console.error(err); }
  }, []);

  // Fetch aesthetic engines
  const fetchAestheticEngines = useCallback(async () => {
    try {
      const res = await fetch('/api/aesthetic-engines');
      if (res.ok) {
        const data = await res.json();
        setAestheticEngines(data.engines || []);
        setIsPaidUser(data.isPaidUser || false);
      }
    } catch (err) { console.error(err); }
  }, []);

  // Fetch existing adaptation score + book DNA + poster on load
  useEffect(() => {
    if (!bookId || status !== 'authenticated') return;
    // Adaptation score
    fetch(`/api/books/${bookId}/adaptation-score`).then(r => r.ok ? r.json() : null).then(d => {
      if (d?.analysis) setAdaptationScore(d.analysis);
    }).catch(() => {});
    // Book DNA
    fetch(`/api/books/${bookId}/book-dna`).then(r => r.ok ? r.json() : null).then(d => {
      if (d?.dna) setBookDna(d.dna);
    }).catch(() => {});
    // Poster
    fetch(`/api/books/${bookId}/dream-poster`).then(r => r.ok ? r.json() : null).then(d => {
      if (d?.posterUrl) setPosterUrl(d.posterUrl);
    }).catch(() => {});
  }, [bookId, status]);

  const generateAdaptationScore = async () => {
    setScoreLoading(true);
    try {
      const res = await fetch(`/api/books/${bookId}/adaptation-score`, { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        setAdaptationScore(data.analysis);
      }
    } catch (err) { console.error(err); }
    setScoreLoading(false);
  };

  const generateBookDna = async () => {
    setDnaLoading(true);
    try {
      const res = await fetch(`/api/books/${bookId}/book-dna`, { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        setBookDna(data.dna);
      }
    } catch (err) { console.error(err); }
    setDnaLoading(false);
  };

  const generatePoster = async () => {
    setPosterLoading(true);
    setPosterError(null);
    try {
      const res = await fetch(`/api/books/${bookId}/dream-poster`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ style: posterStyle }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.posterUrl) {
        setPosterUrl(data.posterUrl);
      } else {
        const msg = data?.error || 'Failed to generate poster. Please try again.';
        setPosterError(msg);
      }
    } catch (err) {
      console.error(err);
      setPosterError('Something went wrong. Please try again.');
    }
    setPosterLoading(false);
  };

  // Auto-detect language from chapter text
  const detectLanguage = useCallback(async (text: string) => {
    if (!text || text.length < 50) return;
    setDetectingLanguage(true);
    try {
      const res = await fetch('/api/language-detect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: text.slice(0, 2000) }),
      });
      if (res.ok) {
        const data = await res.json();
        setDetectedLanguage({
          language: data.language,
          languageName: data.languageName,
          confidence: data.confidence,
        });
        if (voiceMode === 'auto' && data.suggestedVoice) {
          setSelectedLanguage(data.language);
          setSelectedVoice(data.suggestedVoice);
        }
      }
    } catch (err) { console.error(err); }
    setDetectingLanguage(false);
  }, [voiceMode]);

  useEffect(() => {
    if (status === 'loading') return;
    if (bookId) {
      fetchBook();
      if (status === 'authenticated') {
        fetchVoices();
        fetchAestheticEngines();
      }
    }
  }, [status, bookId, fetchBook, fetchVoices, fetchAestheticEngines]);

  // When chapters are selected, detect language from first selected
  useEffect(() => {
    if (selectedChapters.length > 0 && chapters[selectedChapters[0]]?.text) {
      detectLanguage(chapters[selectedChapters[0]].text);
    }
  }, [selectedChapters, chapters, detectLanguage]);

  // Filter voices by selected language
  const filteredVoices = availableVoices.filter(v => v.language === selectedLanguage);
  const uniqueLanguages = Array.from(new Set(availableVoices.map(v => v.language))).sort();

  // Toggle chapter selection
  const toggleChapter = (index: number) => {
    setSelectedChapters(prev => {
      if (prev.includes(index)) return prev.filter(i => i !== index);
      if (generatorMode === 'fullmovie' && prev.length >= 12) return prev;
      return [...prev, index];
    });
  };

  const selectAllChapters = (maxCount?: number) => {
    const indices = chapters.map((_, i) => i);
    setSelectedChapters(maxCount ? indices.slice(0, maxCount) : indices);
  };

  const deselectAllChapters = () => {
    setSelectedChapters([]);
  };

  // Simple mode: create projects for ALL chapters with defaults, redirect to dashboard
  const handleSimpleGenerate = async () => {
    if (!book || chapters.length === 0) return;
    setCreating(true);
    try {
      const allChapters = chapters.map((ch, i) => ({
        index: i,
        title: ch.title || `Chapter ${i + 1}`,
        text: ch.text,
      }));
      const res = await fetch('/api/projects/batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookId: book.id,
          chapters: allChapters,
          voiceStyle: 'dramatic',
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const project = data?.project || data?.projects?.[0];
        if (project?.id) {
          router.push(`/projects/${project.id}?auto=true`);
        } else {
          router.push('/dashboard?batch=created');
        }
      }
    } catch (err) { console.error(err); }
    setCreating(false);
  };

  // Advanced mode: create a single combined project for selected chapters with custom settings
  const handleAdvancedGenerate = async () => {
    if (selectedChapters.length === 0 || !book) return;
    setCreating(true);
    try {
      const selectedChapterData = selectedChapters
        .sort((a, b) => a - b)
        .map(i => ({
          index: i,
          title: chapters[i]?.title || `Chapter ${i + 1}`,
          text: chapters[i]?.text || '',
        }));

      const res = await fetch('/api/projects/batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookId: book.id,
          chapters: selectedChapterData,
          voiceStyle,
          voiceConfig: selectedVoice ? {
            voiceName: selectedVoice,
            language: selectedLanguage,
          } : null,
          aestheticEngine: selectedAesthetic,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const project = data?.project || data?.projects?.[0];
        if (project?.id) {
          router.push(`/projects/${project.id}?auto=true`);
        } else {
          router.push('/dashboard?batch=created');
        }
      }
    } catch (err) { console.error(err); }
    setCreating(false);
  };

  // Full Movie Mode: create a full movie from selected chapters
  const handleFullMovieGenerate = async () => {
    if (!book || selectedChapters.length < 2) return;
    setCreatingMovie(true);
    try {
      const res = await fetch('/api/full-movie', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookId: book.id,
          title: `${book.title} — Full Movie`,
          chapterIndices: selectedChapters.sort((a, b) => a - b),
          voiceStyle,
          pacing: 'balanced',
          sceneCount: 6,
          aestheticEngine: selectedAesthetic,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        router.push(`/full-movie/${data.movie.id}`);
      } else {
        const err = await res.json();
        alert(err.error || 'Failed to create movie. Studio tier required.');
      }
    } catch (err) {
      console.error(err);
      alert('Failed to create movie.');
    }
    setCreatingMovie(false);
  };

  // Check if user can create their own version
  const canCreateOwnVersion = book?.allowUserVideos !== false;

  if (status === 'loading') {
    return <div className="flex items-center justify-center min-h-screen bg-[#0a0a0a]"><Loader2 className="w-8 h-8 animate-spin text-gold-400" /></div>;
  }

  const isAuthenticated = status === 'authenticated';

  const hasMasterVideo = !!book?.masterVideoUrl;

  return (
    <div className="min-h-screen bg-[#0a0a0a] relative overflow-hidden">
      <CloudBackground variant="dark" />
      <HummingbirdBackground variant="dark" />
      <div className="relative z-10">
      <Header />
      <main className="max-w-6xl mx-auto px-4 py-8">
        <Link href={isAuthenticated ? "/books" : "/site-library"} className="inline-flex items-center gap-1 text-sm text-platinum-500 hover:text-gold-400 mb-6 transition-all">
          <ArrowLeft className="w-4 h-4" /> {isAuthenticated ? 'Back to Books' : 'Browse Library'}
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
              <div className="flex items-start gap-4 flex-wrap">
                <div className="flex-1 min-w-0">
                  <h1 className="text-3xl font-bold text-white">{book?.title ?? 'Untitled'}</h1>
                  <div className="flex items-center gap-3 mt-1 flex-wrap">
                    <p className="text-platinum-500">by {book?.author ?? 'Unknown'} • {chapters?.length ?? 0} chapter{chapters?.length !== 1 ? 's' : ''}</p>
                    <label className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                      addingChapters ? 'bg-gold-400/10 text-gold-400' : 'bg-white/5 text-platinum-400 hover:bg-gold-400/10 hover:text-gold-400'
                    }`}>
                      <input type="file" accept=".pdf,.txt,.epub,.jpg,.jpeg,.png,.webp" multiple onChange={handleAddChapters} disabled={addingChapters} className="hidden" />
                      {addingChapters ? (
                        <><Loader2 className="w-3 h-3 animate-spin" /> {addChapterProgress}</>
                      ) : (
                        <><Plus className="w-3 h-3" /> Add Chapters</>
                      )}
                    </label>
                    {addChapterProgress && !addingChapters && (
                      <span className="text-xs text-green-400">{addChapterProgress}</span>
                    )}
                    {addChapterError && (
                      <span className="text-xs text-red-400">{addChapterError}</span>
                    )}
                  </div>
                </div>
                {adaptationScore && (
                  <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="flex-shrink-0 relative"
                    onMouseEnter={() => setShowScoreTooltip(true)}
                    onMouseLeave={() => setShowScoreTooltip(false)}
                  >
                    <button
                      type="button"
                      aria-label="View adaptation score breakdown"
                      onClick={() => {
                        setShowScoreTooltip(prev => !prev);
                        setActiveInsight('score');
                        setTimeout(() => {
                          document.getElementById('ai-insights-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }, 100);
                      }}
                      className={`w-16 h-16 rounded-2xl flex flex-col items-center justify-center border-2 cursor-pointer transition-transform hover:scale-105 ${adaptationScore.overall >= 80 ? 'border-green-400 bg-green-400/10' : adaptationScore.overall >= 60 ? 'border-gold-400 bg-gold-400/10' : 'border-orange-400 bg-orange-400/10'}`}
                    >
                      <span className="text-xl font-bold text-white">{adaptationScore.overall}</span>
                      <span className="text-[9px] text-platinum-400 uppercase tracking-wider">Score</span>
                    </button>
                    <AnimatePresence>
                      {showScoreTooltip && (
                        <motion.div
                          initial={{ opacity: 0, y: 6, scale: 0.95 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: 6, scale: 0.95 }}
                          transition={{ duration: 0.15 }}
                          className="absolute right-0 top-[calc(100%+8px)] z-50 w-56 bg-[#1a1a1a] border border-white/10 rounded-xl shadow-2xl p-3 pointer-events-none sm:pointer-events-auto"
                        >
                          <div className="absolute -top-1.5 right-5 w-3 h-3 bg-[#1a1a1a] border-l border-t border-white/10 rotate-45" />
                          <p className="text-[10px] text-platinum-400 uppercase tracking-wider mb-2 font-semibold">Score Breakdown</p>
                          {[
                            { label: 'Visual', value: adaptationScore.visual, color: 'bg-blue-500' },
                            { label: 'Dialogue', value: adaptationScore.dialogue, color: 'bg-purple-500' },
                            { label: 'Pacing', value: adaptationScore.pacing, color: 'bg-gold-400' },
                            { label: 'Emotional', value: adaptationScore.emotional, color: 'bg-rose-500' },
                            { label: 'World', value: adaptationScore.worldbuilding, color: 'bg-emerald-500' },
                          ].map(cat => (
                            <div key={cat.label} className="flex items-center gap-2 mb-1.5 last:mb-0">
                              <span className="text-[11px] text-platinum-300 w-16">{cat.label}</span>
                              <div className="flex-1 h-1.5 bg-white/10 rounded-full overflow-hidden">
                                <div className={cat.color + ' h-full rounded-full'} style={{ width: cat.value + '%' }} />
                              </div>
                              <span className="text-[11px] text-white font-medium w-6 text-right">{cat.value}</span>
                            </div>
                          ))}
                          <p className="text-[10px] text-platinum-500 mt-2 text-center">Tap to view full analysis</p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                )}
              </div>
            </div>

            {/* AI Insights Panel */}
            <motion.div id="ai-insights-panel" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
              <div className="bg-[#111111] border border-white/5 rounded-2xl overflow-hidden">
                {/* Tab Navigation */}
                <div className="flex border-b border-white/5">
                  {[
                    { key: 'score' as const, label: 'Adaptation Score', icon: Target, color: 'text-green-400' },
                    { key: 'dna' as const, label: 'Book DNA', icon: Dna, color: 'text-purple-400' },
                    { key: 'poster' as const, label: 'Dream Poster', icon: ImageIcon, color: 'text-gold-400' },
                  ].map(tab => (
                    <button key={tab.key} onClick={() => setActiveInsight(tab.key)}
                      className={`flex-1 flex items-center justify-center gap-2 py-3.5 text-sm font-medium transition-all ${activeInsight === tab.key ? `${tab.color} bg-white/5 border-b-2 border-current` : 'text-platinum-500 hover:text-white'}`}>
                      <tab.icon className="w-4 h-4" />
                      <span className="hidden sm:inline">{tab.label}</span>
                    </button>
                  ))}
                </div>

                <div className="p-5">
                  {/* Adaptation Score Tab */}
                  {activeInsight === 'score' && (
                    <div>
                      {!adaptationScore ? (
                        <div className="text-center py-6">
                          <Target className="w-10 h-10 text-green-400/40 mx-auto mb-3" />
                          <h3 className="text-lg font-semibold text-white mb-2">Adaptation Score</h3>
                          <p className="text-sm text-platinum-500 mb-4 max-w-md mx-auto">AI analyzes your book&apos;s cinematic potential across visual, dialogue, pacing, emotional depth, and world-building dimensions.</p>
                          <button onClick={generateAdaptationScore} disabled={scoreLoading}
                            className="px-6 py-2.5 rounded-xl bg-green-500/10 border border-green-500/20 text-green-400 hover:bg-green-500/20 transition-all disabled:opacity-50 text-sm font-medium">
                            {scoreLoading ? <><Loader2 className="w-4 h-4 animate-spin inline mr-2" />Analyzing...</> : <><Sparkles className="w-4 h-4 inline mr-2" />Generate Score</>}
                          </button>
                        </div>
                      ) : (
                        <div>
                          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-4">
                            {[
                              { label: 'Visual', value: adaptationScore.visual, color: 'bg-blue-500' },
                              { label: 'Dialogue', value: adaptationScore.dialogue, color: 'bg-purple-500' },
                              { label: 'Pacing', value: adaptationScore.pacing, color: 'bg-gold-400' },
                              { label: 'Emotional', value: adaptationScore.emotional, color: 'bg-rose-500' },
                              { label: 'World', value: adaptationScore.worldbuilding, color: 'bg-emerald-500' },
                            ].map(cat => (
                              <div key={cat.label} className="bg-white/[0.03] rounded-xl p-3 text-center">
                                <div className="text-2xl font-bold text-white mb-1">{cat.value}</div>
                                <div className="text-[10px] text-platinum-500 uppercase tracking-wider mb-2">{cat.label}</div>
                                <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                                  <div className={`h-full ${cat.color} rounded-full transition-all`} style={{ width: `${cat.value}%` }} />
                                </div>
                              </div>
                            ))}
                          </div>
                          {adaptationScore.summary && (
                            <div className="bg-white/[0.02] rounded-xl p-4 border border-white/5">
                              <p className="text-sm text-platinum-300 italic">&ldquo;{adaptationScore.summary}&rdquo;</p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Book DNA Tab */}
                  {activeInsight === 'dna' && (
                    <div>
                      {!bookDna ? (
                        <div className="text-center py-6">
                          <Dna className="w-10 h-10 text-purple-400/40 mx-auto mb-3" />
                          <h3 className="text-lg font-semibold text-white mb-2">Book DNA</h3>
                          <p className="text-sm text-platinum-500 mb-4 max-w-md mx-auto">Discover your book&apos;s unique fingerprint — genres, moods, themes, pacing, and visual palette decoded by AI.</p>
                          <button onClick={generateBookDna} disabled={dnaLoading}
                            className="px-6 py-2.5 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400 hover:bg-purple-500/20 transition-all disabled:opacity-50 text-sm font-medium">
                            {dnaLoading ? <><Loader2 className="w-4 h-4 animate-spin inline mr-2" />Sequencing...</> : <><Dna className="w-4 h-4 inline mr-2" />Decode DNA</>}
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          {/* Color Palette */}
                          {bookDna.colorPalette?.length > 0 && (
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-platinum-500 uppercase tracking-wider mr-2">Palette</span>
                              {bookDna.colorPalette.map((c, i) => (
                                <div key={i} className="w-8 h-8 rounded-lg border border-white/10" style={{ backgroundColor: c }} title={c} />
                              ))}
                              {bookDna.era && <span className="ml-auto text-xs text-platinum-400 bg-white/5 px-2 py-1 rounded-full">{bookDna.era}</span>}
                            </div>
                          )}
                          {/* Genres + Moods + Themes */}
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            {[
                              { label: 'Genres', data: bookDna.genres, color: 'bg-blue-500' },
                              { label: 'Moods', data: bookDna.moods, color: 'bg-rose-500' },
                              { label: 'Themes', data: bookDna.themes, color: 'bg-emerald-500' },
                            ].map(section => (
                              <div key={section.label} className="bg-white/[0.03] rounded-xl p-3">
                                <h4 className="text-xs text-platinum-400 uppercase tracking-wider mb-2">{section.label}</h4>
                                {section.data?.map((item, i) => (
                                  <div key={i} className="flex items-center gap-2 mb-1.5">
                                    <span className="text-xs text-platinum-300 flex-1 truncate">{item.name}</span>
                                    <span className="text-[10px] text-platinum-500 w-7 text-right">{item.value}</span>
                                    <div className="w-16 h-1.5 bg-white/10 rounded-full overflow-hidden">
                                      <div className={`h-full ${section.color} rounded-full`} style={{ width: `${item.value}%` }} />
                                    </div>
                                  </div>
                                ))}
                              </div>
                            ))}
                          </div>
                          {/* Pacing */}
                          {bookDna.pacing && (
                            <div className="bg-white/[0.03] rounded-xl p-3">
                              <h4 className="text-xs text-platinum-400 uppercase tracking-wider mb-2">Pacing Profile</h4>
                              <div className="flex h-6 rounded-lg overflow-hidden">
                                {Object.entries(bookDna.pacing).map(([key, val]) => {
                                  const colors: Record<string, string> = { slow: 'bg-blue-600', medium: 'bg-emerald-500', fast: 'bg-orange-500', climactic: 'bg-red-500' };
                                  return val > 0 ? (
                                    <div key={key} className={`${colors[key] || 'bg-gray-500'} flex items-center justify-center`} style={{ width: `${val}%` }}>
                                      <span className="text-[9px] text-white font-medium">{key} {val}%</span>
                                    </div>
                                  ) : null;
                                })}
                              </div>
                            </div>
                          )}
                          {/* Complexity */}
                          {bookDna.complexity && (
                            <div className="flex items-center gap-3 bg-white/[0.03] rounded-xl p-3">
                              <span className="text-xs text-platinum-400 uppercase tracking-wider">Complexity</span>
                              <div className="flex-1 h-2 bg-white/10 rounded-full overflow-hidden">
                                <div className="h-full bg-gradient-to-r from-green-500 via-yellow-500 to-red-500 rounded-full" style={{ width: `${bookDna.complexity}%` }} />
                              </div>
                              <span className="text-sm text-white font-semibold">{bookDna.complexity}/100</span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Dream Poster Tab */}
                  {activeInsight === 'poster' && (
                    <div>
                      {!posterUrl ? (
                        <div className="text-center py-6">
                          <ImageIcon className="w-10 h-10 text-gold-400/40 mx-auto mb-3" />
                          <h3 className="text-lg font-semibold text-white mb-2">Dream Cast Poster</h3>
                          <p className="text-sm text-platinum-500 mb-4 max-w-md mx-auto">Generate a stunning AI movie poster for your book in various cinematic styles.</p>
                          <div className="flex flex-wrap justify-center gap-2 mb-4">
                            {[
                              { id: 'cinematic', label: '🎬 Cinematic' },
                              { id: 'noir', label: '🌑 Film Noir' },
                              { id: 'anime', label: '🎌 Anime' },
                              { id: 'vintage', label: '🎞️ Vintage' },
                              { id: 'minimalist', label: '⬜ Minimalist' },
                            ].map(s => (
                              <button key={s.id} onClick={() => setPosterStyle(s.id)}
                                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${posterStyle === s.id ? 'bg-gold-400/20 text-gold-400 border border-gold-400/30' : 'bg-white/5 text-platinum-400 border border-white/10 hover:border-white/20'}`}>
                                {s.label}
                              </button>
                            ))}
                          </div>
                          <button onClick={generatePoster} disabled={posterLoading}
                            className="px-6 py-2.5 rounded-xl bg-gold-400/10 border border-gold-400/20 text-gold-400 hover:bg-gold-400/20 transition-all disabled:opacity-50 text-sm font-medium">
                            {posterLoading ? <><Loader2 className="w-4 h-4 animate-spin inline mr-2" />Generating Poster...</> : <><ImageIcon className="w-4 h-4 inline mr-2" />Generate Poster</>}
                          </button>
                          {posterError && (
                            <div className="mt-3 px-4 py-2.5 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm text-center">
                              {posterError}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="text-center">
                          <div className="relative mx-auto max-w-sm aspect-[2/3] bg-gray-900 rounded-xl overflow-hidden border border-white/10 shadow-2xl">
                            <Image src={posterUrl} alt={`Movie poster for ${book?.title}`} fill className="object-cover" unoptimized />
                          </div>
                          <div className="mt-4 flex justify-center gap-3">
                            <button onClick={() => { setPosterUrl(null); }} className="px-4 py-2 rounded-lg bg-white/5 text-platinum-400 text-sm hover:bg-white/10 transition-all border border-white/10">
                              <RefreshCw className="w-3.5 h-3.5 inline mr-1" /> New Style
                            </button>
                            <a href={posterUrl} target="_blank" rel="noopener noreferrer" download className="px-4 py-2 rounded-lg bg-gold-400/10 text-gold-400 text-sm hover:bg-gold-400/20 transition-all border border-gold-400/20">
                              <Star className="w-3.5 h-3.5 inline mr-1" /> Download
                            </a>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </motion.div>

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

            {/* Instant Gratification vs Create Own Choice */}
            {hasMasterVideo && !showCreateOwn && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mb-8">
                {canCreateOwnVersion ? (
                  <div className="bg-[#111111] border border-white/5 rounded-2xl p-6">
                    <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                      <Zap className="w-5 h-5 text-gold-400" /> Choose Your Experience
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Instant Gratification - Watch Now */}
                      <div className="p-4 rounded-xl border-2 border-gold-400 bg-gold-400/5">
                        <div className="flex items-center gap-2 mb-2">
                          <Play className="w-5 h-5 text-gold-400" />
                          <span className="font-semibold text-gold-400">Watch Now</span>
                          <span className="ml-auto text-xs bg-gold-400/20 text-gold-400 px-2 py-0.5 rounded-full">Instant</span>
                        </div>
                        <p className="text-sm text-platinum-400 mb-3">Enjoy the author&apos;s cinematic vision instantly - no waiting required.</p>
                        <p className="text-xs text-platinum-600">✓ Professional quality ✓ Author&apos;s artistic choices ✓ Ready to watch</p>
                      </div>
                      {/* Create Your Own */}
                      <button
                        onClick={() => setShowCreateOwn(true)}
                        className="p-4 rounded-xl border-2 border-white/10 hover:border-gold-400/50 bg-white/[0.02] hover:bg-gold-400/5 transition-all text-left"
                      >
                        <div className="flex items-center gap-2 mb-2">
                          <Wand2 className="w-5 h-5 text-platinum-400" />
                          <span className="font-semibold text-white">Create My Version</span>
                        </div>
                        <p className="text-sm text-platinum-400 mb-3">Customize voice, style, and visual theme for a unique interpretation.</p>
                        <p className="text-xs text-platinum-600">✓ Custom voice/language ✓ Choose visual style ✓ Your creative choices</p>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="bg-[#111111] border border-white/5 rounded-2xl p-6 text-center">
                    <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 text-platinum-400 mb-4">
                      <Lock className="w-4 h-4" />
                      <span className="text-sm">Author&apos;s Exclusive Version</span>
                    </div>
                    {book?.userVideoMessage && (
                      <p className="text-sm text-platinum-500 max-w-lg mx-auto">{book.userVideoMessage}</p>
                    )}
                    {!book?.userVideoMessage && (
                      <p className="text-sm text-platinum-500 max-w-lg mx-auto">
                        The author has crafted a definitive cinematic experience for this book. Custom versions are not available.
                      </p>
                    )}
                  </div>
                )}
              </motion.div>
            )}

            {/* Show chapter selection if no master video OR if user opted to create their own */}
            {(!hasMasterVideo || showCreateOwn) && canCreateOwnVersion && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                {showCreateOwn && (
                  <div className="mb-4 flex items-center gap-2">
                    <button onClick={() => setShowCreateOwn(false)} className="text-sm text-platinum-500 hover:text-gold-400 transition-colors flex items-center gap-1">
                      <ArrowLeft className="w-3 h-3" /> Back to video
                    </button>
                  </div>
                )}

                {/* Simple / Advanced Mode Toggle */}
                <div className="bg-[#111111] border border-white/5 rounded-2xl p-6 mb-6">
                  <h2 className="text-lg font-semibold mb-2 text-white flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-gold-400" /> Choose Your Experience
                  </h2>
                  <p className="text-sm text-platinum-500 mb-5">Select how you&apos;d like to create your cinematic videos.</p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Simple Mode Card */}
                    <button
                      onClick={() => setGeneratorMode('simple')}
                      className={`p-5 rounded-xl text-left transition-all border-2 ${
                        generatorMode === 'simple'
                          ? 'border-gold-400 bg-gold-400/10'
                          : 'border-white/10 bg-white/[0.02] hover:border-white/20'
                      }`}
                    >
                      <div className="flex items-center gap-3 mb-3">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                          generatorMode === 'simple' ? 'bg-gold-400 text-black' : 'bg-white/5 text-platinum-400'
                        }`}>
                          <Zap className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="font-semibold text-white">Simple</p>
                          <p className="text-xs text-platinum-500">One-click, all chapters</p>
                        </div>
                        {generatorMode === 'simple' && (
                          <span className="ml-auto text-xs bg-gold-400/20 text-gold-400 px-2 py-0.5 rounded-full">Active</span>
                        )}
                      </div>
                      <p className="text-sm text-platinum-400">
                        Generates videos for <span className="text-gold-400 font-medium">all {chapters.length} chapters</span> automatically with optimal default settings. Just one click.
                      </p>
                    </button>

                    {/* Advanced Mode Card */}
                    <button
                      onClick={() => setGeneratorMode('advanced')}
                      className={`p-5 rounded-xl text-left transition-all border-2 ${
                        generatorMode === 'advanced'
                          ? 'border-gold-400 bg-gold-400/10'
                          : 'border-white/10 bg-white/[0.02] hover:border-white/20'
                      }`}
                    >
                      <div className="flex items-center gap-3 mb-3">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                          generatorMode === 'advanced' ? 'bg-gold-400 text-black' : 'bg-white/5 text-platinum-400'
                        }`}>
                          <Wand2 className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="font-semibold text-white">Advanced</p>
                          <p className="text-xs text-platinum-500">Full customization</p>
                        </div>
                        {generatorMode === 'advanced' && (
                          <span className="ml-auto text-xs bg-gold-400/20 text-gold-400 px-2 py-0.5 rounded-full">Active</span>
                        )}
                      </div>
                      <p className="text-sm text-platinum-400">
                        Choose specific chapters, voice, language, visual theme, and more. Full creative control.
                      </p>
                    </button>

                    {/* Full Movie Mode Card */}
                    <button
                      onClick={() => { setGeneratorMode('fullmovie'); if (selectedChapters.length === 0) selectAllChapters(12); }}
                      className={`p-5 rounded-xl text-left transition-all border-2 md:col-span-2 ${
                        generatorMode === 'fullmovie'
                          ? 'border-gold-400 bg-gold-400/10'
                          : 'border-white/10 bg-white/[0.02] hover:border-white/20'
                      }`}
                    >
                      <div className="flex items-center gap-3 mb-3">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                          generatorMode === 'fullmovie' ? 'bg-gold-400 text-black' : 'bg-white/5 text-platinum-400'
                        }`}>
                          <Clapperboard className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="font-semibold text-white flex items-center gap-2">
                            Full Movie Mode
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-gold-400/20 text-gold-400 border border-gold-400/30 flex items-center gap-1">
                              <Crown className="w-3 h-3" /> STUDIO
                            </span>
                          </p>
                          <p className="text-xs text-platinum-500">Chain all chapters into one film</p>
                        </div>
                        {generatorMode === 'fullmovie' && (
                          <span className="ml-auto text-xs bg-gold-400/20 text-gold-400 px-2 py-0.5 rounded-full">Active</span>
                        )}
                      </div>
                      <p className="text-sm text-platinum-400">
                        Generate a <span className="text-gold-400 font-medium">full-length cinematic movie</span> by chaining multiple chapters together. Each chapter gets its own scenes, narration, and visuals — then assembled into one cohesive film. Studio tier exclusive.
                      </p>
                    </button>
                  </div>
                </div>

                {/* ============ SIMPLE MODE ============ */}
                <AnimatePresence mode="wait">
                  {generatorMode === 'simple' && (
                    <motion.div
                      key="simple-mode"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                    >
                      <div className="bg-[#111111] border border-gold-400/20 rounded-2xl p-6 mb-6">
                        <div className="flex items-center gap-3 mb-4">
                          <div className="w-12 h-12 rounded-xl bg-gold-400/10 flex items-center justify-center">
                            <Zap className="w-6 h-6 text-gold-400" />
                          </div>
                          <div>
                            <h2 className="text-lg font-semibold text-white">Ready to Generate</h2>
                            <p className="text-sm text-platinum-500">All {chapters.length} chapters • Dramatic narration • Cinematic style</p>
                          </div>
                        </div>

                        <div className="bg-white/[0.03] rounded-xl p-4 mb-5">
                          <div className="grid grid-cols-3 gap-4 text-center">
                            <div>
                              <p className="text-2xl font-bold text-gold-400">{chapters.length}</p>
                              <p className="text-xs text-platinum-500">Chapters</p>
                            </div>
                            <div>
                              <p className="text-2xl font-bold text-gold-400">{chapters.length}</p>
                              <p className="text-xs text-platinum-500">Videos</p>
                            </div>
                            <div>
                              <p className="text-2xl font-bold text-gold-400">Auto</p>
                              <p className="text-xs text-platinum-500">Settings</p>
                            </div>
                          </div>
                        </div>

                        <div className="text-sm text-platinum-400 space-y-1.5 mb-6">
                          <p className="flex items-center gap-2"><span className="text-green-400">✓</span> Dramatic voice narration</p>
                          <p className="flex items-center gap-2"><span className="text-green-400">✓</span> Balanced pacing</p>
                          <p className="flex items-center gap-2"><span className="text-green-400">✓</span> Cinematic visual style</p>
                          <p className="flex items-center gap-2"><span className="text-green-400">✓</span> 6 scenes per chapter</p>
                        </div>

                        <button
                          onClick={handleSimpleGenerate}
                          disabled={creating || chapters.length === 0}
                          className="w-full flex items-center justify-center gap-3 px-8 py-4 rounded-xl bg-gradient-to-r from-gold-400 to-gold-500 text-black font-semibold text-lg hover:from-gold-500 hover:to-gold-600 disabled:opacity-50 transition-all shadow-lg shadow-gold-400/20"
                        >
                          {creating ? (
                            <><Loader2 className="w-5 h-5 animate-spin" /> Creating {chapters.length} Projects...</>
                          ) : (
                            <><Play className="w-5 h-5" /> Generate All {chapters.length} Chapters</>
                          )}
                        </button>
                      </div>
                    </motion.div>
                  )}

                  {/* ============ ADVANCED MODE ============ */}
                  {generatorMode === 'advanced' && (
                    <motion.div
                      key="advanced-mode"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                    >
                      {/* Voice & Language Selection */}
                      <div className="bg-[#111111] border border-white/5 rounded-2xl p-6 mb-6">
                        <h2 className="text-lg font-semibold mb-4 flex items-center gap-2 text-white">
                          <Mic className="w-5 h-5 text-gold-400" /> Narration Voice
                        </h2>
                        
                        {/* Auto/Manual Toggle */}
                        <div className="flex items-center gap-2 mb-4">
                          <button
                            onClick={() => setVoiceMode('auto')}
                            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                              voiceMode === 'auto' 
                                ? 'bg-gold-400 text-black' 
                                : 'bg-white/5 text-platinum-400 hover:bg-white/10'
                            }`}
                          >
                            <Globe className="w-4 h-4 inline mr-1" /> Auto-Detect
                          </button>
                          <button
                            onClick={() => setVoiceMode('manual')}
                            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                              voiceMode === 'manual' 
                                ? 'bg-gold-400 text-black' 
                                : 'bg-white/5 text-platinum-400 hover:bg-white/10'
                            }`}
                          >
                            Manual Select
                          </button>
                          {detectingLanguage && (
                            <span className="text-xs text-platinum-500 flex items-center gap-1 ml-2">
                              <Loader2 className="w-3 h-3 animate-spin" /> Detecting...
                            </span>
                          )}
                          {!detectingLanguage && detectedLanguage && voiceMode === 'auto' && (
                            <span className="text-xs text-gold-400 ml-2">
                              Detected: {detectedLanguage.languageName} ({Math.round(detectedLanguage.confidence * 100)}% confidence)
                            </span>
                          )}
                        </div>

                        {/* Voice Style */}
                        <div className="mb-4">
                          <label className="text-sm text-platinum-400 mb-2 block">Voice Style</label>
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                            {[
                              { id: 'dramatic', label: 'Dramatic', desc: 'Cinematic, emotional' },
                              { id: 'neutral', label: 'Neutral', desc: 'Clear, balanced' },
                              { id: 'warm', label: 'Warm', desc: 'Friendly, inviting' },
                            ].map(v => (
                              <button key={v.id} onClick={() => setVoiceStyle(v.id)}
                                className={`p-3 rounded-xl text-left transition-all border-2 ${
                                  voiceStyle === v.id
                                    ? 'border-gold-400 bg-gold-400/10'
                                    : 'border-white/5 hover:border-white/10 bg-white/[0.02]'
                                }`}>
                                <p className="font-medium text-sm text-white">{v.label}</p>
                                <p className="text-xs text-platinum-500">{v.desc}</p>
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Manual Language & Voice Selection */}
                        <AnimatePresence>
                          {voiceMode === 'manual' && (
                            <motion.div 
                              initial={{ opacity: 0, height: 0 }} 
                              animate={{ opacity: 1, height: 'auto' }} 
                              exit={{ opacity: 0, height: 0 }}
                              className="space-y-4 overflow-hidden"
                            >
                              {/* Language Selection */}
                              <div>
                                <label className="text-sm text-platinum-400 mb-2 block">Language</label>
                                <div className="grid grid-cols-3 md:grid-cols-6 gap-2">
                                  {uniqueLanguages.slice(0, 12).map(lang => (
                                    <button
                                      key={lang}
                                      onClick={() => {
                                        setSelectedLanguage(lang);
                                        setSelectedVoice(null);
                                      }}
                                      className={`px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                                        selectedLanguage === lang
                                          ? 'bg-gold-400 text-black'
                                          : 'bg-white/5 text-platinum-400 hover:bg-white/10'
                                      }`}
                                    >
                                      {lang.split('-')[0].toUpperCase()}
                                    </button>
                                  ))}
                                </div>
                              </div>

                              {/* Voice Selection */}
                              <div>
                                <label className="text-sm text-platinum-400 mb-2 block">Voice</label>
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-2 max-h-48 overflow-y-auto scrollbar-hide">
                                  {filteredVoices.map(voice => (
                                    <button
                                      key={voice.voiceId}
                                      onClick={() => setSelectedVoice(voice.voiceId)}
                                      className={`p-3 rounded-xl text-left transition-all border ${
                                        selectedVoice === voice.voiceId
                                          ? 'border-gold-400 bg-gold-400/10'
                                          : 'border-white/5 hover:border-white/10 bg-white/[0.02]'
                                      }`}
                                    >
                                      <p className="font-medium text-sm text-white truncate">{voice.name}</p>
                                      <div className="flex items-center gap-1 mt-1">
                                        <span className={`text-xs px-1.5 py-0.5 rounded ${
                                          voice.gender === 'female' ? 'bg-pink-500/20 text-pink-400' : 'bg-blue-500/20 text-blue-400'
                                        }`}>
                                          {voice.gender}
                                        </span>
                                        {voice.style && (
                                          <span className="text-xs text-platinum-600">{voice.style}</span>
                                        )}
                                      </div>
                                    </button>
                                  ))}
                                </div>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>

                      {/* Aesthetic Engine / Visual Theme Selection */}
                      <div className="bg-[#111111] border border-white/5 rounded-2xl p-6 mb-6">
                        <h2 className="text-lg font-semibold mb-4 flex items-center gap-2 text-white">
                          <Palette className="w-5 h-5 text-gold-400" /> Visual Theme
                        </h2>
                        <p className="text-sm text-platinum-500 mb-4">Choose an artistic style for your video. Premium themes available with paid plans.</p>
                        
                        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                          {/* Default option */}
                          <button
                            onClick={() => setSelectedAesthetic(null)}
                            className={`p-3 rounded-xl text-left transition-all border-2 ${
                              selectedAesthetic === null
                                ? 'border-gold-400 bg-gold-400/10'
                                : 'border-white/5 hover:border-white/10 bg-white/[0.02]'
                            }`}
                          >
                            <div className="w-full aspect-video rounded-lg bg-gradient-to-br from-platinum-800 to-platinum-900 mb-2" />
                            <p className="font-medium text-sm text-white">Default</p>
                            <p className="text-xs text-platinum-500">Natural cinematic</p>
                          </button>
                          
                          {aestheticEngines.map(engine => (
                            <button
                              key={engine.id}
                              onClick={() => !engine.isLocked && setSelectedAesthetic(engine.name)}
                              disabled={engine.isLocked}
                              className={`p-3 rounded-xl text-left transition-all border-2 relative ${
                                selectedAesthetic === engine.name
                                  ? 'border-gold-400 bg-gold-400/10'
                                  : engine.isLocked
                                    ? 'border-white/5 bg-white/[0.01] opacity-60 cursor-not-allowed'
                                    : 'border-white/5 hover:border-white/10 bg-white/[0.02]'
                              }`}
                            >
                              {engine.isLocked && (
                                <div className="absolute top-2 right-2 z-10">
                                  <Lock className="w-3 h-3 text-platinum-600" />
                                </div>
                              )}
                              <div 
                                className="w-full aspect-video rounded-lg mb-2"
                                style={{
                                  background: `linear-gradient(135deg, ${engine.colorPalette.primary}, ${engine.colorPalette.secondary}, ${engine.colorPalette.accent})`,
                                }}
                              />
                              <p className="font-medium text-sm text-white flex items-center gap-1">
                                {engine.displayName}
                                {engine.isPremium && (
                                  <span className="text-[10px] bg-gold-400/20 text-gold-400 px-1.5 py-0.5 rounded">PRO</span>
                                )}
                              </p>
                              <p className="text-xs text-platinum-500 line-clamp-1">{engine.description}</p>
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Chapter Selection - Multi-Select with Select All */}
                      <div className="bg-[#111111] border border-white/5 rounded-2xl p-6 mb-6">
                        <div className="flex items-center justify-between mb-4">
                          <h2 className="text-lg font-semibold text-white">Select Chapters</h2>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={selectedChapters.length === chapters.length ? deselectAllChapters : () => selectAllChapters()}
                              className="px-3 py-1.5 rounded-lg text-xs font-medium bg-white/5 text-platinum-400 hover:bg-white/10 hover:text-gold-400 transition-all border border-white/10"
                            >
                              {selectedChapters.length === chapters.length ? 'Deselect All' : `Select All (${chapters.length})`}
                            </button>
                            {selectedChapters.length > 0 && (
                              <span className="text-xs text-gold-400 bg-gold-400/10 px-2 py-1 rounded-full">
                                {selectedChapters.length} selected
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="space-y-2 max-h-96 overflow-y-auto scrollbar-hide">
                          {chapters?.map?.((ch, i) => {
                            const isSelected = selectedChapters.includes(i);
                            return (
                              <motion.button key={i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.03 }}
                                onClick={() => toggleChapter(i)}
                                className={`w-full p-4 rounded-xl text-left transition-all flex items-center gap-3 ${
                                  isSelected
                                    ? 'bg-gold-400/10 border-2 border-gold-400'
                                    : 'bg-white/[0.02] border-2 border-transparent hover:bg-white/[0.04]'
                                }`}>
                                <div className={`w-6 h-6 rounded-md border-2 flex items-center justify-center flex-shrink-0 transition-all ${
                                  isSelected ? 'bg-gold-500 border-gold-500' : 'border-white/20'
                                }`}>
                                  {isSelected && (
                                    <svg className="w-3.5 h-3.5 text-black" viewBox="0 0 16 16" fill="currentColor">
                                      <path d="M13.78 4.22a.75.75 0 010 1.06l-7.25 7.25a.75.75 0 01-1.06 0L2.22 9.28a.75.75 0 011.06-1.06L6 10.94l6.72-6.72a.75.75 0 011.06 0z" />
                                    </svg>
                                  )}
                                </div>
                                <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                                  isSelected ? 'bg-gold-500/20 text-gold-400' : 'bg-white/5 text-platinum-500'
                                }`}>
                                  <span className="text-xs font-bold">{i + 1}</span>
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="font-medium truncate text-white text-sm">{ch?.title ?? `Chapter ${i + 1}`}</p>
                                  <p className="text-xs text-platinum-600 truncate">{(ch?.text ?? '').substring(0, 80)}...</p>
                                </div>
                              </motion.button>
                            );
                          }) ?? []}
                        </div>
                      </div>

                      {/* Generate Button */}
                      {selectedChapters.length > 0 && (
                        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                          <button onClick={handleAdvancedGenerate} disabled={creating}
                            className="w-full md:w-auto flex items-center justify-center gap-2 px-8 py-4 rounded-xl bg-white text-black hover:bg-platinum-100 disabled:opacity-50 font-semibold text-lg transition-all">
                            {creating ? (
                              <><Loader2 className="w-5 h-5 animate-spin" /> Creating Project...</>
                            ) : (
                              <><Play className="w-5 h-5" /> Generate {selectedChapters.length} Chapter{selectedChapters.length > 1 ? 's' : ''} as 1 Project</>
                            )}
                          </button>
                        </motion.div>
                      )}
                    </motion.div>
                  )}
                  {/* ============ FULL MOVIE MODE ============ */}
                  {generatorMode === 'fullmovie' && (
                    <motion.div
                      key="fullmovie-mode"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                    >
                      <div className="bg-[#111111] border border-gold-400/20 rounded-2xl p-6 mb-6">
                        <div className="flex items-center gap-3 mb-4">
                          <div className="w-12 h-12 rounded-xl bg-gold-400/10 flex items-center justify-center">
                            <Clapperboard className="w-6 h-6 text-gold-400" />
                          </div>
                          <div>
                            <h2 className="text-lg font-semibold text-white">Full Movie Mode</h2>
                            <p className="text-sm text-platinum-500">
                              Chain {selectedChapters.length > 0 ? selectedChapters.length : 'all'} chapters into one cinematic film
                            </p>
                          </div>
                        </div>

                        {/* Chapter Selection for Full Movie */}
                        <div className="bg-white/[0.03] rounded-xl p-4 mb-5">
                          <div className="flex items-center justify-between mb-3">
                            <p className="text-sm font-medium text-white">Select chapters to include (max 12):</p>
                            <button
                              onClick={selectedChapters.length === Math.min(chapters.length, 12) ? deselectAllChapters : () => selectAllChapters(12)}
                              className="text-xs text-gold-400 hover:text-gold-300 transition-colors"
                            >
                              {selectedChapters.length === Math.min(chapters.length, 12) ? 'Deselect All' : `Select All (${Math.min(chapters.length, 12)})`}
                            </button>
                          </div>
                          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 max-h-60 overflow-y-auto">
                            {chapters.map((ch, i) => {
                              const isSelected = selectedChapters.includes(i);
                              const atMax = !isSelected && selectedChapters.length >= 12;
                              return (
                                <button
                                  key={i}
                                  onClick={() => !atMax && toggleChapter(i)}
                                  disabled={atMax}
                                  className={`p-2.5 rounded-lg text-left text-xs transition-all border ${
                                    isSelected
                                      ? 'border-gold-400/40 bg-gold-400/10 text-gold-400'
                                      : atMax
                                      ? 'border-white/5 bg-white/[0.01] text-platinum-700 cursor-not-allowed opacity-40'
                                      : 'border-white/5 bg-white/[0.01] text-platinum-500 hover:border-white/15'
                                  }`}
                                >
                                  <span className="font-medium truncate block">{ch.title || `Ch. ${i + 1}`}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Stats & Cost Breakdown */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center bg-white/[0.03] rounded-xl p-4 mb-5">
                          <div>
                            <p className="text-2xl font-bold text-gold-400">{selectedChapters.length}</p>
                            <p className="text-xs text-platinum-500">Chapters</p>
                          </div>
                          <div>
                            <p className="text-2xl font-bold text-gold-400">{selectedChapters.length * 6}</p>
                            <p className="text-xs text-platinum-500">Total Scenes</p>
                          </div>
                          <div>
                            <p className="text-2xl font-bold text-gold-400">~{Math.round(selectedChapters.length * 6 * 0.5)}</p>
                            <p className="text-xs text-platinum-500">Est. Minutes</p>
                          </div>
                          <div>
                            <p className="text-2xl font-bold text-amber-400">100</p>
                            <p className="text-xs text-platinum-500">Assembly Credits</p>
                          </div>
                        </div>

                        {/* Pricing explanation */}
                        <div className="bg-emerald-400/5 border border-emerald-400/10 rounded-xl p-3.5 mb-5">
                          <p className="text-xs text-emerald-400 font-medium mb-1.5">💰 How Full Movie pricing works</p>
                          <ul className="text-xs text-platinum-400 space-y-1">
                            <li>• Each chapter uses <span className="text-white font-medium">1 video</span> from your monthly subscription quota</li>
                            <li>• Flat <span className="text-white font-medium">100 credit</span> assembly fee to stitch into a movie</li>
                            <li>• {selectedChapters.length > 0 ? <>{selectedChapters.length} chapters = {selectedChapters.length} monthly videos + 100 credits</> : 'Select chapters to see your total'}</li>
                          </ul>
                        </div>

                        {selectedChapters.length < 2 && (
                          <p className="text-xs text-amber-400 mb-4">Select at least 2 chapters for Full Movie Mode.</p>
                        )}
                        {selectedChapters.length > 12 && (
                          <p className="text-xs text-red-400 mb-4">Maximum 12 chapters per full movie.</p>
                        )}

                        <button
                          onClick={handleFullMovieGenerate}
                          disabled={creatingMovie || selectedChapters.length < 2 || selectedChapters.length > 12}
                          className="w-full py-3.5 rounded-xl bg-gradient-to-r from-gold-400 to-amber-500 text-black font-bold text-base hover:from-gold-300 hover:to-amber-400 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                        >
                          {creatingMovie ? (
                            <><Loader2 className="w-5 h-5 animate-spin" /> Creating Movie...</>
                          ) : (
                            <><Clapperboard className="w-5 h-5" /> Create Full Movie ({selectedChapters.length} chapters • 100 credits)</>
                          )}
                        </button>

                        <p className="text-xs text-platinum-600 text-center mt-3">
                          Studio tier exclusive • 6 scenes per chapter • AI Motion + Cinematic narration
                        </p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            )}
          </>
        )}
      </main>
      </div>
    </div>
  );
}