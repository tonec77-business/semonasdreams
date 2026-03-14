"use client";
import { useSession } from 'next-auth/react';
import { useRouter, useParams } from 'next/navigation';
import { useEffect, useState, useCallback } from 'react';
import { Header } from '../../components/header';
import { Loader2, Sparkles, Image as ImageIcon, Mic, Film, Download, ArrowLeft, CheckCircle, XCircle, Play, RefreshCw } from 'lucide-react';
import { motion } from 'framer-motion';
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
  errorMessage?: string;
  book?: { title: string; author: string };
  scenes: SceneItem[];
}

export function ProjectContent() {
  const { data: session, status: authStatus } = useSession() || {};
  const router = useRouter();
  const params = useParams();
  const projectId = params?.id as string;
  const [project, setProject] = useState<ProjectData | null>(null);
  const [loading, setLoading] = useState(true);
  const [stepMessage, setStepMessage] = useState('');
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    if (authStatus === 'unauthenticated') router.replace('/login');
  }, [authStatus, router]);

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

  const handleStreamStep = async (endpoint: string) => {
    setProcessing(true);
    setStepMessage('Starting...');
    setProgress({ current: 0, total: 0 });
    try {
      const res = await fetch(`/api/projects/${projectId}/${endpoint}`, { method: 'POST' });
      if (!res.ok) throw new Error('Request failed');
      const reader = res?.body?.getReader();
      if (!reader) throw new Error('No reader');
      const decoder = new TextDecoder();
      let partialRead = '';
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        partialRead += decoder.decode(value, { stream: true });
        const lines = partialRead.split('\n');
        partialRead = lines.pop() ?? '';
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const parsed = JSON.parse(line.slice(6));
              if (parsed?.message) setStepMessage(parsed.message);
              if (parsed?.current) setProgress({ current: parsed.current, total: parsed.total ?? 0 });
              if (parsed?.status === 'completed' || parsed?.status === 'error') {
                await fetchProject();
                setProcessing(false);
                setStepMessage(parsed.message ?? '');
                return;
              }
            } catch { /* skip */ }
          }
        }
      }
    } catch (err) {
      console.error(err);
      setStepMessage('An error occurred. Please try again.');
    }
    setProcessing(false);
    await fetchProject();
  };

  const currentStep = (() => {
    const s = project?.status ?? 'draft';
    if (s === 'draft') return 0;
    if (s === 'analyzing') return 1;
    if (s === 'analyzed' || s === 'generating_images') return 2;
    if (s === 'images_ready' || s === 'generating_audio') return 3;
    if (s === 'audio_ready' || s === 'assembling') return 4;
    if (s === 'completed') return 5;
    return -1;
  })();

  const steps = [
    { label: 'Analyze Scenes', icon: Sparkles, action: () => handleStreamStep('analyze'), enabled: currentStep === 0 },
    { label: 'Generate Images', icon: ImageIcon, action: () => handleStreamStep('generate-images'), enabled: currentStep === 2 },
    { label: 'Generate Narration', icon: Mic, action: () => handleStreamStep('generate-audio'), enabled: currentStep === 3 },
    { label: 'Assemble Video', icon: Film, action: () => handleStreamStep('assemble-video'), enabled: currentStep === 4 },
  ];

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
              <p className="text-platinum-500 mt-1">{project?.book?.title ?? ''} by {project?.book?.author ?? 'Unknown'} • {project?.chapterTitle ?? ''}</p>
            </div>

            {/* Status & Error */}
            {project?.status === 'failed' && (
              <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 mb-6 flex items-start gap-3">
                <XCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-red-400">Generation Failed</p>
                  <p className="text-sm text-platinum-500">{project?.errorMessage ?? 'An error occurred during processing.'}</p>
                </div>
              </div>
            )}

            {project?.status === 'completed' && project?.videoUrl && (
              <div className="bg-[#111111] border border-white/5 rounded-2xl p-6 mb-8">
                <div className="flex items-center gap-3 mb-4">
                  <CheckCircle className="w-6 h-6 text-green-400" />
                  <h2 className="text-xl font-semibold text-white">Video Ready!</h2>
                </div>
                <div className="aspect-video rounded-xl overflow-hidden bg-black mb-4">
                  <video controls className="w-full h-full" src={project.videoUrl} poster={project?.scenes?.[0]?.imageUrl ?? undefined}>
                    Your browser does not support video playback.
                  </video>
                </div>
                <a href={project.videoUrl} target="_blank" rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white text-black font-medium hover:bg-platinum-100 transition-all">
                  <Download className="w-4 h-4" /> Download Video
                </a>
              </div>
            )}

            {/* Workflow Steps */}
            <div className="bg-[#111111] border border-white/5 rounded-2xl p-6 mb-8">
              <h2 className="text-lg font-semibold mb-6 text-white">Generation Workflow</h2>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                {steps.map((step, i) => {
                  const isComplete = currentStep > i + 1 || (currentStep === 5 && i <= 3);
                  const isCurrent = step.enabled;
                  const isActive = processing && isCurrent;
                  return (
                    <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}
                      className={`relative p-5 rounded-xl border-2 transition-all ${
                        isComplete ? 'border-green-500/30 bg-green-500/5' :
                        isCurrent ? 'border-gold-400/50 bg-gold-400/5' :
                        'border-white/5 bg-white/[0.02] opacity-50'
                      }`}>
                      <div className="flex items-center gap-3 mb-3">
                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                          isComplete ? 'bg-green-600' : isCurrent ? 'bg-gold-500' : 'bg-white/10'
                        }`}>
                          {isComplete ? <CheckCircle className="w-5 h-5 text-white" /> :
                           isActive ? <Loader2 className="w-5 h-5 text-black animate-spin" /> :
                           <step.icon className={`w-5 h-5 ${isCurrent ? 'text-black' : 'text-platinum-500'}`} />}
                        </div>
                        <span className="font-medium text-sm text-white">{step.label}</span>
                      </div>
                      {isCurrent && !processing && (
                        <button onClick={step.action}
                          className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg bg-white text-black text-sm font-medium hover:bg-platinum-100 transition-all">
                          <Play className="w-4 h-4" /> Start
                        </button>
                      )}
                      {isActive && (
                        <div className="text-xs text-gold-300 mt-1">{stepMessage}</div>
                      )}
                    </motion.div>
                  );
                })}
              </div>
              {processing && progress.total > 0 && (
                <div className="mt-4">
                  <div className="flex justify-between text-sm text-platinum-500 mb-1">
                    <span>{stepMessage}</span>
                    <span>{progress.current}/{progress.total}</span>
                  </div>
                  <div className="w-full bg-white/5 rounded-full h-2">
                    <div className="bg-gold-400 h-2 rounded-full transition-all" style={{ width: `${(progress.current / Math.max(progress.total, 1)) * 100}%` }} />
                  </div>
                </div>
              )}
              {project?.status === 'failed' && (
                <button onClick={() => { setProject(p => p ? { ...p, status: 'draft' } : p); }}
                  className="mt-4 flex items-center gap-2 px-4 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-sm text-platinum-400 transition-all">
                  <RefreshCw className="w-4 h-4" /> Retry from Start
                </button>
              )}
            </div>

            {/* Scenes Preview */}
            {(project?.scenes?.length ?? 0) > 0 && (
              <div className="bg-[#111111] border border-white/5 rounded-2xl p-6">
                <h2 className="text-lg font-semibold mb-4 text-white">Scenes ({project?.scenes?.length ?? 0})</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {project?.scenes?.map?.((scene, i) => (
                    <motion.div key={scene?.id ?? i} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.05 }}
                      className="rounded-xl overflow-hidden bg-[#0a0a0a] border border-white/5">
                      <div className="aspect-video bg-[#0a0a0a] relative flex items-center justify-center">
                        {scene?.imageUrl ? (
                          <img src={scene.imageUrl} alt={scene?.title ?? `Scene ${i + 1}`} className="w-full h-full object-cover" />
                        ) : (
                          <ImageIcon className="w-8 h-8 text-platinum-800" />
                        )}
                        <div className="absolute top-2 left-2 bg-black/60 text-white text-xs px-2 py-1 rounded-lg font-medium">
                          {i + 1}/{project?.scenes?.length ?? 0}
                        </div>
                      </div>
                      <div className="p-3">
                        <h4 className="font-medium text-sm truncate text-white">{scene?.title ?? `Scene ${i + 1}`}</h4>
                        <p className="text-xs text-platinum-600 mt-1 line-clamp-2">{scene?.narrationText ?? scene?.description ?? ''}</p>
                        {scene?.audioUrl && (
                          <div className="mt-2">
                            <audio controls className="w-full h-8" src={scene.audioUrl}>
                              Audio not supported
                            </audio>
                          </div>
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
    </div>
  );
}
