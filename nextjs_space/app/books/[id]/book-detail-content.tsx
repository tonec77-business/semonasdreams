"use client";
import { useSession } from 'next-auth/react';
import { useRouter, useParams } from 'next/navigation';
import { useEffect, useState, useCallback } from 'react';
import { Header } from '../../components/header';
import { BookOpen, ChevronRight, Loader2, Mic, Play, ArrowLeft, Film, Sparkles, RefreshCw, Globe, Palette, Lock, Zap, Wand2 } from 'lucide-react';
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
  const [selectedChapter, setSelectedChapter] = useState<number | null>(null);
  const [voiceStyle, setVoiceStyle] = useState('dramatic');
  const [creating, setCreating] = useState(false);
  const [showCreateOwn, setShowCreateOwn] = useState(false);
  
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
        if (b?.aestheticEngine) {
          setSelectedAesthetic(b.aestheticEngine);
        }
        try {
          const ch = JSON.parse(b?.chapterData ?? '[]');
          setChapters(ch ?? []);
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
    if (status === 'authenticated' && bookId) {
      fetchBook();
      fetchVoices();
      fetchAestheticEngines();
    }
  }, [status, bookId, fetchBook, fetchVoices, fetchAestheticEngines]);

  // When chapter is selected, detect language
  useEffect(() => {
    if (selectedChapter !== null && chapters[selectedChapter]?.text) {
      detectLanguage(chapters[selectedChapter].text);
    }
  }, [selectedChapter, chapters, detectLanguage]);

  // Filter voices by selected language
  const filteredVoices = availableVoices.filter(v => v.language === selectedLanguage);
  const uniqueLanguages = Array.from(new Set(availableVoices.map(v => v.language))).sort();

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
          // Include voice and aesthetic settings
          voiceConfig: selectedVoice ? {
            voiceName: selectedVoice,
            language: selectedLanguage,
          } : null,
          aestheticEngine: selectedAesthetic,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        router.push(`/projects/${data?.project?.id}`);
      }
    } catch (err) { console.error(err); }
    setCreating(false);
  };

  // Check if user can create their own version
  const canCreateOwnVersion = book?.allowUserVideos !== false;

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
