"use client";
import { useSession } from 'next-auth/react';
import { useRouter, useParams } from 'next/navigation';
import { useEffect, useState, useCallback, useRef } from 'react';
import { Header } from '../../components/header';
import { Loader2, Sparkles, Play, X, Download, ArrowLeft, CheckCircle, XCircle, RefreshCw, Film, Eye, Lock, Crown, Clock, Gift } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import { CloudBackground } from '../../components/cloud-background';
import { HummingbirdBackground } from '../../components/hummingbird-bg';

interface SceneItem {
  id: string;
  orderIndex: number;
  title: string;
  description: string;
  narrationText: string;
  imageUrl?: string;
  audioUrl?: string;
}

interface ProjectData {
  id: string;
  title: string;
  status: string;
  chapterTitle: string;
  voiceStyle: string;
  videoUrl?: string;
  thumbnailUrl?: string;
  errorMessage?: string;
  isTimeCapsule?: boolean;
  revealDate?: string | null;
  capsuleMessage?: string | null;
  book?: { title: string; author: string };
  scenes: SceneItem[];
}

const DOWNLOAD_ALLOWED_PLANS = ['visionary', 'studio'];

export function ProjectContent() {
  const { data: session, status: authStatus } = useSession() || {};
  const router = useRouter();
  const params = useParams();
  const projectId = params?.id as string;
  const [project, setProject] = useState<ProjectData | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [progressMessage, setProgressMessage] = useState('');
  const [currentStep, setCurrentStep] = useState('');
  const abortControllerRef = useRef<AbortController | null>(null);
  const [showVideoModal, setShowVideoModal] = useState(false);
  const [modalVideoSrc, setModalVideoSrc] = useState('');
  const [playingSceneIndex, setPlayingSceneIndex] = useState<number | null>(null);
  const [userPlan, setUserPlan] = useState('dreamer');
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  // Time Capsule
  const [showCapsuleForm, setShowCapsuleForm] = useState(false);
  const [capsuleDate, setCapsuleDate] = useState('');
  const [capsuleMsg, setCapsuleMsg] = useState('');
  const [capsuleLoading, setCapsuleLoading] = useState(false);

  const canDownload = DOWNLOAD_ALLOWED_PLANS.includes(userPlan.toLowerCase());

  useEffect(() => {
    if (authStatus === 'unauthenticated') router.replace('/login');
  }, [authStatus, router]);

  useEffect(() => {
    async function checkPlan() {
      try {
        const res = await fetch('/api/user/subscription');
        if (res.ok) {
          const data = await res.json();
          setUserPlan(data.plan || 'dreamer');
        }
      } catch (err) { console.error(err); }
    }
    if (authStatus === 'authenticated') checkPlan();
  }, [authStatus]);

  const fetchProject = useCallback(async () => {
    try {
      const res = await fetch(`/api/projects/${projectId}`);
      if (res.ok) {
        const data = await res.json();
        setProject(data?.project ?? null);
      }
    } catch (err) { console.error(err); }
    setLoading(false);
  }, [projectId]);

  useEffect(() => {
    if (authStatus === 'authenticated' && projectId) fetchProject();
  }, [authStatus, projectId, fetchProject]);

  const handleGenerate = async () => {
    setGenerating(true);
    setProgress(0);
    setProgressMessage('Starting generation...');
    setCurrentStep('analyze');
    abortControllerRef.current = new AbortController();

    try {
      const res = await fetch(`/api/projects/${projectId}/generate`, {
        method: 'POST',
        signal: abortControllerRef.current.signal,
      });

      if (!res.ok) throw new Error('Generation failed');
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
              if (data.status === 'completed' || data.status === 'error') {
                await fetchProject();
                setGenerating(false);
                return;
              }
            } catch { /* skip */ }
          }
        }
      }
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') {
        setProgressMessage('Generation cancelled');
      } else {
        console.error(err);
        setProgressMessage('An error occurred');
      }
    }

    setGenerating(false);
    await fetchProject();
  };

  const handleCancel = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
  };

  const handleWatchAll = () => {
    if (project?.videoUrl) {
      setModalVideoSrc(project.videoUrl);
      setShowVideoModal(true);
    }
  };

  const handleWatchScene = (index: number) => {
    setPlayingSceneIndex(index);
  };

  const getStepLabel = (step: string) => {
    switch (step) {
      case 'analyze': return 'Analyzing Chapter';
      case 'images': return 'Generating Images';
      case 'audio': return 'Creating Narration';
      case 'video': return 'Assembling Video';
      default: return 'Processing';
    }
  };

  const isReadyToGenerate = project?.status === 'draft' || project?.status === 'failed';
  const isCompleted = project?.status === 'completed';

  if (authStatus === 'loading' || authStatus === 'unauthenticated') {
    return <div className="flex items-center justify-center min-h-screen bg-[#0a0a0a]"><Loader2 className="w-8 h-8 animate-spin text-gold-400" /></div>;
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] relative overflow-hidden">
      <CloudBackground variant="dark" />
      <HummingbirdBackground variant="dark" />
      <div className="relative z-10">
        <Header />
        <main className="max-w-6xl mx-auto px-4 py-8">
          <Link href="/dashboard" className="inline-flex items-center gap-1 text-sm text-platinum-500 hover:text-gold-400 mb-6 transition-all">
            <ArrowLeft className="w-4 h-4" /> Back to Dashboard
          </Link>

          {loading ? (
            <div className="flex items-center justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-gold-400" /></div>
          ) : !project ? (
            <div className="bg-[#111111] border border-white/5 rounded-2xl p-12 text-center">
              <p className="text-platinum-500">Project not found</p>
            </div>
          ) : (
            <>
              {/* Title */}
              <div className="mb-8">
                <h1 className="text-3xl font-bold text-white">{project?.title ?? 'Untitled Project'}</h1>
                <p className="text-platinum-500 mt-1">
                  {project?.book?.title ?? ''} by {project?.book?.author ?? 'Unknown'} • {project?.chapterTitle ?? ''}
                </p>
              </div>

              {/* Time Capsule Lock Overlay */}
              {project?.isTimeCapsule && project?.revealDate && new Date(project.revealDate) > new Date() && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
                  <div className="bg-gradient-to-br from-purple-900/30 to-indigo-900/30 border border-purple-500/20 rounded-2xl p-8 text-center relative overflow-hidden">
                    <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGNpcmNsZSBjeD0iMjAiIGN5PSIyMCIgcj0iMSIgZmlsbD0icmdiYSgyNTUsMjU1LDI1NSwwLjAzKSIvPjwvc3ZnPg==')] opacity-50" />
                    <div className="relative z-10">
                      <div className="w-16 h-16 rounded-full bg-purple-500/20 flex items-center justify-center mx-auto mb-4">
                        <Lock className="w-8 h-8 text-purple-400" />
                      </div>
                      <h2 className="text-2xl font-serif text-white mb-2">🔮 Time Capsule Locked</h2>
                      <p className="text-platinum-400 mb-4">This project is sealed until the reveal date</p>
                      <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-purple-500/10 border border-purple-500/20">
                        <Clock className="w-4 h-4 text-purple-400" />
                        <span className="text-purple-300 font-medium">
                          Opens {new Date(project.revealDate).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                        </span>
                      </div>
                      {project.capsuleMessage && (
                        <p className="mt-4 text-sm text-platinum-500 italic max-w-md mx-auto">&ldquo;{project.capsuleMessage}&rdquo;</p>
                      )}
                      <button onClick={async () => {
                        setCapsuleLoading(true);
                        try {
                          await fetch(`/api/projects/${projectId}/time-capsule`, { method: 'DELETE' });
                          setProject(p => p ? { ...p, isTimeCapsule: false, revealDate: null, capsuleMessage: null } : p);
                        } catch (e) { console.error(e); }
                        setCapsuleLoading(false);
                      }} disabled={capsuleLoading} className="mt-4 text-xs text-platinum-600 hover:text-platinum-400 underline transition-colors">
                        {capsuleLoading ? 'Removing...' : 'Remove time capsule lock'}
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Time Capsule Revealed! */}
              {project?.isTimeCapsule && project?.revealDate && new Date(project.revealDate) <= new Date() && (
                <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="mb-6">
                  <div className="bg-gradient-to-r from-gold-400/10 to-purple-500/10 border border-gold-400/20 rounded-xl p-4 flex items-center gap-3">
                    <Gift className="w-6 h-6 text-gold-400" />
                    <div>
                      <span className="text-gold-400 font-semibold">Time Capsule Unlocked! 🎉</span>
                      {project.capsuleMessage && <p className="text-sm text-platinum-400 mt-0.5">{project.capsuleMessage}</p>}
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Time Capsule Button (only for completed projects without capsule) */}
              {project?.videoUrl && !project?.isTimeCapsule && (
                <div className="mb-6">
                  {!showCapsuleForm ? (
                    <button onClick={() => setShowCapsuleForm(true)}
                      className="flex items-center gap-2 px-4 py-2 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400 hover:bg-purple-500/20 transition-all text-sm">
                      <Clock className="w-4 h-4" /> Set as Time Capsule
                    </button>
                  ) : (
                    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}
                      className="bg-[#111111] border border-purple-500/20 rounded-xl p-5">
                      <h3 className="text-lg font-semibold text-white mb-3 flex items-center gap-2">
                        <Clock className="w-5 h-5 text-purple-400" /> Create Time Capsule
                      </h3>
                      <p className="text-sm text-platinum-500 mb-4">Lock this video project until a future date. Perfect for birthdays, anniversaries, or surprise reveals!</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                        <div>
                          <label className="block text-xs text-platinum-400 mb-1">Reveal Date *</label>
                          <input type="date" value={capsuleDate} onChange={e => setCapsuleDate(e.target.value)}
                            min={new Date(Date.now() + 86400000).toISOString().split('T')[0]}
                            className="w-full bg-black/50 border border-white/20 rounded-lg px-4 py-2.5 text-white focus:border-purple-400 focus:outline-none" />
                        </div>
                        <div>
                          <label className="block text-xs text-platinum-400 mb-1">Personal Message (optional)</label>
                          <input type="text" value={capsuleMsg} onChange={e => setCapsuleMsg(e.target.value)} placeholder="A surprise for you..."
                            className="w-full bg-black/50 border border-white/20 rounded-lg px-4 py-2.5 text-white placeholder-platinum-600 focus:border-purple-400 focus:outline-none" />
                        </div>
                      </div>
                      <div className="flex gap-3">
                        <button onClick={async () => {
                          if (!capsuleDate) return;
                          setCapsuleLoading(true);
                          try {
                            const res = await fetch(`/api/projects/${projectId}/time-capsule`, {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ revealDate: capsuleDate, capsuleMessage: capsuleMsg }),
                            });
                            if (res.ok) {
                              const data = await res.json();
                              setProject(p => p ? { ...p, isTimeCapsule: true, revealDate: data.revealDate, capsuleMessage: capsuleMsg || null } : p);
                              setShowCapsuleForm(false);
                            }
                          } catch (e) { console.error(e); }
                          setCapsuleLoading(false);
                        }} disabled={capsuleLoading || !capsuleDate}
                          className="px-5 py-2 rounded-lg bg-purple-500/20 text-purple-400 hover:bg-purple-500/30 border border-purple-500/30 text-sm font-medium transition-all disabled:opacity-50">
                          {capsuleLoading ? 'Locking...' : '🔒 Lock Time Capsule'}
                        </button>
                        <button onClick={() => setShowCapsuleForm(false)} className="px-5 py-2 rounded-lg bg-white/5 text-platinum-400 hover:bg-white/10 text-sm transition-all">
                          Cancel
                        </button>
                      </div>
                    </motion.div>
                  )}
                </div>
              )}

              {/* Error State */}
              {project?.status === 'failed' && !generating && (
                <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 mb-6 flex items-start gap-3">
                  <XCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-red-400">Generation Failed</p>
                    <p className="text-sm text-platinum-500">{project?.errorMessage ?? 'An error occurred during processing.'}</p>
                  </div>
                </div>
              )}

              {/* Main Action Card */}
              <div className="bg-[#111111] border border-white/5 rounded-2xl p-8 mb-8">
                {generating ? (
                  // Progress View
                  <div className="space-y-6">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-xl bg-gold-500/20 flex items-center justify-center">
                          <Loader2 className="w-6 h-6 text-gold-400 animate-spin" />
                        </div>
                        <div>
                          <h2 className="text-xl font-semibold text-white">{getStepLabel(currentStep)}</h2>
                          <p className="text-sm text-platinum-500">{progressMessage}</p>
                        </div>
                      </div>
                      <button
                        onClick={handleCancel}
                        className="flex items-center gap-2 px-4 py-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 transition-all"
                      >
                        <X className="w-4 h-4" /> Cancel
                      </button>
                    </div>

                    {/* Progress Bar */}
                    <div>
                      <div className="flex justify-between text-sm text-platinum-500 mb-2">
                        <span>Overall Progress</span>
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

                    {/* Step Indicators */}
                    <div className="grid grid-cols-4 gap-3">
                      {['analyze', 'images', 'audio', 'video'].map((step, i) => {
                        const stepProgress = ['analyze', 'images', 'audio', 'video'];
                        const currentIdx = stepProgress.indexOf(currentStep);
                        const isActive = currentStep === step;
                        const isComplete = currentIdx > i || (currentStep === 'complete');
                        return (
                          <div
                            key={step}
                            className={`p-3 rounded-xl border transition-all ${
                              isActive ? 'border-gold-400/50 bg-gold-400/10' :
                              isComplete ? 'border-green-500/30 bg-green-500/5' :
                              'border-white/5 bg-white/[0.02] opacity-50'
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              {isComplete ? (
                                <CheckCircle className="w-4 h-4 text-green-400" />
                              ) : isActive ? (
                                <Loader2 className="w-4 h-4 text-gold-400 animate-spin" />
                              ) : (
                                <div className="w-4 h-4 rounded-full border border-platinum-700" />
                              )}
                              <span className="text-xs font-medium text-platinum-400 capitalize">{step === 'images' ? 'Images' : step === 'audio' ? 'Audio' : step === 'video' ? 'Video' : 'Analyze'}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : isCompleted && project?.videoUrl ? (
                  // Completed View
                  <div className="space-y-6">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-green-500/20 flex items-center justify-center">
                        <CheckCircle className="w-6 h-6 text-green-400" />
                      </div>
                      <div>
                        <h2 className="text-xl font-semibold text-white">Video Ready!</h2>
                        <p className="text-sm text-platinum-500">Your book-to-movie video has been generated</p>
                      </div>
                    </div>

                    {/* Video Preview */}
                    <div className="aspect-video rounded-xl overflow-hidden bg-black relative group cursor-pointer" onClick={handleWatchAll}>
                      <video
                        className="w-full h-full object-cover"
                        src={project.videoUrl}
                        poster={project.thumbnailUrl || project.scenes?.[0]?.imageUrl}
                        muted
                      />
                      <div className="absolute inset-0 bg-black/40 flex items-center justify-center group-hover:bg-black/50 transition-all">
                        <div className="w-20 h-20 rounded-full bg-white/90 flex items-center justify-center group-hover:scale-110 transition-transform">
                          <Play className="w-8 h-8 text-black ml-1" />
                        </div>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex flex-wrap gap-3">
                      <button
                        onClick={handleWatchAll}
                        className="flex items-center gap-2 px-6 py-3 rounded-xl bg-white text-black font-medium hover:bg-platinum-100 transition-all"
                      >
                        <Play className="w-5 h-5" /> Watch Full Video
                      </button>
                      {canDownload ? (
                        <a
                          href={project.videoUrl}
                          download
                          className="flex items-center gap-2 px-6 py-3 rounded-xl bg-gold-500 text-black font-medium hover:bg-gold-400 transition-all"
                        >
                          <Download className="w-5 h-5" /> Download
                        </a>
                      ) : (
                        <button
                          onClick={() => setShowUpgradeModal(true)}
                          className="flex items-center gap-2 px-6 py-3 rounded-xl bg-gold-500/20 text-gold-400 font-medium hover:bg-gold-500/30 transition-all border border-gold-500/30"
                        >
                          <Lock className="w-5 h-5" /> Download
                          <span className="text-xs bg-gold-500 text-black px-2 py-0.5 rounded-full ml-1">PRO</span>
                        </button>
                      )}
                      <button
                        onClick={() => { setProject(p => p ? { ...p, status: 'draft' } : p); }}
                        className="flex items-center gap-2 px-6 py-3 rounded-xl bg-white/5 text-platinum-400 hover:bg-white/10 transition-all"
                      >
                        <RefreshCw className="w-5 h-5" /> Regenerate
                      </button>
                    </div>
                  </div>
                ) : (
                  // Ready to Generate View
                  <div className="text-center py-8">
                    <div className="w-20 h-20 rounded-2xl bg-gold-500/20 flex items-center justify-center mx-auto mb-6">
                      <Film className="w-10 h-10 text-gold-400" />
                    </div>
                    <h2 className="text-2xl font-bold text-white mb-2">Ready to Create Your Video</h2>
                    <p className="text-platinum-500 mb-8 max-w-md mx-auto">
                      AI will analyze the chapter, generate cinematic images, create narration, and assemble everything into a video.
                    </p>
                    <button
                      onClick={handleGenerate}
                      className="inline-flex items-center gap-3 px-8 py-4 rounded-xl bg-white text-black font-semibold text-lg hover:bg-platinum-100 transition-all shadow-lg shadow-white/10"
                    >
                      <Sparkles className="w-6 h-6" /> Generate Video
                    </button>
                    <p className="text-xs text-platinum-600 mt-4">This may take 2-5 minutes</p>
                  </div>
                )}
              </div>

              {/* Scenes Grid */}
              {(project?.scenes?.length ?? 0) > 0 && (
                <div className="bg-[#111111] border border-white/5 rounded-2xl p-6">
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-lg font-semibold text-white">Scenes ({project?.scenes?.length ?? 0})</h2>
                    {isCompleted && project?.videoUrl && (
                      <button
                        onClick={handleWatchAll}
                        className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gold-500 text-black text-sm font-medium hover:bg-gold-400 transition-all"
                      >
                        <Eye className="w-4 h-4" /> Watch All
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {project?.scenes?.map?.((scene, i) => (
                      <motion.div
                        key={scene?.id ?? i}
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: i * 0.05 }}
                        className="rounded-xl overflow-hidden bg-[#0a0a0a] border border-white/5 group"
                      >
                        <div className="aspect-video bg-[#0a0a0a] relative">
                          {scene?.imageUrl ? (
                            <>
                              <img
                                src={scene.imageUrl}
                                alt={scene?.title ?? `Scene ${i + 1}`}
                                className="w-full h-full object-cover"
                              />
                              {/* Play overlay for scene */}
                              {scene?.audioUrl && (
                                <button
                                  onClick={() => handleWatchScene(i)}
                                  className="absolute inset-0 bg-black/0 hover:bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all"
                                >
                                  <div className="w-12 h-12 rounded-full bg-white/90 flex items-center justify-center">
                                    <Play className="w-5 h-5 text-black ml-0.5" />
                                  </div>
                                </button>
                              )}
                            </>
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <Loader2 className="w-6 h-6 text-platinum-700 animate-spin" />
                            </div>
                          )}
                          <div className="absolute top-2 left-2 bg-black/60 text-white text-xs px-2 py-1 rounded-lg font-medium">
                            {i + 1}/{project?.scenes?.length ?? 0}
                          </div>
                        </div>
                        <div className="p-4">
                          <h4 className="font-medium text-sm text-white truncate">{scene?.title ?? `Scene ${i + 1}`}</h4>
                          <p className="text-xs text-platinum-600 mt-1 line-clamp-2">{scene?.narrationText ?? scene?.description ?? ''}</p>
                          
                          {/* Scene Player */}
                          <AnimatePresence>
                            {playingSceneIndex === i && scene?.audioUrl && (
                              <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={{ opacity: 0, height: 0 }}
                                className="mt-3"
                              >
                                <audio
                                  controls
                                  autoPlay
                                  className="w-full h-10"
                                  src={scene.audioUrl}
                                  onEnded={() => setPlayingSceneIndex(null)}
                                />
                              </motion.div>
                            )}
                          </AnimatePresence>

                          {scene?.audioUrl && playingSceneIndex !== i && (
                            <button
                              onClick={() => handleWatchScene(i)}
                              className="mt-3 w-full flex items-center justify-center gap-2 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-sm text-platinum-400 transition-all"
                            >
                              <Play className="w-4 h-4" /> Play Scene
                            </button>
                          )}
                        </div>
                      </motion.div>
                    )) ?? []}
                  </div>
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {/* Video Modal */}
      <AnimatePresence>
        {showVideoModal && modalVideoSrc && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4"
            onClick={() => setShowVideoModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative w-full max-w-5xl"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={() => setShowVideoModal(false)}
                className="absolute -top-12 right-0 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-all"
              >
                <X className="w-6 h-6" />
              </button>
              <div className="aspect-video rounded-2xl overflow-hidden bg-black">
                <video
                  controls
                  autoPlay
                  className="w-full h-full"
                  src={modalVideoSrc}
                >
                  Your browser does not support video playback.
                </video>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Upgrade Modal */}
      <AnimatePresence>
        {showUpgradeModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setShowUpgradeModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-[#111111] border border-white/10 rounded-2xl p-8 max-w-md w-full text-center"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-16 h-16 rounded-2xl bg-gold-500/20 flex items-center justify-center mx-auto mb-6">
                <Crown className="w-8 h-8 text-gold-400" />
              </div>
              <h3 className="text-2xl font-bold text-white mb-3">Upgrade to Download</h3>
              <p className="text-platinum-400 mb-6">
                Downloading videos is available for <span className="text-gold-400 font-semibold">Visionary</span> and <span className="text-gold-400 font-semibold">Studio</span> subscribers.
              </p>
              <p className="text-sm text-platinum-500 mb-6">
                Your current plan: <span className="text-white font-medium capitalize">{userPlan}</span>
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Link
                  href="/pricing"
                  className="px-6 py-3 rounded-xl bg-gold-500 text-black font-semibold hover:bg-gold-400 transition-all"
                  onClick={() => setShowUpgradeModal(false)}
                >
                  View Plans
                </Link>
                <button
                  onClick={() => setShowUpgradeModal(false)}
                  className="px-6 py-3 rounded-xl bg-white/5 text-platinum-300 hover:bg-white/10 transition-all"
                >
                  Maybe Later
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
