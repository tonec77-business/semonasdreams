"use client";
import { useSession } from 'next-auth/react';
import { useRouter, useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Header } from '../../components/header';
import { CloudBackground } from '../../components/cloud-background';
import { Trophy, Clock, Users, Flame, Star, ArrowLeft, Heart, Send, BookOpen, Film, Loader2, CheckCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';

interface Submission {
  id: string;
  userId: string;
  comment: string | null;
  likes: number;
  createdAt: string;
  user: { id: string; name: string | null; profileImageUrl: string | null };
  project: { id: string; title: string; thumbnailUrl: string | null; scenes: { imageUrl: string | null }[] } | null;
}

interface ChallengeDetail {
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
  submissions: Submission[];
  userSubmission: Submission | null;
}

interface UserProject {
  id: string;
  title: string;
  status: string;
}

const DIFFICULTY_COLORS: Record<string, string> = {
  beginner: 'text-green-400 bg-green-400/10 border-green-400/20',
  intermediate: 'text-gold-400 bg-gold-400/10 border-gold-400/20',
  advanced: 'text-red-400 bg-red-400/10 border-red-400/20',
};

function getTimeRemaining(endDate: string) {
  const diff = new Date(endDate).getTime() - Date.now();
  if (diff <= 0) return 'Ended';
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  if (days > 0) return `${days}d ${hours}h remaining`;
  const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  return `${hours}h ${mins}m remaining`;
}

export function ChallengeDetailContent() {
  const { data: session, status } = useSession() || {};
  const router = useRouter();
  const params = useParams();
  const challengeId = params?.id as string;

  const [challenge, setChallenge] = useState<ChallengeDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showSubmitForm, setShowSubmitForm] = useState(false);
  const [selectedProject, setSelectedProject] = useState('');
  const [comment, setComment] = useState('');
  const [userProjects, setUserProjects] = useState<UserProject[]>([]);
  const [likedIds, setLikedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (status === 'unauthenticated') router.replace('/login');
  }, [status, router]);

  useEffect(() => {
    async function load() {
      try {
        const [chalRes, projRes] = await Promise.all([
          fetch(`/api/challenges/${challengeId}`),
          fetch('/api/projects'),
        ]);
        if (chalRes.ok) {
          const data = await chalRes.json();
          setChallenge(data.challenge);
        }
        if (projRes.ok) {
          const data = await projRes.json();
          setUserProjects((data.projects || []).filter((p: UserProject) => p.status === 'completed'));
        }
      } catch (err) {
        console.error('Failed to load challenge:', err);
      } finally {
        setLoading(false);
      }
    }
    if (status === 'authenticated') load();
  }, [status, challengeId]);

  const handleSubmit = async () => {
    if (submitting) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/challenges/${challengeId}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId: selectedProject || undefined, comment: comment.trim() || undefined }),
      });
      if (res.ok) {
        const data = await res.json();
        setChallenge(prev => prev ? {
          ...prev,
          submissions: [data.submission, ...prev.submissions],
          submissionCount: prev.submissionCount + 1,
          userSubmission: data.submission,
        } : prev);
        setShowSubmitForm(false);
        setComment('');
        setSelectedProject('');
      } else {
        const err = await res.json();
        alert(err.error || 'Failed to submit');
      }
    } catch (err) {
      console.error('Submit error:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleLike = async (submissionId: string) => {
    if (likedIds.has(submissionId)) return;
    setLikedIds(prev => new Set(prev).add(submissionId));
    try {
      const res = await fetch(`/api/challenges/${challengeId}/submit`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ submissionId }),
      });
      if (res.ok) {
        const data = await res.json();
        setChallenge(prev => prev ? {
          ...prev,
          submissions: prev.submissions.map(s => s.id === submissionId ? { ...s, likes: data.likes } : s),
        } : prev);
      }
    } catch (err) {
      console.error('Like error:', err);
    }
  };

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

  if (!challenge) {
    return (
      <div className="min-h-screen bg-obsidian-950 relative">
        <CloudBackground />
        <Header />
        <div className="text-center pt-40">
          <p className="text-platinum-500 text-lg">Challenge not found</p>
          <Link href="/challenges" className="text-gold-400 text-sm mt-2 inline-block hover:underline">← Back to Challenges</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-obsidian-950 relative">
      <CloudBackground />
      <Header />
      <div className="relative z-10 max-w-4xl mx-auto px-4 pt-28 pb-20">
        {/* Back */}
        <Link href="/challenges" className="inline-flex items-center gap-1.5 text-platinum-400 hover:text-gold-400 text-sm mb-6 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back to Challenges
        </Link>

        {/* Challenge Header */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-10">
          <div className="flex items-center gap-3 mb-4">
            {challenge.isLive ? (
              <span className="flex items-center gap-1.5 bg-red-500/20 border border-red-500/30 text-red-400 text-xs font-bold px-3 py-1 rounded-full">
                <Flame className="w-3 h-3" /> LIVE
              </span>
            ) : challenge.isUpcoming ? (
              <span className="flex items-center gap-1.5 bg-blue-500/20 border border-blue-500/30 text-blue-400 text-xs font-bold px-3 py-1 rounded-full">
                <Clock className="w-3 h-3" /> UPCOMING
              </span>
            ) : (
              <span className="flex items-center gap-1.5 bg-white/10 border border-white/20 text-platinum-400 text-xs font-bold px-3 py-1 rounded-full">
                <Star className="w-3 h-3" /> COMPLETED
              </span>
            )}
            <span className={`text-xs font-medium px-3 py-1 rounded-full border ${DIFFICULTY_COLORS[challenge.difficulty] || DIFFICULTY_COLORS.intermediate}`}>
              {challenge.difficulty}
            </span>
          </div>

          <h1 className="text-3xl md:text-4xl font-bold text-white mb-4">{challenge.title}</h1>
          <p className="text-platinum-300 text-lg leading-relaxed mb-6">{challenge.description}</p>

          <div className="flex flex-wrap items-center gap-4 text-sm text-platinum-400">
            {challenge.isLive && (
              <span className="flex items-center gap-1.5 bg-red-500/10 text-red-400 px-3 py-1.5 rounded-lg">
                <Clock className="w-3.5 h-3.5" /> {getTimeRemaining(challenge.endsAt)}
              </span>
            )}
            <span className="flex items-center gap-1.5"><Users className="w-3.5 h-3.5" /> {challenge.submissionCount} entries</span>
            {challenge.bookGenre && <span className="flex items-center gap-1.5"><BookOpen className="w-3.5 h-3.5" /> {challenge.bookGenre}</span>}
          </div>
        </motion.div>

        {/* Submit Section */}
        {challenge.isLive && !challenge.userSubmission && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="mb-10">
            {!showSubmitForm ? (
              <button
                onClick={() => setShowSubmitForm(true)}
                className="w-full py-4 rounded-xl bg-gradient-to-r from-gold-400/20 to-gold-500/10 border border-gold-400/30 text-gold-400 font-medium hover:from-gold-400/30 hover:to-gold-500/20 transition-all flex items-center justify-center gap-2"
              >
                <Send className="w-5 h-5" /> Submit Your Entry
              </button>
            ) : (
              <div className="rounded-xl border border-gold-400/30 bg-obsidian-900/80 p-6 space-y-4">
                <h3 className="text-white font-bold flex items-center gap-2"><Send className="w-4 h-4 text-gold-400" /> Submit Entry</h3>
                <div>
                  <label className="text-sm text-platinum-400 mb-1.5 block">Link a Project (optional)</label>
                  <select
                    value={selectedProject}
                    onChange={e => setSelectedProject(e.target.value)}
                    className="w-full bg-black/50 border border-white/20 rounded-lg px-3 py-2.5 text-white text-sm focus:border-gold-400 focus:outline-none"
                  >
                    <option value="">No project linked</option>
                    {userProjects.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-sm text-platinum-400 mb-1.5 block">Director&apos;s Note (optional)</label>
                  <textarea
                    value={comment}
                    onChange={e => setComment(e.target.value)}
                    placeholder="Share your creative vision, approach, or what inspired your adaptation..."
                    rows={3}
                    className="w-full bg-black/50 border border-white/20 rounded-lg px-3 py-2.5 text-white text-sm resize-none focus:border-gold-400 focus:outline-none placeholder:text-platinum-600"
                  />
                </div>
                <div className="flex gap-3">
                  <button
                    onClick={handleSubmit}
                    disabled={submitting}
                    className="px-6 py-2.5 rounded-lg bg-gold-400 text-black font-medium hover:bg-gold-300 transition-all disabled:opacity-50 flex items-center gap-2"
                  >
                    {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                    {submitting ? 'Submitting...' : 'Submit'}
                  </button>
                  <button
                    onClick={() => { setShowSubmitForm(false); setComment(''); setSelectedProject(''); }}
                    className="px-6 py-2.5 rounded-lg bg-white/10 text-white hover:bg-white/20 transition-all"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        )}

        {/* Already submitted */}
        {challenge.userSubmission && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="mb-10">
            <div className="rounded-xl border border-green-500/30 bg-green-500/10 p-4 flex items-center gap-3">
              <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0" />
              <div>
                <p className="text-green-400 font-medium text-sm">You&apos;ve submitted to this challenge!</p>
                <p className="text-platinum-400 text-xs mt-0.5">Your entry is visible in the gallery below.</p>
              </div>
            </div>
          </motion.div>
        )}

        {/* Submissions Gallery */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
            <Film className="w-5 h-5 text-gold-400" /> Submissions ({challenge.submissionCount})
          </h2>

          {challenge.submissions.length === 0 ? (
            <div className="text-center py-16 rounded-xl border border-white/5 bg-obsidian-900/40">
              <Trophy className="w-10 h-10 text-platinum-700 mx-auto mb-3" />
              <p className="text-platinum-500">No submissions yet</p>
              <p className="text-platinum-600 text-sm mt-1">Be the first to enter!</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {challenge.submissions.map((sub, i) => {
                const previewImg = sub.project?.scenes?.[0]?.imageUrl || sub.project?.thumbnailUrl;
                return (
                  <motion.div
                    key={sub.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className="rounded-xl border border-white/10 bg-obsidian-900/60 overflow-hidden hover:border-white/20 transition-all"
                  >
                    {previewImg && (
                      <div className="aspect-video bg-black relative">
                        <img src={previewImg} alt={sub.project?.title || 'Submission'} className="w-full h-full object-cover" />
                      </div>
                    )}
                    <div className="p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-gold-400 to-gold-600 flex items-center justify-center text-black text-xs font-bold">
                          {sub.user?.name?.[0]?.toUpperCase() || '?'}
                        </div>
                        <div>
                          <p className="text-white text-sm font-medium">{sub.user?.name || 'Anonymous'}</p>
                          <p className="text-platinum-600 text-xs">{new Date(sub.createdAt).toLocaleDateString()}</p>
                        </div>
                      </div>
                      {sub.project && (
                        <Link href={`/projects/${sub.project.id}`} className="text-gold-400 text-sm hover:underline flex items-center gap-1 mb-2">
                          <Film className="w-3 h-3" /> {sub.project.title}
                        </Link>
                      )}
                      {sub.comment && <p className="text-platinum-300 text-sm leading-relaxed mb-3">{sub.comment}</p>}
                      <button
                        onClick={() => handleLike(sub.id)}
                        disabled={likedIds.has(sub.id)}
                        className={`flex items-center gap-1.5 text-sm transition-all ${
                          likedIds.has(sub.id) ? 'text-red-400' : 'text-platinum-500 hover:text-red-400'
                        }`}
                      >
                        <Heart className={`w-4 h-4 ${likedIds.has(sub.id) ? 'fill-current' : ''}`} /> {sub.likes}
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
