"use client";
import { useState, useEffect, useCallback, useRef } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { Film, Loader2, Play, CheckCircle2, AlertCircle, Clock, Clapperboard, ArrowLeft, RefreshCw, ExternalLink, Download } from 'lucide-react';
import { CloudBackground } from '../../components/cloud-background';
import { HummingbirdBackground } from '../../components/hummingbird-bg';

interface ChapterStatus {
  id: string;
  chapterIndex: number;
  chapterTitle: string;
  projectId: string | null;
  status: string;
  videoUrl: string | null;
  thumbnailUrl: string | null;
  error: string | null;
}

interface MovieDetail {
  id: string;
  title: string;
  status: string;
  progress: number;
  totalChapters: number;
  completedChapters: number;
  videoUrl: string | null;
  currentStep: string | null;
  voiceStyle: string;
  pacing: string;
  sceneCount: number;
  aestheticEngine: string | null;
  createdAt: string;
  book: {
    id: string;
    title: string;
    author: string;
    coverImageUrl: string | null;
  };
  chapterProjects: {
    id: string;
    chapterIndex: number;
    chapterTitle: string;
    projectId: string | null;
    status: string;
    videoUrl: string | null;
    project: {
      id: string;
      title: string;
      status: string;
      videoUrl: string | null;
      thumbnailUrl: string | null;
    } | null;
  }[];
}

