"use client";
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Header } from '../components/header';
import { CloudBackground } from '../components/cloud-background';
import { Trophy, Clock, Users, Flame, Star, ArrowRight, Sparkles, ChevronRight, BookOpen, Plus, X, Loader2, Calendar } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';

interface Challenge {
  id: string;
  title: string;
  description: string;
  bookGenre: string | null;
  difficulty: string;
  startsAt: string;
  endsAt: string;
  isActive: boolean;
  bannerImageUrl: string | null;
  submissionCount: number;
  isLive: boolean;
  isUpcoming: boolean;
  isPast: boolean;
}

const DIFFICULTY_COLORS: Record<string, string> = {
  beginner: 'text-green-400 bg-green-400/10 border-green-400/20',
  intermediate: 'text-gold-400 bg-gold-400/10 border-gold-400/20',
  advanced: 'text-red-400 bg-red-400/10 border-red-400/20',
};

const DIFFICULTY_LABELS: Record<string, string> = {
  beginner: '🌱 Beginner',
  intermediate: '🔥 Intermediate',
  advanced: '💎 Advanced',
};

function getTimeRemaining(endDate: string) {
  const diff = new Date(endDate).getTime() - Date.now();
  if (diff <= 0) return 'Ended';
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  if (days > 0) return `${days}d ${hours}h left`;
  const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  return `${hours}h ${mins}m left`;
}

function getTimeUntilStart(startDate: string) {
  const diff = new Date(startDate).getTime() - Date.now();
  if (diff <= 0) return 'Starting now';
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  if (days > 0) return `Starts in ${days}d`;
  const hours = Math.floor(diff / (1000 * 60 * 60));
  return `Starts in ${hours}h`;
}

