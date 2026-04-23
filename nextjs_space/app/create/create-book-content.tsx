"use client";
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useRef } from 'react';
import { Header } from '../components/header';
import { CloudBackground } from '../components/cloud-background';
import { HummingbirdBackground } from '../components/hummingbird-bg';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles, BookOpen, Wand2, Palette, Users, ChevronRight, ChevronLeft,
  Loader2, CheckCircle, X, Baby, BookHeart, Skull, Rocket, Sword, Heart, Search, Zap, ArrowLeft, Lock, PenTool
} from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';

const GENRES = [
  { id: 'kids', label: "Children's Picture Book", icon: Baby, desc: 'Ages 4-8, simple and magical', color: 'from-pink-500 to-orange-400' },
  { id: 'kids-early-reader', label: 'Early Reader', icon: BookOpen, desc: 'Ages 6-9, beginning readers', color: 'from-cyan-500 to-blue-400' },
  { id: 'kids-middle-grade', label: 'Middle Grade', icon: Zap, desc: 'Ages 8-12, adventure & growth', color: 'from-purple-500 to-indigo-400' },
  { id: 'fantasy', label: 'Fantasy', icon: Sword, desc: 'Magic, quests & wonder', color: 'from-violet-500 to-purple-400' },
  { id: 'romance', label: 'Romance', icon: Heart, desc: 'Love stories & emotions', color: 'from-rose-500 to-pink-400' },
  { id: 'mystery', label: 'Mystery', icon: Search, desc: 'Suspense & intrigue', color: 'from-slate-600 to-gray-500' },
  { id: 'sci-fi', label: 'Science Fiction', icon: Rocket, desc: 'Future worlds & technology', color: 'from-emerald-500 to-teal-400' },
  { id: 'horror', label: 'Horror', icon: Skull, desc: 'Thrills & chills', color: 'from-red-600 to-rose-500' },
  { id: 'adventure', label: 'Adventure', icon: Zap, desc: 'Action & excitement', color: 'from-amber-500 to-yellow-400' },
  { id: 'comic', label: 'Comic Book', icon: PenTool, desc: 'Panels, action & visual storytelling', color: 'from-yellow-500 to-red-500' },
];

const AUDIENCES = [
  { id: 'children', label: 'Children', desc: 'Ages 4-12' },
  { id: 'young-adult', label: 'Young Adult', desc: 'Ages 13-18' },
  { id: 'adult', label: 'Adult', desc: '18+' },
];

const ILLUSTRATION_STYLES = [
  { id: 'watercolor', label: 'Soft Watercolor', preview: '🎨' },
  { id: 'cartoon', label: 'Fun Cartoon', preview: '🖌️' },
  { id: 'whimsical', label: 'Whimsical Fantasy', preview: '✨' },
  { id: 'realistic', label: 'Realistic', preview: '📷' },
  { id: 'minimalist', label: 'Minimalist', preview: '⚪' },
];

const COMIC_ART_STYLES = [
  { id: 'superhero', label: 'Superhero', preview: '💥', desc: 'Bold, dynamic Marvel/DC style' },
  { id: 'manga', label: 'Manga', preview: '⛩️', desc: 'Japanese manga aesthetic' },
  { id: 'graphic-novel', label: 'Graphic Novel', preview: '📖', desc: 'Indie, moody & artistic' },
  { id: 'pop-art', label: 'Pop Art', preview: '🎨', desc: 'Retro halftone comic style' },
  { id: 'noir', label: 'Noir', preview: '🌑', desc: 'Dark, high-contrast shadows' },
];

const ALLOWED_PLANS = ['visionary', 'studio'];

