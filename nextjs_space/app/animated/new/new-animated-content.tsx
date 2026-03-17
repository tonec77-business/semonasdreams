"use client";
import { useSession } from 'next-auth/react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState, Suspense } from 'react';
import { Header } from '../../components/header';
import { CloudBackground } from '../../components/cloud-background';
import { HummingbirdBackground } from '../../components/hummingbird-bg';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles, ArrowLeft, ArrowRight, Wand2, User, MapPin, BookOpen,
  Palette, Loader2, Plus, Trash2, ChevronDown
} from 'lucide-react';

const GENRES = [
  { id: 'fantasy', label: 'Fantasy', emoji: '🧙', desc: 'Magic, mythical creatures, epic quests' },
  { id: 'sci-fi', label: 'Sci-Fi', emoji: '🚀', desc: 'Space, technology, future worlds' },
  { id: 'romance', label: 'Romance', emoji: '💕', desc: 'Love stories, relationships, emotion' },
  { id: 'mystery', label: 'Mystery', emoji: '🔍', desc: 'Puzzles, suspense, detective stories' },
  { id: 'horror', label: 'Horror', emoji: '👻', desc: 'Dark, scary, supernatural thrills' },
  { id: 'comedy', label: 'Comedy', emoji: '😂', desc: 'Humor, satire, lighthearted fun' },
  { id: 'adventure', label: 'Adventure', emoji: '⚔️', desc: 'Action, exploration, treasure hunts' },
  { id: 'drama', label: 'Drama', emoji: '🎭', desc: 'Emotional depth, real-world themes' },
];

const ART_STYLES = [
  { id: 'anime', label: 'Anime', desc: 'Japanese animation style' },
  { id: 'pixar', label: 'Pixar / 3D', desc: 'Polished 3D cartoon style' },
  { id: 'watercolor', label: 'Watercolor', desc: 'Soft, painterly look' },
  { id: 'comic', label: 'Comic Book', desc: 'Bold lines, vibrant panels' },
  { id: 'ghibli', label: 'Studio Ghibli', desc: 'Whimsical, hand-drawn feel' },
  { id: 'dark-fantasy', label: 'Dark Fantasy', desc: 'Moody, atmospheric, detailed' },
];

const MOODS = ['epic', 'whimsical', 'dark', 'cozy', 'mysterious', 'romantic', 'thrilling', 'melancholic'];
const AUDIENCES = ['children', 'young-adult', 'adult'];
const COLOR_PALETTES = ['warm', 'cool', 'pastel', 'vibrant', 'muted', 'neon'];

interface CharForm { name: string; role: string; appearance: string; outfit: string; age: string; personality: string; backstory: string; }
const emptyChar: CharForm = { name: '', role: 'main', appearance: '', outfit: '', age: '', personality: '', backstory: '' };