export function FullMovieDetailContent() {
  const { data: session, status: authStatus } = useSession() || {};
  const router = useRouter();
  const params = useParams();
  const movieId = params?.id as string;

  const [movie, setMovie] = useState<MovieDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [chapterStatuses, setChapterStatuses] = useState<ChapterStatus[]>([]);
  const [generatingChapter, setGeneratingChapter] = useState<number>(-1);
  const pollRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (authStatus === 'unauthenticated') router.push('/login');
  }, [authStatus, router]);

  const fetchMovie = useCallback(async () => {
    try {
      const res = await fetch(`/api/full-movie/${movieId}`);
      if (res.ok) {
        const data = await res.json();
        setMovie(data.movie);
      }
    } catch { }
    setLoading(false);
  }, [movieId]);

  useEffect(() => {
    if (authStatus === 'authenticated' && movieId) fetchMovie();
  }, [authStatus, movieId, fetchMovie]);

  // Poll status when generating
  const pollStatus = useCallback(async () => {
    try {
      const res = await fetch(`/api/full-movie/${movieId}/status`);
      if (res.ok) {
        const data = await res.json();
        setChapterStatuses(data.chapters || []);
        if (data.status === 'completed' || data.status === 'failed' || data.status === 'assembling') {
          if (pollRef.current) clearInterval(pollRef.current);
          setGenerating(false);
          fetchMovie();
        }
      }
    } catch { }
  }, [movieId, fetchMovie]);

  useEffect(() => {
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, []);

  // Start full movie generation
  const handleGenerate = async () => {
    if (!movie) return;
    setGenerating(true);
    setGeneratingChapter(0);

    try {
      // Step 1: Create projects for all chapters
      const initRes = await fetch(`/api/full-movie/${movieId}/generate`, { method: 'POST' });
      if (!initRes.ok) {
        const err = await initRes.json();
        alert(err.error || 'Failed to start generation');
        setGenerating(false);
        return;
      }
      const initData = await initRes.json();
      const chapters = initData.movie?.chapterProjects || [];

      // Step 2: Generate each chapter sequentially (with auto-retry)
      const generateChapter = async (ch: typeof chapters[0], chapterIdx: number): Promise<{ failed: boolean; videoUrl: string | null }> => {
        const genRes = await fetch(`/api/projects/${ch.projectId}/generate`, { method: 'POST' });
        let chapterFailed = false;
        let chapterVideoUrl: string | null = null;
        let shouldRetry = false;

        if (genRes.ok && genRes.body) {
          const reader = genRes.body.getReader();
          const decoder = new TextDecoder();
          let buffer = '';
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop() || '';
            for (const line of lines) {
              if (line.startsWith('data: ')) {
                try {
                  const evt = JSON.parse(line.slice(6));
                  if (evt.status === 'error') chapterFailed = true;
                  if (evt.status === 'retrying') shouldRetry = true;
                  if (evt.status === 'completed' && evt.videoUrl) chapterVideoUrl = evt.videoUrl;
                  if (evt.message) {
                    setChapterStatuses(prev => {
                      const updated = [...prev];
                      const existing = updated.find(s => s.chapterIndex === ch.chapterIndex);
                      if (existing) {
                        existing.status = evt.status === 'retrying' ? 'generating' : 'generating';
                      }
                      return updated;
                    });
                  }
                } catch { }
              }
            }
          }
        } else {
          chapterFailed = true;
        }

        // If the backend signaled auto-retry, call generate again (the backend already incremented retryCount)
        if (shouldRetry && !chapterVideoUrl) {
          console.log(`Chapter ${chapterIdx + 1} auto-retrying...`);
          setChapterStatuses(prev => {
            const updated = [...prev];
            const existing = updated.find(s => s.chapterIndex === ch.chapterIndex);
            if (existing) { existing.status = 'generating'; existing.error = null; }
            return updated;
          });
          return generateChapter(ch, chapterIdx);
        }

        return { failed: chapterFailed && !chapterVideoUrl, videoUrl: chapterVideoUrl };
      };

      for (let i = 0; i < chapters.length; i++) {
        const ch = chapters[i];
        if (!ch.projectId) continue;
        setGeneratingChapter(i);

        try {
          const result = await generateChapter(ch, i);
          setChapterStatuses(prev => {
            const updated = [...prev];
            const existing = updated.find(s => s.chapterIndex === ch.chapterIndex);
            if (result.failed) {
              if (existing) { existing.status = 'failed'; existing.error = 'Generation failed after retry'; }
            } else {
              if (existing) { existing.status = 'completed'; existing.videoUrl = result.videoUrl; }
              else updated.push({ id: ch.id, chapterIndex: ch.chapterIndex, chapterTitle: ch.chapterTitle, projectId: ch.projectId, status: 'completed', videoUrl: result.videoUrl, thumbnailUrl: null, error: null });
            }
            return updated;
          });
        } catch (err) {
          console.error(`Chapter ${i + 1} generation failed:`, err);
          setChapterStatuses(prev => {
            const updated = [...prev];
            const existing = updated.find(s => s.chapterIndex === ch.chapterIndex);
            if (existing) { existing.status = 'failed'; existing.error = 'Generation failed'; }
            return updated;
          });
        }
      }

      // Step 3: Mark as assembling / complete
      await fetch(`/api/full-movie/${movieId}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'completed' }),
      });

      setGenerating(false);
      setGeneratingChapter(-1);
      fetchMovie();
    } catch (err) {
      console.error('Full movie generation failed:', err);
      setGenerating(false);
    }
  };

  if (authStatus === 'loading' || loading) {
    return <div className="flex items-center justify-center min-h-screen bg-[#0a0a0a]"><Loader2 className="w-8 h-8 animate-spin text-gold-400" /></div>;
  }

  if (!movie) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-[#0a0a0a] gap-4">
        <AlertCircle className="w-12 h-12 text-platinum-600" />
        <p className="text-platinum-400">Movie not found</p>
        <Link href="/full-movie" className="text-gold-400 hover:underline">Back to movies</Link>
      </div>
    );
  }

  const allCompleted = movie.chapterProjects.every(cp => cp.project?.status === 'completed' || cp.project?.videoUrl);
  const hasAnyVideo = movie.chapterProjects.some(cp => cp.project?.videoUrl);

  return (
    <div className="min-h-screen bg-[#0a0a0a] relative overflow-hidden">
      <CloudBackground />
      <HummingbirdBackground variant="dark" />
      <div className="relative z-10 max-w-5xl mx-auto px-4 py-8">
        {/* Back link */}
        <Link href="/full-movie" className="inline-flex items-center gap-1.5 text-sm text-platinum-500 hover:text-gold-400 transition-colors mb-6">
          <ArrowLeft className="w-4 h-4" /> All Movies
        </Link>

        {/* Movie Header */}
        <div className="bg-[#111111] border border-white/5 rounded-2xl p-6 mb-6">
          <div className="flex items-start gap-5">
            {movie.book.coverImageUrl ? (
              <div className="w-24 h-32 relative rounded-xl overflow-hidden flex-shrink-0 bg-white/5">
                <Image src={movie.book.coverImageUrl} alt={movie.book.title} fill className="object-cover" sizes="96px" />
              </div>
            ) : (
              <div className="w-24 h-32 rounded-xl bg-white/5 flex items-center justify-center flex-shrink-0">
                <Clapperboard className="w-10 h-10 text-platinum-600" />
              </div>
            )}
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-gold-400/10 text-gold-400 border border-gold-400/20">
                  🎬 Full Movie
                </span>
                <span className="text-xs text-platinum-500">
                  {movie.totalChapters} chapters • {movie.voiceStyle} • {movie.pacing} pacing
                </span>
              </div>
              <h1 className="text-2xl font-bold text-white mb-1">{movie.title}</h1>
              <p className="text-sm text-platinum-500">
                Based on <Link href={`/books/${movie.book.id}`} className="text-gold-400 hover:underline">{movie.book.title}</Link> by {movie.book.author}
              </p>

              {/* Status & Progress */}
              {movie.status === 'generating' && (
                <div className="mt-4">
                  <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                    <motion.div
                      className="h-full bg-gradient-to-r from-gold-400 to-amber-500 rounded-full"
                      initial={{ width: 0 }}
                      animate={{ width: `${movie.progress}%` }}
                      transition={{ duration: 0.5 }}
                    />
                  </div>
                  <p className="text-xs text-platinum-600 mt-1.5">{movie.currentStep || 'Preparing...'}</p>
                </div>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-3 mt-5 pt-5 border-t border-white/5">
            {movie.status === 'draft' && (
              <button
                onClick={handleGenerate}
                disabled={generating}
                className="px-6 py-3 rounded-xl bg-gold-400 text-black font-semibold text-sm hover:bg-gold-300 transition-all disabled:opacity-50 flex items-center gap-2"
              >
                {generating ? (
                  <><Loader2 className="w-4 h-4 animate-spin" /> Generating...</>
                ) : (
                  <><Play className="w-4 h-4" /> Generate Full Movie</>
                )}
              </button>
            )}
            {movie.status === 'completed' && allCompleted && (
              <div className="flex items-center gap-2 text-emerald-400">
                <CheckCircle2 className="w-5 h-5" />
                <span className="text-sm font-medium">All chapters generated successfully!</span>
              </div>
            )}
            {movie.status === 'failed' && (
              <button
                onClick={handleGenerate}
                className="px-5 py-2.5 rounded-xl border border-gold-400/40 text-gold-400 font-medium text-sm hover:bg-gold-400/10 transition-all flex items-center gap-2"
              >
                <RefreshCw className="w-4 h-4" /> Retry Generation
              </button>
            )}
          </div>
        </div>

        {/* Chapter List */}
        <div className="bg-[#111111] border border-white/5 rounded-2xl p-6">
          <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <Film className="w-5 h-5 text-gold-400" />
            Chapters ({movie.chapterProjects.length})
          </h2>
          <div className="space-y-3">
            {movie.chapterProjects.map((cp, i) => {
              const chStatus = chapterStatuses.find(s => s.chapterIndex === cp.chapterIndex);
              const projectStatus = chStatus?.status || cp.project?.status || cp.status;
              const videoUrl = cp.project?.videoUrl || chStatus?.videoUrl;
              const isCurrentlyGenerating = generating && generatingChapter === i;

              return (
                <motion.div
                  key={cp.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.03 }}
                  className={`flex items-center gap-4 p-4 rounded-xl border transition-all ${
                    isCurrentlyGenerating
                      ? 'border-gold-400/30 bg-gold-400/5'
                      : projectStatus === 'completed' || videoUrl
                      ? 'border-emerald-400/20 bg-emerald-400/5'
                      : projectStatus === 'failed'
                      ? 'border-red-400/20 bg-red-400/5'
                      : 'border-white/5 bg-white/[0.01]'
                  }`}
                >
                  {/* Chapter number */}
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold flex-shrink-0 ${
                    projectStatus === 'completed' || videoUrl
                      ? 'bg-emerald-400/20 text-emerald-400'
                      : isCurrentlyGenerating
                      ? 'bg-gold-400/20 text-gold-400'
                      : 'bg-white/5 text-platinum-500'
                  }`}>
                    {projectStatus === 'completed' || videoUrl ? (
                      <CheckCircle2 className="w-5 h-5" />
                    ) : isCurrentlyGenerating ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : projectStatus === 'failed' ? (
                      <AlertCircle className="w-5 h-5 text-red-400" />
                    ) : (
                      <span>{i + 1}</span>
                    )}
                  </div>

                  {/* Chapter info */}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-white truncate">{cp.chapterTitle}</p>
                    <p className="text-xs text-platinum-600">
                      {isCurrentlyGenerating
                        ? 'Generating scenes, images, narration, and video...'
                        : projectStatus === 'completed' || videoUrl
                        ? 'Chapter video complete'
                        : projectStatus === 'failed'
                        ? 'Generation failed'
                        : 'Waiting to generate'}
                    </p>
                  </div>

                  {/* Actions */}
                  {(videoUrl || cp.project?.videoUrl) && cp.projectId && (
                    <Link
                      href={`/projects/${cp.projectId}`}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-gold-400 border border-gold-400/30 hover:bg-gold-400/10 transition-all"
                    >
                      <ExternalLink className="w-3 h-3" /> View
                    </Link>
                  )}
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* Completed Banner */}
        {allCompleted && hasAnyVideo && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-6 bg-gradient-to-br from-gold-400/10 to-amber-500/5 border border-gold-400/20 rounded-2xl p-6 text-center"
          >
            <Clapperboard className="w-10 h-10 text-gold-400 mx-auto mb-3" />
            <h3 className="text-xl font-bold text-white mb-2">🌟 Your Full Movie Is Ready!</h3>
            <p className="text-sm text-platinum-400 mb-4 max-w-md mx-auto">
              All {movie.totalChapters} chapters have been generated. Each chapter is available as an individual video in your projects.
            </p>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gold-400 text-black font-semibold hover:bg-gold-300 transition-all"
            >
              View All Projects <ExternalLink className="w-4 h-4" />
            </Link>
          </motion.div>
        )}
      </div>
    </div>
  );
}