export function CreateBookContent() {
  const { data: session, status } = useSession() || {};
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [userPlan, setUserPlan] = useState('');
  const [hasAccess, setHasAccess] = useState(false);
  const [checkingAccess, setCheckingAccess] = useState(true);

  // Form state
  const [genre, setGenre] = useState('');
  const [audience, setAudience] = useState('adult');
  const [illustrationStyle, setIllustrationStyle] = useState('');
  const [title, setTitle] = useState('');
  const [prompt, setPrompt] = useState('');
  const [chapterCount, setChapterCount] = useState(5);

  // Generation state
  const [generating, setGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [progressMessage, setProgressMessage] = useState('');
  const [currentStep, setCurrentStep] = useState('');
  const [generatedBook, setGeneratedBook] = useState<{ id: string; title: string; coverImageUrl?: string } | null>(null);
  const [errorMessage, setErrorMessage] = useState('');
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (status === 'unauthenticated') router.replace('/login');
  }, [status, router]);

  // Check user's subscription plan
  useEffect(() => {
    async function checkAccess() {
      try {
        const res = await fetch('/api/user/subscription');
        if (res.ok) {
          const data = await res.json();
          setUserPlan(data.plan || 'dreamer');
          setHasAccess(data.hasFullAccess || ALLOWED_PLANS.includes((data.plan || '').toLowerCase()));
        }
      } catch (err) {
        console.error(err);
      }
      setCheckingAccess(false);
    }
    if (status === 'authenticated') checkAccess();
  }, [status]);

  // Auto-select audience based on genre
  useEffect(() => {
    if (genre.startsWith('kids')) {
      setAudience('children');
      if (!illustrationStyle) setIllustrationStyle('whimsical');
    }
    if (genre === 'comic') {
      if (!illustrationStyle) setIllustrationStyle('superhero');
    }
  }, [genre, illustrationStyle]);

  const handleGenerate = async () => {
    setGenerating(true);
    setProgress(0);
    setProgressMessage('Starting...');
    setErrorMessage('');
    abortControllerRef.current = new AbortController();

    try {
      const res = await fetch('/api/books/create-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, genre, targetAudience: audience, prompt, chapterCount, illustrationStyle }),
        signal: abortControllerRef.current.signal,
      });

      if (!res.ok) {
        let errMsg = 'Generation failed';
        try {
          const err = await res.json();
          errMsg = err.error || errMsg;
        } catch { /* could not parse */ }
        throw new Error(errMsg);
      }

      const reader = res?.body?.getReader();
      if (!reader) throw new Error('No reader');

      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6));
              if (data.progress) setProgress(data.progress);
              if (data.message) setProgressMessage(data.message);
              if (data.step) setCurrentStep(data.step);
              if (data.status === 'completed') {
                setGeneratedBook({ id: data.bookId, title: data.title, coverImageUrl: data.coverImageUrl });
                setStep(5);
                setGenerating(false);
                return;
              }
              if (data.status === 'error') {
                throw new Error(data.message || 'Generation failed');
              }
            } catch (parseErr) {
              if (parseErr instanceof Error && parseErr.message !== 'Generation failed' && parseErr.message.length > 5) {
                throw parseErr;
              }
            }
          }
        }
      }
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') {
        setProgressMessage('Generation cancelled');
      } else {
        const rawMsg = err instanceof Error ? err.message : 'An error occurred';
        // Surface a friendlier message for common network/connection hiccups.
        const lower = rawMsg.toLowerCase();
        const isNetwork =
          lower.includes('network') ||
          lower.includes('failed to fetch') ||
          lower.includes('load failed') ||
          lower.includes('connection');
        const friendly = isNetwork
          ? 'Connection was interrupted before your book finished. This usually clears up on retry — please tap "Create My Book" again. If it keeps happening on mobile, try on Wi-Fi or a desktop browser.'
          : rawMsg;
        setProgressMessage(friendly);
        setErrorMessage(friendly);
        console.error('Book generation error:', rawMsg);
      }
    }

    setGenerating(false);
  };

  const handleCancel = () => {
    abortControllerRef.current?.abort();
  };

  const isKidsGenre = genre.startsWith('kids');
  const isComicGenre = genre === 'comic';
  const canProceedStep2 = genre !== '';
  const canProceedStep3 = title.trim() !== '' && prompt.trim() !== '';

  if (status === 'loading' || status === 'unauthenticated') {
    return <div className="flex items-center justify-center min-h-screen bg-[#0a0a0a]"><Loader2 className="w-8 h-8 animate-spin text-gold-400" /></div>;
  }

  if (checkingAccess) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-gold-400" />
      </div>
    );
  }

  // Access denied view
  if (!hasAccess) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] relative overflow-hidden">
        <CloudBackground variant="dark" />
        <HummingbirdBackground variant="dark" />
        <div className="relative z-10">
          <Header />
          <main className="max-w-2xl mx-auto px-4 py-16">
            <div className="bg-[#111111] border border-white/10 rounded-2xl p-8 text-center">
              <div className="w-20 h-20 rounded-2xl bg-gold-500/20 flex items-center justify-center mx-auto mb-6">
                <Lock className="w-10 h-10 text-gold-400" />
              </div>
              <h1 className="text-2xl font-bold text-white mb-3">Premium Feature</h1>
              <p className="text-platinum-400 mb-6">
                AI Book Creation is available exclusively for <span className="text-gold-400 font-semibold">Visionary</span> and <span className="text-gold-400 font-semibold">Studio</span> subscribers.
              </p>
              <p className="text-sm text-platinum-500 mb-8">
                Your current plan: <span className="text-white font-medium capitalize">{userPlan || 'Free'}</span>
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Link href="/pricing" className="px-6 py-3 rounded-xl bg-gold-500 text-black font-semibold hover:bg-gold-400 transition-all">
                  Upgrade Now
                </Link>
                <Link href="/dashboard" className="px-6 py-3 rounded-xl bg-white/5 text-platinum-300 hover:bg-white/10 transition-all">
                  Back to Dashboard
                </Link>
              </div>
            </div>
          </main>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] relative overflow-hidden">
      <CloudBackground variant="dark" />
      <HummingbirdBackground variant="dark" />
      <div className="relative z-10">
        <Header />
        <main className="max-w-4xl mx-auto px-4 py-8">
          <Link href="/dashboard" className="inline-flex items-center gap-1 text-sm text-platinum-500 hover:text-gold-400 mb-6 transition-all">
            <ArrowLeft className="w-4 h-4" /> Back to Dashboard
          </Link>

          {/* Progress Steps */}
          {!generating && step < 5 && (
            <div className="flex items-center justify-center gap-2 mb-8">
              {[1, 2, 3, 4].map((s) => (
                <div key={s} className="flex items-center">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium transition-all ${
                    step > s ? 'bg-green-500 text-white' :
                    step === s ? 'bg-gold-500 text-black' :
                    'bg-white/10 text-platinum-500'
                  }`}>
                    {step > s ? <CheckCircle className="w-4 h-4" /> : s}
                  </div>
                  {s < 4 && <div className={`w-12 h-0.5 ${step > s ? 'bg-green-500' : 'bg-white/10'}`} />}
                </div>
              ))}
            </div>
          )}

          <AnimatePresence mode="wait">
            {/* Step 1: Genre Selection */}
            {step === 1 && (
              <motion.div key="step1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                <div className="text-center mb-8">
                  <div className="w-16 h-16 rounded-2xl bg-gold-500/20 flex items-center justify-center mx-auto mb-4">
                    <Wand2 className="w-8 h-8 text-gold-400" />
                  </div>
                  <h1 className="text-3xl font-bold text-white mb-2">Create Your AI Book</h1>
                  <p className="text-platinum-400">Choose a genre to get started</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
                  {GENRES.map((g) => (
                    <button
                      key={g.id}
                      onClick={() => setGenre(g.id)}
                      className={`p-5 rounded-xl text-left transition-all border-2 ${
                        genre === g.id
                          ? 'border-gold-400 bg-gold-400/10'
                          : 'border-white/5 bg-white/[0.02] hover:bg-white/[0.04] hover:border-white/10'
                      }`}
                    >
                      <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${g.color} flex items-center justify-center mb-3`}>
                        <g.icon className="w-5 h-5 text-white" />
                      </div>
                      <h3 className="font-semibold text-white mb-1">{g.label}</h3>
                      <p className="text-xs text-platinum-500">{g.desc}</p>
                    </button>
                  ))}
                </div>

                <div className="flex justify-end">
                  <button
                    onClick={() => setStep(2)}
                    disabled={!canProceedStep2}
                    className="flex items-center gap-2 px-6 py-3 rounded-xl bg-white text-black font-semibold disabled:opacity-50 disabled:cursor-not-allowed hover:bg-platinum-100 transition-all"
                  >
                    Continue <ChevronRight className="w-5 h-5" />
                  </button>
                </div>
              </motion.div>
            )}

            {/* Step 2: Audience & Style */}
            {step === 2 && (
              <motion.div key="step2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                <div className="text-center mb-8">
                  <div className="w-16 h-16 rounded-2xl bg-gold-500/20 flex items-center justify-center mx-auto mb-4">
                    <Users className="w-8 h-8 text-gold-400" />
                  </div>
                  <h1 className="text-3xl font-bold text-white mb-2">Target Audience</h1>
                  <p className="text-platinum-400">Who is this book for?</p>
                </div>

                <div className="bg-[#111111] border border-white/5 rounded-2xl p-6 mb-6">
                  <h3 className="text-sm font-medium text-platinum-400 mb-4">Select Audience</h3>
                  <div className="grid grid-cols-3 gap-3">
                    {AUDIENCES.map((a) => (
                      <button
                        key={a.id}
                        onClick={() => setAudience(a.id)}
                        className={`p-4 rounded-xl text-center transition-all border-2 ${
                          audience === a.id
                            ? 'border-gold-400 bg-gold-400/10'
                            : 'border-white/5 bg-white/[0.02] hover:bg-white/[0.04]'
                        }`}
                      >
                        <p className="font-medium text-white">{a.label}</p>
                        <p className="text-xs text-platinum-500">{a.desc}</p>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Illustration Style (for kids books) */}
                {isKidsGenre && (
                  <div className="bg-[#111111] border border-white/5 rounded-2xl p-6 mb-6">
                    <h3 className="text-sm font-medium text-platinum-400 mb-4 flex items-center gap-2">
                      <Palette className="w-4 h-4" /> Illustration Style
                    </h3>
                    <div className="grid grid-cols-5 gap-3">
                      {ILLUSTRATION_STYLES.map((s) => (
                        <button
                          key={s.id}
                          onClick={() => setIllustrationStyle(s.id)}
                          className={`p-3 rounded-xl text-center transition-all border-2 ${
                            illustrationStyle === s.id
                              ? 'border-gold-400 bg-gold-400/10'
                              : 'border-white/5 bg-white/[0.02] hover:bg-white/[0.04]'
                          }`}
                        >
                          <div className="text-2xl mb-1">{s.preview}</div>
                          <p className="text-xs text-platinum-400">{s.label}</p>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Comic Art Style */}
                {isComicGenre && (
                  <div className="bg-[#111111] border border-white/5 rounded-2xl p-6 mb-6">
                    <h3 className="text-sm font-medium text-platinum-400 mb-4 flex items-center gap-2">
                      <PenTool className="w-4 h-4" /> Comic Art Style
                    </h3>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                      {COMIC_ART_STYLES.map((s) => (
                        <button
                          key={s.id}
                          onClick={() => setIllustrationStyle(s.id)}
                          className={`p-4 rounded-xl text-center transition-all border-2 ${
                            illustrationStyle === s.id
                              ? 'border-gold-400 bg-gold-400/10'
                              : 'border-white/5 bg-white/[0.02] hover:bg-white/[0.04]'
                          }`}
                        >
                          <div className="text-2xl mb-1">{s.preview}</div>
                          <p className="text-xs font-medium text-platinum-300">{s.label}</p>
                          <p className="text-[10px] text-platinum-500 mt-0.5">{s.desc}</p>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Chapter Count */}
                <div className="bg-[#111111] border border-white/5 rounded-2xl p-6 mb-8">
                  <h3 className="text-sm font-medium text-platinum-400 mb-4">Number of Chapters</h3>
                  <div className="flex items-center gap-4">
                    <input
                      type="range"
                      min="3"
                      max="12"
                      value={chapterCount}
                      onChange={(e) => setChapterCount(parseInt(e.target.value))}
                      className="flex-1 accent-gold-500"
                    />
                    <span className="text-2xl font-bold text-gold-400 w-12 text-center">{chapterCount}</span>
                  </div>
                  <p className="text-xs text-platinum-500 mt-2">More chapters = longer book (3-12 chapters)</p>
                </div>

                <div className="flex justify-between">
                  <button
                    onClick={() => setStep(1)}
                    className="flex items-center gap-2 px-6 py-3 rounded-xl bg-white/5 text-platinum-300 hover:bg-white/10 transition-all"
                  >
                    <ChevronLeft className="w-5 h-5" /> Back
                  </button>
                  <button
                    onClick={() => setStep(3)}
                    className="flex items-center gap-2 px-6 py-3 rounded-xl bg-white text-black font-semibold hover:bg-platinum-100 transition-all"
                  >
                    Continue <ChevronRight className="w-5 h-5" />
                  </button>
                </div>
              </motion.div>
            )}

            {/* Step 3: Story Details */}
            {step === 3 && (
              <motion.div key="step3" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                <div className="text-center mb-8">
                  <div className="w-16 h-16 rounded-2xl bg-gold-500/20 flex items-center justify-center mx-auto mb-4">
                    <BookHeart className="w-8 h-8 text-gold-400" />
                  </div>
                  <h1 className="text-3xl font-bold text-white mb-2">Your Story</h1>
                  <p className="text-platinum-400">Tell us about your book idea</p>
                </div>

                <div className="bg-[#111111] border border-white/5 rounded-2xl p-6 space-y-6 mb-8">
                  <div>
                    <label className="block text-sm font-medium text-platinum-400 mb-2">Book Title</label>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder={isKidsGenre ? "e.g., The Magical Moonlight Adventure" : isComicGenre ? "e.g., Neon Samurai: Rise of the Shadow Clan" : "e.g., Shadows of the Forgotten Kingdom"}
                      className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder:text-platinum-600 focus:border-gold-400 focus:ring-1 focus:ring-gold-400 outline-none transition-all"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-platinum-400 mb-2">Story Idea / Prompt</label>
                    <textarea
                      value={prompt}
                      onChange={(e) => setPrompt(e.target.value)}
                      rows={5}
                      placeholder={isKidsGenre
                        ? "Describe your children's book idea... e.g., A curious little rabbit named Luna discovers a hidden garden where flowers sing and butterflies tell stories. She must help the garden's guardian find a lost magical seed before winter arrives."
                        : isComicGenre
                        ? "Describe your comic book idea... e.g., In Neo-Tokyo 2099, a rogue hacker with cybernetic arms discovers she's the last descendant of an ancient samurai clan. When shadow creatures invade the city, she must master both code and blade to save her world."
                        : "Describe your story idea... e.g., In a world where dreams can be harvested and sold, a young dream-weaver discovers her creations are becoming reality, threatening to blur the line between imagination and existence."
                      }
                      className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder:text-platinum-600 focus:border-gold-400 focus:ring-1 focus:ring-gold-400 outline-none transition-all resize-none"
                    />
                    <p className="text-xs text-platinum-500 mt-2">Be as detailed as you like - the more context, the better your story!</p>
                  </div>
                </div>

                <div className="flex justify-between">
                  <button
                    onClick={() => setStep(2)}
                    className="flex items-center gap-2 px-6 py-3 rounded-xl bg-white/5 text-platinum-300 hover:bg-white/10 transition-all"
                  >
                    <ChevronLeft className="w-5 h-5" /> Back
                  </button>
                  <button
                    onClick={() => setStep(4)}
                    disabled={!canProceedStep3}
                    className="flex items-center gap-2 px-6 py-3 rounded-xl bg-white text-black font-semibold disabled:opacity-50 disabled:cursor-not-allowed hover:bg-platinum-100 transition-all"
                  >
                    Review <ChevronRight className="w-5 h-5" />
                  </button>
                </div>
              </motion.div>
            )}

            {/* Step 4: Review & Generate */}
            {step === 4 && !generating && (
              <motion.div key="step4" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                <div className="text-center mb-8">
                  <div className="w-16 h-16 rounded-2xl bg-gold-500/20 flex items-center justify-center mx-auto mb-4">
                    <Sparkles className="w-8 h-8 text-gold-400" />
                  </div>
                  <h1 className="text-3xl font-bold text-white mb-2">Ready to Create</h1>
                  <p className="text-platinum-400">Review your book details</p>
                </div>

                <div className="bg-[#111111] border border-white/5 rounded-2xl p-6 mb-8">
                  <dl className="space-y-4">
                    <div className="flex justify-between py-3 border-b border-white/5">
                      <dt className="text-platinum-400">Title</dt>
                      <dd className="text-white font-medium">{title}</dd>
                    </div>
                    <div className="flex justify-between py-3 border-b border-white/5">
                      <dt className="text-platinum-400">Genre</dt>
                      <dd className="text-white font-medium capitalize">{GENRES.find(g => g.id === genre)?.label}</dd>
                    </div>
                    <div className="flex justify-between py-3 border-b border-white/5">
                      <dt className="text-platinum-400">Audience</dt>
                      <dd className="text-white font-medium capitalize">{AUDIENCES.find(a => a.id === audience)?.label}</dd>
                    </div>
                    <div className="flex justify-between py-3 border-b border-white/5">
                      <dt className="text-platinum-400">Chapters</dt>
                      <dd className="text-white font-medium">{chapterCount}</dd>
                    </div>
                    {isKidsGenre && illustrationStyle && (
                      <div className="flex justify-between py-3 border-b border-white/5">
                        <dt className="text-platinum-400">Illustration Style</dt>
                        <dd className="text-white font-medium capitalize">{illustrationStyle}</dd>
                      </div>
                    )}
                    {isComicGenre && illustrationStyle && (
                      <div className="flex justify-between py-3 border-b border-white/5">
                        <dt className="text-platinum-400">Comic Art Style</dt>
                        <dd className="text-white font-medium capitalize">{COMIC_ART_STYLES.find(s => s.id === illustrationStyle)?.label || illustrationStyle}</dd>
                      </div>
                    )}
                    <div className="py-3">
                      <dt className="text-platinum-400 mb-2">Story Idea</dt>
                      <dd className="text-white text-sm leading-relaxed">{prompt}</dd>
                    </div>
                  </dl>
                </div>

                {errorMessage && (
                  <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
                    <p className="font-semibold mb-1">⚠️ Generation failed</p>
                    <p>{errorMessage}</p>
                  </div>
                )}

                <div className="flex justify-between">
                  <button
                    onClick={() => setStep(3)}
                    className="flex items-center gap-2 px-6 py-3 rounded-xl bg-white/5 text-platinum-300 hover:bg-white/10 transition-all"
                  >
                    <ChevronLeft className="w-5 h-5" /> Edit
                  </button>
                  <button
                    onClick={handleGenerate}
                    className="flex items-center gap-3 px-8 py-4 rounded-xl bg-gradient-to-r from-gold-500 to-gold-400 text-black font-bold text-lg hover:from-gold-400 hover:to-gold-300 transition-all shadow-lg shadow-gold-500/20"
                  >
                    <Sparkles className="w-6 h-6" /> Create My Book
                  </button>
                </div>
              </motion.div>
            )}

            {/* Generating State */}
            {generating && (
              <motion.div key="generating" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="py-16">
                <div className="bg-[#111111] border border-white/5 rounded-2xl p-8 max-w-xl mx-auto">
                  <div className="text-center mb-8">
                    <div className="w-20 h-20 rounded-2xl bg-gold-500/20 flex items-center justify-center mx-auto mb-4 animate-pulse">
                      <Wand2 className="w-10 h-10 text-gold-400" />
                    </div>
                    <h2 className="text-2xl font-bold text-white mb-2">Creating Your Book</h2>
                    <p className="text-platinum-400">{progressMessage}</p>
                  </div>

                  <div className="mb-6">
                    <div className="flex justify-between text-sm text-platinum-500 mb-2">
                      <span>Progress</span>
                      <span>{progress}%</span>
                    </div>
                    <div className="w-full bg-white/5 rounded-full h-3 overflow-hidden">
                      <motion.div
                        className="bg-gradient-to-r from-gold-500 to-gold-400 h-3 rounded-full"
                        initial={{ width: 0 }}
                        animate={{ width: `${progress}%` }}
                        transition={{ duration: 0.3 }}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 mb-8">
                    {['outline', 'writing', 'finalizing'].map((s, i) => {
                      const steps = ['outline', 'writing', 'finalizing'];
                      const currentIdx = steps.indexOf(currentStep);
                      const isActive = currentStep === s;
                      const isComplete = currentIdx > i;
                      return (
                        <div key={s} className={`p-2 rounded-lg border text-center text-xs ${
                          isActive ? 'border-gold-400/50 bg-gold-400/10 text-gold-400' :
                          isComplete ? 'border-green-500/30 bg-green-500/5 text-green-400' :
                          'border-white/5 bg-white/[0.02] text-platinum-500'
                        }`}>
                          {s === 'outline' ? 'Outline' : s === 'writing' ? 'Writing' : 'Finishing'}
                        </div>
                      );
                    })}
                  </div>

                  <button
                    onClick={handleCancel}
                    className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 transition-all"
                  >
                    <X className="w-4 h-4" /> Cancel
                  </button>
                </div>
              </motion.div>
            )}

            {/* Step 5: Success */}
            {step === 5 && generatedBook && (
              <motion.div key="step5" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="py-8">
                <div className="bg-[#111111] border border-white/5 rounded-2xl p-8 max-w-xl mx-auto text-center">
                  <div className="w-20 h-20 rounded-2xl bg-green-500/20 flex items-center justify-center mx-auto mb-6">
                    <CheckCircle className="w-10 h-10 text-green-400" />
                  </div>
                  <h2 className="text-3xl font-bold text-white mb-2">Your Book is Ready!</h2>
                  <p className="text-platinum-400 mb-8">"{generatedBook.title}" has been created</p>

                  {generatedBook.coverImageUrl && (
                    <div className="aspect-[2/3] max-w-xs mx-auto rounded-xl overflow-hidden mb-8 shadow-2xl">
                      <Image
                        src={generatedBook.coverImageUrl}
                        alt={generatedBook.title}
                        width={300}
                        height={450}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}

                  <div className="flex flex-col sm:flex-row gap-3 justify-center">
                    <Link
                      href={`/books/${generatedBook.id}`}
                      className="px-6 py-3 rounded-xl bg-gold-500 text-black font-semibold hover:bg-gold-400 transition-all"
                    >
                      View & Create Video
                    </Link>
                    <button
                      onClick={() => {
                        setStep(1);
                        setGenre('');
                        setTitle('');
                        setPrompt('');
                        setGeneratedBook(null);
                      }}
                      className="px-6 py-3 rounded-xl bg-white/5 text-platinum-300 hover:bg-white/10 transition-all"
                    >
                      Create Another
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