function NewAnimatedInner() {
  const { data: session, status: authStatus } = useSession() || {};
  const router = useRouter();
  const searchParams = useSearchParams();
  const isQuick = searchParams.get('mode') === 'quick';

  const [step, setStep] = useState(isQuick ? 0 : 1); // 0=quick genre select, 1=genre, 2=story, 3=characters, 4=style, 5=review
  const [creating, setCreating] = useState(false);

  // Form state
  const [genre, setGenre] = useState('');
  const [title, setTitle] = useState('');
  const [plotSummary, setPlotSummary] = useState('');
  const [setting, setSetting] = useState('');
  const [timePeriod, setTimePeriod] = useState('');
  const [mood, setMood] = useState('');
  const [targetAudience, setTargetAudience] = useState('');
  const [artStyle, setArtStyle] = useState('anime');
  const [colorPalette, setColorPalette] = useState('');
  const [characters, setCharacters] = useState<CharForm[]>([{ ...emptyChar }]);

  useEffect(() => {
    if (authStatus === 'unauthenticated') router.replace('/login');
  }, [authStatus, router]);

  const addCharacter = () => setCharacters(prev => [...prev, { ...emptyChar }]);
  const removeCharacter = (idx: number) => setCharacters(prev => prev.filter((_, i) => i !== idx));
  const updateCharacter = (idx: number, field: keyof CharForm, value: string) => {
    setCharacters(prev => prev.map((c, i) => i === idx ? { ...c, [field]: value } : c));
  };

  // Quick mode: just pick genre and go
  const handleQuickGenerate = async (selectedGenre: string) => {
    setCreating(true);
    try {
      // Create project
      const res = await fetch('/api/animated', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'Quick Story', genre: selectedGenre, mode: 'quick', artStyle }),
      });
      const project = await res.json();
      if (!res.ok) throw new Error(project.error);

      // Trigger generation
      const genRes = await fetch(`/api/animated/${project.id}/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quickGenre: selectedGenre }),
      });
      if (!genRes.ok) throw new Error('Generation failed');

      router.push(`/animated/${project.id}`);
    } catch (e) {
      console.error(e);
      alert('Failed to generate. Please try again.');
      setCreating(false);
    }
  };

  // Custom mode: create project with all details
  const handleCustomCreate = async () => {
    if (!title || !genre) { alert('Please fill in title and genre.'); return; }
    setCreating(true);
    try {
      // Create project
      const res = await fetch('/api/animated', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, genre, mode: 'custom', plotSummary, setting, timePeriod, mood, targetAudience, artStyle, colorPalette }),
      });
      const project = await res.json();
      if (!res.ok) throw new Error(project.error);

      // Add characters
      const validChars = characters.filter(c => c.name.trim());
      for (const c of validChars) {
        await fetch(`/api/animated/${project.id}/characters`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(c),
        });
      }

      // Trigger generation
      const genRes = await fetch(`/api/animated/${project.id}/generate`, { method: 'POST' });
      if (!genRes.ok) throw new Error('Generation failed');

      router.push(`/animated/${project.id}`);
    } catch (e) {
      console.error(e);
      alert('Failed to create. Please try again.');
      setCreating(false);
    }
  };

  if (authStatus === 'loading') {
    return <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center"><Loader2 className="w-8 h-8 text-gold-400 animate-spin" /></div>;
  }

  // Full-screen loading during generation
  if (creating) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <motion.div className="text-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <Wand2 className="w-16 h-16 text-gold-400 mx-auto mb-4 animate-pulse" />
          <h2 className="text-2xl font-formal font-bold text-white mb-2">Creating Your Animated Story</h2>
          <p className="text-platinum-400 mb-4">AI is writing the story, designing scenes, and generating artwork...</p>
          <p className="text-sm text-platinum-500">This may take 1-2 minutes</p>
          <div className="mt-6 w-64 mx-auto h-1 bg-white/10 rounded-full overflow-hidden">
            <motion.div className="h-full bg-gradient-to-r from-gold-500 to-gold-400 rounded-full" animate={{ width: ['0%', '90%'] }} transition={{ duration: 60, ease: 'linear' }} />
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white relative">
      <CloudBackground />
      <HummingbirdBackground />
      <Header />
      <main className="max-w-3xl mx-auto px-4 pt-24 pb-16 relative z-10">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>

          {/* === QUICK MODE: Genre selection === */}
          {isQuick && step === 0 && (
            <div>
              <button onClick={() => router.back()} className="flex items-center gap-2 text-sm text-platinum-400 hover:text-white mb-6 transition-colors">
                <ArrowLeft className="w-4 h-4" /> Back
              </button>
              <h1 className="text-3xl font-formal font-bold mb-2 flex items-center gap-3">
                <Sparkles className="w-8 h-8 text-gold-400" /> Quick Generate
              </h1>
              <p className="text-platinum-400 mb-8">Pick a genre and AI will create a complete animated story with characters, plot, and artwork.</p>

              {/* Art style quick select */}
              <div className="mb-6">
                <label className="text-sm text-platinum-300 mb-2 block">Art Style</label>
                <div className="flex flex-wrap gap-2">
                  {ART_STYLES.map(s => (
                    <button
                      key={s.id}
                      onClick={() => setArtStyle(s.id)}
                      className={`px-3 py-1.5 rounded-lg text-sm border transition-all ${
                        artStyle === s.id ? 'border-gold-500 bg-gold-500/10 text-gold-400' : 'border-white/10 text-platinum-400 hover:border-white/20'
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {GENRES.map(g => (
                  <button
                    key={g.id}
                    onClick={() => handleQuickGenerate(g.id)}
                    className="group bg-[#111] border border-white/10 rounded-xl p-5 text-center hover:border-gold-500/50 hover:bg-gold-500/5 transition-all"
                  >
                    <span className="text-3xl block mb-2">{g.emoji}</span>
                    <span className="font-semibold text-white block">{g.label}</span>
                    <span className="text-xs text-platinum-500 mt-1 block">{g.desc}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* === CUSTOM MODE: Multi-step wizard === */}
          {!isQuick && (
            <div>
              <button onClick={() => step === 1 ? router.back() : setStep(step - 1)} className="flex items-center gap-2 text-sm text-platinum-400 hover:text-white mb-6 transition-colors">
                <ArrowLeft className="w-4 h-4" /> {step === 1 ? 'Back' : 'Previous Step'}
              </button>

              {/* Step indicator */}
              <div className="flex items-center gap-2 mb-8">
                {[1, 2, 3, 4, 5].map(s => (
                  <div key={s} className="flex items-center gap-2">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium transition-all ${
                      s === step ? 'bg-gold-500 text-black' : s < step ? 'bg-gold-500/20 text-gold-400' : 'bg-white/5 text-platinum-500'
                    }`}>{s}</div>
                    {s < 5 && <div className={`w-8 h-0.5 ${s < step ? 'bg-gold-500/40' : 'bg-white/10'}`} />}
                  </div>
                ))}
                <span className="ml-3 text-xs text-platinum-500">
                  {['','Genre','Story','Characters','Style','Review'][step]}
                </span>
              </div>

              <AnimatePresence mode="wait">
                {/* Step 1: Genre */}
                {step === 1 && (
                  <motion.div key="step1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                    <h2 className="text-2xl font-formal font-bold mb-6">Choose Your Genre</h2>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                      {GENRES.map(g => (
                        <button
                          key={g.id}
                          onClick={() => setGenre(g.id)}
                          className={`p-4 rounded-xl border text-center transition-all ${
                            genre === g.id ? 'border-gold-500 bg-gold-500/10' : 'border-white/10 bg-[#111] hover:border-white/20'
                          }`}
                        >
                          <span className="text-2xl block mb-1">{g.emoji}</span>
                          <span className="font-medium text-white text-sm">{g.label}</span>
                        </button>
                      ))}
                    </div>
                    <button
                      disabled={!genre}
                      onClick={() => setStep(2)}
                      className="btn-primary-gold px-6 py-2.5 rounded-lg bg-gradient-to-r from-gold-600 to-gold-500 text-black font-medium flex items-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      Next <ArrowRight className="w-4 h-4" />
                    </button>
                  </motion.div>
                )}

                {/* Step 2: Story details */}
                {step === 2 && (
                  <motion.div key="step2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                    <h2 className="text-2xl font-formal font-bold mb-6 flex items-center gap-2"><BookOpen className="w-6 h-6 text-gold-400" /> Story Details</h2>
                    <div className="space-y-5">
                      <div>
                        <label className="text-sm text-platinum-300 mb-1 block">Title *</label>
                        <input value={title} onChange={e => setTitle(e.target.value)} placeholder="The Crystal Kingdom" className="w-full bg-[#111] border border-white/10 rounded-lg px-4 py-2.5 text-white placeholder-platinum-600 focus:border-gold-500/50 focus:outline-none" />
                      </div>
                      <div>
                        <label className="text-sm text-platinum-300 mb-1 block">Plot Summary <span className="text-platinum-600">(optional — AI will generate if blank)</span></label>
                        <textarea value={plotSummary} onChange={e => setPlotSummary(e.target.value)} rows={3} placeholder="A young enchantress discovers a hidden crystal that..." className="w-full bg-[#111] border border-white/10 rounded-lg px-4 py-2.5 text-white placeholder-platinum-600 focus:border-gold-500/50 focus:outline-none resize-none" />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="text-sm text-platinum-300 mb-1 block">Setting / World</label>
                          <input value={setting} onChange={e => setSetting(e.target.value)} placeholder="Enchanted forest kingdom" className="w-full bg-[#111] border border-white/10 rounded-lg px-4 py-2.5 text-white placeholder-platinum-600 focus:border-gold-500/50 focus:outline-none" />
                        </div>
                        <div>
                          <label className="text-sm text-platinum-300 mb-1 block">Time Period</label>
                          <input value={timePeriod} onChange={e => setTimePeriod(e.target.value)} placeholder="Medieval, Futuristic, Modern" className="w-full bg-[#111] border border-white/10 rounded-lg px-4 py-2.5 text-white placeholder-platinum-600 focus:border-gold-500/50 focus:outline-none" />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="text-sm text-platinum-300 mb-1 block">Mood</label>
                          <div className="flex flex-wrap gap-2">
                            {MOODS.map(m => (
                              <button key={m} onClick={() => setMood(mood === m ? '' : m)} className={`px-3 py-1 rounded-full text-xs border capitalize transition-all ${
                                mood === m ? 'border-gold-500 bg-gold-500/10 text-gold-400' : 'border-white/10 text-platinum-400 hover:border-white/20'
                              }`}>{m}</button>
                            ))}
                          </div>
                        </div>
                        <div>
                          <label className="text-sm text-platinum-300 mb-1 block">Target Audience</label>
                          <div className="flex flex-wrap gap-2">
                            {AUDIENCES.map(a => (
                              <button key={a} onClick={() => setTargetAudience(targetAudience === a ? '' : a)} className={`px-3 py-1 rounded-full text-xs border capitalize transition-all ${
                                targetAudience === a ? 'border-gold-500 bg-gold-500/10 text-gold-400' : 'border-white/10 text-platinum-400 hover:border-white/20'
                              }`}>{a}</button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                    <button
                      disabled={!title}
                      onClick={() => setStep(3)}
                      className="mt-8 btn-primary-gold px-6 py-2.5 rounded-lg bg-gradient-to-r from-gold-600 to-gold-500 text-black font-medium flex items-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      Next: Characters <ArrowRight className="w-4 h-4" />
                    </button>
                  </motion.div>
                )}

                {/* Step 3: Characters */}
                {step === 3 && (
                  <motion.div key="step3" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                    <h2 className="text-2xl font-formal font-bold mb-2 flex items-center gap-2"><User className="w-6 h-6 text-gold-400" /> Design Your Characters</h2>
                    <p className="text-sm text-platinum-400 mb-6">Add custom characters or skip to let AI create them for you.</p>
                    <div className="space-y-5">
                      {characters.map((c, idx) => (
                        <div key={idx} className="bg-[#111] border border-white/10 rounded-xl p-5">
                          <div className="flex items-center justify-between mb-4">
                            <span className="text-sm font-medium text-gold-400">Character {idx + 1}</span>
                            {characters.length > 1 && (
                              <button onClick={() => removeCharacter(idx)} className="text-red-400 hover:text-red-300 transition-colors">
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                          <div className="grid grid-cols-2 gap-3">
                            <input value={c.name} onChange={e => updateCharacter(idx, 'name', e.target.value)} placeholder="Character name" className="bg-black/30 border border-white/5 rounded-lg px-3 py-2 text-sm text-white placeholder-platinum-600 focus:border-gold-500/50 focus:outline-none" />
                            <select value={c.role} onChange={e => updateCharacter(idx, 'role', e.target.value)} className="bg-black/30 border border-white/5 rounded-lg px-3 py-2 text-sm text-white focus:border-gold-500/50 focus:outline-none">
                              <option value="main">Main Character</option>
                              <option value="supporting">Supporting</option>
                              <option value="antagonist">Antagonist</option>
                              <option value="narrator">Narrator</option>
                            </select>
                          </div>
                          <div className="grid grid-cols-2 gap-3 mt-3">
                            <input value={c.appearance} onChange={e => updateCharacter(idx, 'appearance', e.target.value)} placeholder="Appearance (tall, silver hair, blue eyes...)" className="bg-black/30 border border-white/5 rounded-lg px-3 py-2 text-sm text-white placeholder-platinum-600 focus:border-gold-500/50 focus:outline-none" />
                            <input value={c.outfit} onChange={e => updateCharacter(idx, 'outfit', e.target.value)} placeholder="Outfit / clothing style" className="bg-black/30 border border-white/5 rounded-lg px-3 py-2 text-sm text-white placeholder-platinum-600 focus:border-gold-500/50 focus:outline-none" />
                          </div>
                          <div className="grid grid-cols-3 gap-3 mt-3">
                            <input value={c.age} onChange={e => updateCharacter(idx, 'age', e.target.value)} placeholder="Age (e.g. young adult)" className="bg-black/30 border border-white/5 rounded-lg px-3 py-2 text-sm text-white placeholder-platinum-600 focus:border-gold-500/50 focus:outline-none" />
                            <input value={c.personality} onChange={e => updateCharacter(idx, 'personality', e.target.value)} placeholder="Personality traits" className="col-span-2 bg-black/30 border border-white/5 rounded-lg px-3 py-2 text-sm text-white placeholder-platinum-600 focus:border-gold-500/50 focus:outline-none" />
                          </div>
                          <textarea value={c.backstory} onChange={e => updateCharacter(idx, 'backstory', e.target.value)} rows={2} placeholder="Short backstory (optional)" className="mt-3 w-full bg-black/30 border border-white/5 rounded-lg px-3 py-2 text-sm text-white placeholder-platinum-600 focus:border-gold-500/50 focus:outline-none resize-none" />
                        </div>
                      ))}
                    </div>
                    <button onClick={addCharacter} className="mt-4 flex items-center gap-2 text-sm text-gold-400 hover:text-gold-300 transition-colors">
                      <Plus className="w-4 h-4" /> Add Another Character
                    </button>
                    <div className="mt-8 flex gap-3">
                      <button onClick={() => setStep(4)} className="btn-primary-gold px-6 py-2.5 rounded-lg bg-gradient-to-r from-gold-600 to-gold-500 text-black font-medium flex items-center gap-2">
                        Next: Art Style <ArrowRight className="w-4 h-4" />
                      </button>
                      <button onClick={() => { setCharacters([{ ...emptyChar }]); setStep(4); }} className="px-6 py-2.5 rounded-lg border border-white/10 text-sm text-platinum-400 hover:text-white hover:border-white/20 transition-all">
                        Skip — Let AI decide
                      </button>
                    </div>
                  </motion.div>
                )}

                {/* Step 4: Art Style */}
                {step === 4 && (
                  <motion.div key="step4" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                    <h2 className="text-2xl font-formal font-bold mb-6 flex items-center gap-2"><Palette className="w-6 h-6 text-gold-400" /> Visual Style</h2>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-6">
                      {ART_STYLES.map(s => (
                        <button
                          key={s.id}
                          onClick={() => setArtStyle(s.id)}
                          className={`p-4 rounded-xl border text-left transition-all ${
                            artStyle === s.id ? 'border-gold-500 bg-gold-500/10' : 'border-white/10 bg-[#111] hover:border-white/20'
                          }`}
                        >
                          <span className="font-medium text-white block">{s.label}</span>
                          <span className="text-xs text-platinum-500">{s.desc}</span>
                        </button>
                      ))}
                    </div>
                    <div className="mb-8">
                      <label className="text-sm text-platinum-300 mb-2 block">Color Palette</label>
                      <div className="flex flex-wrap gap-2">
                        {COLOR_PALETTES.map(cp => (
                          <button key={cp} onClick={() => setColorPalette(colorPalette === cp ? '' : cp)} className={`px-3 py-1 rounded-full text-xs border capitalize transition-all ${
                            colorPalette === cp ? 'border-gold-500 bg-gold-500/10 text-gold-400' : 'border-white/10 text-platinum-400 hover:border-white/20'
                          }`}>{cp}</button>
                        ))}
                      </div>
                    </div>
                    <button onClick={() => setStep(5)} className="btn-primary-gold px-6 py-2.5 rounded-lg bg-gradient-to-r from-gold-600 to-gold-500 text-black font-medium flex items-center gap-2">
                      Review & Create <ArrowRight className="w-4 h-4" />
                    </button>
                  </motion.div>
                )}

                {/* Step 5: Review */}
                {step === 5 && (
                  <motion.div key="step5" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                    <h2 className="text-2xl font-formal font-bold mb-6 flex items-center gap-2"><Wand2 className="w-6 h-6 text-gold-400" /> Review Your Project</h2>
                    <div className="bg-[#111] border border-white/10 rounded-xl p-6 space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div><span className="text-xs text-platinum-500 block">Title</span><span className="text-white font-medium">{title}</span></div>
                        <div><span className="text-xs text-platinum-500 block">Genre</span><span className="text-white capitalize">{genre}</span></div>
                        <div><span className="text-xs text-platinum-500 block">Art Style</span><span className="text-white capitalize">{artStyle}</span></div>
                        <div><span className="text-xs text-platinum-500 block">Mood</span><span className="text-white capitalize">{mood || 'AI decides'}</span></div>
                        {setting && <div><span className="text-xs text-platinum-500 block">Setting</span><span className="text-white">{setting}</span></div>}
                        {timePeriod && <div><span className="text-xs text-platinum-500 block">Time Period</span><span className="text-white">{timePeriod}</span></div>}
                        {targetAudience && <div><span className="text-xs text-platinum-500 block">Audience</span><span className="text-white capitalize">{targetAudience}</span></div>}
                        {colorPalette && <div><span className="text-xs text-platinum-500 block">Colors</span><span className="text-white capitalize">{colorPalette}</span></div>}
                      </div>
                      {plotSummary && (
                        <div><span className="text-xs text-platinum-500 block mb-1">Plot</span><p className="text-sm text-platinum-300">{plotSummary}</p></div>
                      )}
                      {characters.filter(c => c.name.trim()).length > 0 && (
                        <div>
                          <span className="text-xs text-platinum-500 block mb-2">Characters</span>
                          <div className="space-y-2">
                            {characters.filter(c => c.name.trim()).map((c, i) => (
                              <div key={i} className="bg-black/20 rounded-lg p-3">
                                <span className="text-sm font-medium text-white">{c.name}</span>
                                <span className="text-xs text-platinum-500 ml-2 capitalize">({c.role})</span>
                                {c.appearance && <p className="text-xs text-platinum-400 mt-1">{c.appearance}</p>}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                    <button
                      onClick={handleCustomCreate}
                      className="mt-6 btn-primary-gold px-8 py-3 rounded-lg bg-gradient-to-r from-gold-600 to-gold-500 text-black font-semibold flex items-center gap-2 text-lg hover:shadow-lg hover:shadow-gold-500/20 transition-all"
                    >
                      <Wand2 className="w-5 h-5" /> Generate Animated Story
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}

        </motion.div>
      </main>
    </div>
  );
}

export function NewAnimatedContent() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center"><Loader2 className="w-8 h-8 text-gold-400 animate-spin" /></div>}>
      <NewAnimatedInner />
    </Suspense>
  );
}