export function ChallengesContent() {
  const { data: session, status } = useSession() || {};
  const router = useRouter();
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'live' | 'upcoming' | 'past'>('all');
  const isAdmin = (session?.user as { role?: string } | undefined)?.role === 'admin';
  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [aiGenerating, setAiGenerating] = useState(false);
  const [newChallenge, setNewChallenge] = useState({
    title: '', description: '', bookGenre: '', difficulty: 'intermediate',
    startsAt: '', endsAt: '', prize: '',
  });

  const handleAIGenerate = async () => {
    setAiGenerating(true);
    try {
      const res = await fetch('/api/challenges/generate', { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        setNewChallenge({
          title: data.challenge.title || '',
          description: data.challenge.description || '',
          bookGenre: data.challenge.bookGenre || '',
          difficulty: data.challenge.difficulty || 'intermediate',
          startsAt: data.challenge.startsAt || '',
          endsAt: data.challenge.endsAt || '',
          prize: data.challenge.prize || '',
        });
        if (!showCreate) setShowCreate(true);
      } else {
        const err = await res.json();
        alert(err.error || 'AI generation failed. Try again!');
      }
    } catch (err) {
      console.error('AI generate error:', err);
      alert('Failed to generate. Please try again.');
    } finally {
      setAiGenerating(false);
    }
  };

  useEffect(() => {
    if (status === 'unauthenticated') router.replace('/login');
  }, [status, router]);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch('/api/challenges');
        if (res.ok) {
          const data = await res.json();
          setChallenges(data.challenges || []);
        }
      } catch (err) {
        console.error('Failed to load challenges:', err);
      } finally {
        setLoading(false);
      }
    }
    if (status === 'authenticated') load();
  }, [status]);

  const handleCreateChallenge = async () => {
    if (!newChallenge.title || !newChallenge.description || !newChallenge.startsAt || !newChallenge.endsAt) {
      alert('Please fill in title, description, start date, and end date.');
      return;
    }
    setCreating(true);
    try {
      const res = await fetch('/api/challenges', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...newChallenge,
          bookGenre: newChallenge.bookGenre || null,
          prize: newChallenge.prize || null,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const now = new Date();
        const enriched = {
          ...data.challenge,
          submissionCount: 0,
          isLive: new Date(data.challenge.startsAt) <= now && new Date(data.challenge.endsAt) > now,
          isUpcoming: new Date(data.challenge.startsAt) > now,
          isPast: new Date(data.challenge.endsAt) <= now,
        };
        setChallenges(prev => [enriched, ...prev]);
        setShowCreate(false);
        setNewChallenge({ title: '', description: '', bookGenre: '', difficulty: 'intermediate', startsAt: '', endsAt: '', prize: '' });
      } else {
        const err = await res.json();
        alert(err.error || 'Failed to create challenge');
      }
    } catch (err) {
      console.error('Create challenge error:', err);
      alert('Failed to create challenge. Please try again.');
    } finally {
      setCreating(false);
    }
  };

  const filtered = challenges.filter(c => {
    if (filter === 'live') return c.isLive;
    if (filter === 'upcoming') return c.isUpcoming;
    if (filter === 'past') return c.isPast;
    return true;
  });

  const liveChallenges = challenges.filter(c => c.isLive);

  if (status === 'loading' || loading) {
    return (
      <div className="min-h-screen bg-obsidian-950 relative">
        <CloudBackground />
        <Header />
        <div className="flex items-center justify-center pt-40">
          <div className="w-8 h-8 border-2 border-gold-400 border-t-transparent rounded-full animate-spin" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-obsidian-950 relative">
      <CloudBackground />
      <Header />
      <div className="relative z-10 max-w-6xl mx-auto px-4 pt-28 pb-20">
        {/* Hero */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <div className="inline-flex items-center gap-2 bg-gold-400/10 border border-gold-400/20 rounded-full px-4 py-1.5 mb-4">
            <Trophy className="w-4 h-4 text-gold-400" />
            <span className="text-sm text-gold-400 font-medium">Author Challenges</span>
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
            Cinematic <span className="text-gold-400">Challenges</span>
          </h1>
          <p className="text-platinum-400 text-lg max-w-2xl mx-auto">
            Weekly creative prompts to push your cinematic storytelling. Adapt scenes, reimagine genres, and showcase your directorial vision.
          </p>
        </motion.div>

        {/* Create Challenge (Admin) */}
        {isAdmin && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="mb-8">
            {!showCreate ? (
              <div className="flex items-center gap-3 flex-wrap">
                <button
                  onClick={() => setShowCreate(true)}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-gold-600 to-amber-600 text-sm font-semibold text-black hover:from-gold-500 hover:to-amber-500 transition-all shadow-lg shadow-gold-500/20"
                >
                  <Plus className="w-4 h-4" /> Create New Challenge
                </button>
                <button
                  onClick={handleAIGenerate}
                  disabled={aiGenerating}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 text-sm font-semibold text-white hover:from-purple-500 hover:to-indigo-500 transition-all shadow-lg shadow-purple-500/20 disabled:opacity-50"
                >
                  {aiGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                  {aiGenerating ? 'AI Thinking...' : 'AI Generate Challenge'}
                </button>
              </div>
            ) : (
              <div className="rounded-xl border border-gold-400/30 bg-obsidian-900/80 backdrop-blur-sm p-6 space-y-4">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    <Trophy className="w-5 h-5 text-gold-400" /> New Challenge
                  </h3>
                  <button onClick={() => setShowCreate(false)} className="text-platinum-500 hover:text-white transition-colors">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div>
                  <label className="text-sm text-platinum-400 mb-1.5 block">Title *</label>
                  <input
                    value={newChallenge.title}
                    onChange={e => setNewChallenge(p => ({ ...p, title: e.target.value }))}
                    placeholder="e.g., Gothic Horror Showdown"
                    className="w-full bg-black/50 border border-white/20 rounded-lg px-3 py-2.5 text-white text-sm focus:border-gold-400 focus:outline-none placeholder:text-platinum-600"
                  />
                </div>

                <div>
                  <label className="text-sm text-platinum-400 mb-1.5 block">Description *</label>
                  <textarea
                    value={newChallenge.description}
                    onChange={e => setNewChallenge(p => ({ ...p, description: e.target.value }))}
                    placeholder="Describe the challenge, rules, and what participants should create..."
                    rows={3}
                    className="w-full bg-black/50 border border-white/20 rounded-lg px-3 py-2.5 text-white text-sm resize-none focus:border-gold-400 focus:outline-none placeholder:text-platinum-600"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm text-platinum-400 mb-1.5 block">Genre (optional)</label>
                    <input
                      value={newChallenge.bookGenre}
                      onChange={e => setNewChallenge(p => ({ ...p, bookGenre: e.target.value }))}
                      placeholder="e.g., Horror, Fantasy, Sci-Fi"
                      className="w-full bg-black/50 border border-white/20 rounded-lg px-3 py-2.5 text-white text-sm focus:border-gold-400 focus:outline-none placeholder:text-platinum-600"
                    />
                  </div>
                  <div>
                    <label className="text-sm text-platinum-400 mb-1.5 block">Difficulty</label>
                    <select
                      value={newChallenge.difficulty}
                      onChange={e => setNewChallenge(p => ({ ...p, difficulty: e.target.value }))}
                      className="w-full bg-black/50 border border-white/20 rounded-lg px-3 py-2.5 text-white text-sm focus:border-gold-400 focus:outline-none"
                    >
                      <option value="beginner">🌱 Beginner</option>
                      <option value="intermediate">🔥 Intermediate</option>
                      <option value="advanced">💎 Advanced</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="text-sm text-platinum-400 mb-1.5 block">Prize (optional)</label>
                  <input
                    value={newChallenge.prize}
                    onChange={e => setNewChallenge(p => ({ ...p, prize: e.target.value }))}
                    placeholder="e.g., Winner gets 1 free month of Visionary"
                    className="w-full bg-black/50 border border-white/20 rounded-lg px-3 py-2.5 text-white text-sm focus:border-gold-400 focus:outline-none placeholder:text-platinum-600"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm text-platinum-400 mb-1.5 block flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" /> Start Date *
                    </label>
                    <input
                      type="datetime-local"
                      value={newChallenge.startsAt}
                      onChange={e => setNewChallenge(p => ({ ...p, startsAt: e.target.value }))}
                      className="w-full bg-black/50 border border-white/20 rounded-lg px-3 py-2.5 text-white text-sm focus:border-gold-400 focus:outline-none [color-scheme:dark]"
                    />
                  </div>
                  <div>
                    <label className="text-sm text-platinum-400 mb-1.5 block flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" /> End Date *
                    </label>
                    <input
                      type="datetime-local"
                      value={newChallenge.endsAt}
                      onChange={e => setNewChallenge(p => ({ ...p, endsAt: e.target.value }))}
                      className="w-full bg-black/50 border border-white/20 rounded-lg px-3 py-2.5 text-white text-sm focus:border-gold-400 focus:outline-none [color-scheme:dark]"
                    />
                  </div>
                </div>

                <div className="flex gap-3 pt-2 flex-wrap">
                  <button
                    onClick={handleCreateChallenge}
                    disabled={creating || aiGenerating}
                    className="px-6 py-2.5 rounded-lg bg-gold-400 text-black font-medium hover:bg-gold-300 transition-all disabled:opacity-50 flex items-center gap-2"
                  >
                    {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                    {creating ? 'Creating...' : 'Launch Challenge'}
                  </button>
                  <button
                    onClick={handleAIGenerate}
                    disabled={aiGenerating || creating}
                    className="px-6 py-2.5 rounded-lg bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-medium hover:from-purple-500 hover:to-indigo-500 transition-all disabled:opacity-50 flex items-center gap-2"
                  >
                    {aiGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                    {aiGenerating ? 'Generating...' : 'AI Fill'}
                  </button>
                  <button
                    onClick={() => setShowCreate(false)}
                    className="px-6 py-2.5 rounded-lg bg-white/10 text-white hover:bg-white/20 transition-all"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        )}

        {/* Featured Live Challenge */}
        {liveChallenges.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="mb-12"
          >
            <Link href={`/challenges/${liveChallenges[0].id}`}>
              <div className="relative rounded-2xl overflow-hidden border border-gold-400/30 bg-gradient-to-br from-gold-400/10 via-obsidian-900/80 to-obsidian-950 p-8 md:p-10 hover:border-gold-400/50 transition-all group cursor-pointer">
                <div className="absolute top-4 right-4 flex items-center gap-2">
                  <span className="flex items-center gap-1.5 bg-red-500/20 border border-red-500/30 text-red-400 text-xs font-bold px-3 py-1 rounded-full">
                    <Flame className="w-3 h-3" /> LIVE NOW
                  </span>
                </div>
                <div className="flex items-start gap-4 mb-3">
                  <div className="w-12 h-12 rounded-xl bg-gold-400/20 flex items-center justify-center flex-shrink-0">
                    <Trophy className="w-6 h-6 text-gold-400" />
                  </div>
                  <div>
                    <h2 className="text-2xl md:text-3xl font-bold text-white group-hover:text-gold-400 transition-colors">{liveChallenges[0].title}</h2>
                    <div className="flex items-center gap-4 mt-2 text-sm text-platinum-400">
                      <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {getTimeRemaining(liveChallenges[0].endsAt)}</span>
                      <span className="flex items-center gap-1"><Users className="w-3.5 h-3.5" /> {liveChallenges[0].submissionCount} entries</span>
                      {liveChallenges[0].bookGenre && (
                        <span className="flex items-center gap-1"><BookOpen className="w-3.5 h-3.5" /> {liveChallenges[0].bookGenre}</span>
                      )}
                    </div>
                  </div>
                </div>
                <p className="text-platinum-300 text-base leading-relaxed mt-4 line-clamp-3">{liveChallenges[0].description}</p>
                <div className="mt-6 flex items-center gap-3">
                  <span className={`text-xs font-medium px-3 py-1 rounded-full border ${DIFFICULTY_COLORS[liveChallenges[0].difficulty] || DIFFICULTY_COLORS.intermediate}`}>
                    {DIFFICULTY_LABELS[liveChallenges[0].difficulty] || liveChallenges[0].difficulty}
                  </span>
                  <span className="text-gold-400 text-sm font-medium flex items-center gap-1 ml-auto group-hover:gap-2 transition-all">
                    Enter Challenge <ArrowRight className="w-4 h-4" />
                  </span>
                </div>
              </div>
            </Link>
          </motion.div>
        )}

        {/* Filter Tabs */}
        <div className="flex items-center gap-2 mb-8 overflow-x-auto pb-2">
          {(['all', 'live', 'upcoming', 'past'] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-all whitespace-nowrap ${
                filter === tab
                  ? 'bg-gold-400/20 text-gold-400 border border-gold-400/30'
                  : 'bg-white/5 text-platinum-400 border border-white/10 hover:bg-white/10'
              }`}
            >
              {tab === 'all' ? 'All Challenges' : tab === 'live' ? '🔴 Live' : tab === 'upcoming' ? '⏳ Upcoming' : '📜 Past'}
            </button>
          ))}
        </div>

        {/* Challenge Grid */}
        {filtered.length === 0 ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-20">
            <Trophy className="w-12 h-12 text-platinum-700 mx-auto mb-4" />
            <p className="text-platinum-500 text-lg">No challenges found</p>
            <p className="text-platinum-600 text-sm mt-1">
              {filter === 'live' ? 'No live challenges right now. Check back soon!' : 'New challenges are posted regularly.'}
            </p>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <AnimatePresence mode="popLayout">
              {filtered.map((challenge, i) => (
                <motion.div
                  key={challenge.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ delay: i * 0.05 }}
                  layout
                >
                  <Link href={`/challenges/${challenge.id}`}>
                    <div className="rounded-xl overflow-hidden border border-white/10 bg-obsidian-900/60 backdrop-blur-sm hover:border-gold-400/30 transition-all group cursor-pointer h-full flex flex-col">
                      {/* Status bar */}
                      <div className={`px-4 py-2 text-xs font-medium flex items-center justify-between ${
                        challenge.isLive ? 'bg-red-500/10 text-red-400' :
                        challenge.isUpcoming ? 'bg-blue-500/10 text-blue-400' :
                        'bg-white/5 text-platinum-500'
                      }`}>
                        <span className="flex items-center gap-1.5">
                          {challenge.isLive ? <><Flame className="w-3 h-3" /> Live</> :
                           challenge.isUpcoming ? <><Clock className="w-3 h-3" /> {getTimeUntilStart(challenge.startsAt)}</> :
                           <><Star className="w-3 h-3" /> Completed</>}
                        </span>
                        {challenge.isLive && <span>{getTimeRemaining(challenge.endsAt)}</span>}
                      </div>
                      <div className="p-5 flex-1 flex flex-col">
                        <h3 className="text-lg font-bold text-white group-hover:text-gold-400 transition-colors mb-2">{challenge.title}</h3>
                        <p className="text-platinum-400 text-sm leading-relaxed line-clamp-3 flex-1">{challenge.description}</p>
                        <div className="mt-4 flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <span className={`text-xs font-medium px-2.5 py-0.5 rounded-full border ${DIFFICULTY_COLORS[challenge.difficulty] || DIFFICULTY_COLORS.intermediate}`}>
                              {DIFFICULTY_LABELS[challenge.difficulty] || challenge.difficulty}
                            </span>
                            <span className="text-xs text-platinum-500 flex items-center gap-1">
                              <Users className="w-3 h-3" /> {challenge.submissionCount}
                            </span>
                          </div>
                          <ChevronRight className="w-4 h-4 text-platinum-600 group-hover:text-gold-400 transition-colors" />
                        </div>
                      </div>
                    </div>
                  </Link>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
}
