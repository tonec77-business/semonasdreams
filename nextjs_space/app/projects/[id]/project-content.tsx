"use client";
import { useSession } from 'next-auth/react';
import { useRouter, useParams, useSearchParams } from 'next/navigation';
import { useEffect, useState, useCallback, useRef } from 'react';
import { Header } from '../../components/header';
import { Loader2, Sparkles, Play, X, Download, ArrowLeft, CheckCircle, XCircle, RefreshCw, Film, Eye, Lock, Crown, Clock, Gift, Mic, Palette, Gauge, Layers, ChevronDown, ChevronUp, Settings2, Pencil, RotateCcw, ImageIcon, Shuffle, Trash2, Check, ArrowRightLeft, Maximize2, Users } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import { CloudBackground } from '../../components/cloud-background';
import { HummingbirdBackground } from '../../components/hummingbird-bg';
import { AESTHETIC_ENGINES } from '@/lib/aesthetic-engines';
import { VIDEO_QUALITY_TIERS } from '@/lib/video-transitions';
import { VOICE_LIBRARY, getAvailableLanguages, getVoicesForLanguage } from '@/lib/voices';
import ProjectAddOns from './project-addons';
import { VideoCelebration } from '../../components/video-celebration';
import { useVideoNotification } from '@/hooks/use-video-notification';

interface SceneItem {
  id: string;
  orderIndex: number;
  title: string;
  description: string;
  narrationText: string;
  imageUrl?: string;
  audioUrl?: string;
  duration?: number | null;
  effect?: string | null;
}

const SCENE_EFFECTS = [
  { value: 'fade', label: 'Fade', icon: '🌅', desc: 'Smooth fade transition' },
  { value: 'dissolve', label: 'Dissolve', icon: '✨', desc: 'Cross-dissolve blend' },
  { value: 'zoom-in', label: 'Zoom In', icon: '🔍', desc: 'Dramatic zoom into scene' },
  { value: 'zoom-out', label: 'Zoom Out', icon: '🔭', desc: 'Pull back reveal' },
  { value: 'slide-left', label: 'Slide Left', icon: '◀️', desc: 'Slide from right' },
  { value: 'slide-right', label: 'Slide Right', icon: '▶️', desc: 'Slide from left' },
  { value: 'ken-burns', label: 'Ken Burns', icon: '🎥', desc: 'Slow pan & zoom' },
  { value: 'none', label: 'None', icon: '⬜', desc: 'Hard cut' },
];

interface ProjectData {
  id: string;
  title: string;
  status: string;
  chapterTitle: string;
  voiceStyle: string;
  voiceMode?: string;
  sceneCount: number;
  pacing: string;
  aestheticEngine?: string | null;
  videoQuality?: string;
  videoUrl?: string;
  thumbnailUrl?: string;
  previousVideoUrls?: string | null;
  errorMessage?: string;
  retryCount?: number;
  isTimeCapsule?: boolean;
  revealDate?: string | null;
  capsuleMessage?: string | null;
  bookId?: string;
  book?: { title: string; author: string; aestheticEngine?: string | null };
  scenes: SceneItem[];
  voiceConfig?: { voiceName: string; language: string } | null;
}

const DOWNLOAD_ALLOWED_PLANS = ['visionary', 'studio'];

const VOICE_OPTIONS = [
  { value: 'dramatic', label: 'Dramatic', icon: '🎭', desc: 'Cinematic depth & emotion' },
  { value: 'neutral', label: 'Neutral', icon: '📖', desc: 'Clear & balanced delivery' },
  { value: 'warm', label: 'Warm', icon: '☀️', desc: 'Friendly & inviting tone' },
];

const PACING_OPTIONS = [
  { value: 'slow', label: 'Cinematic Slow', icon: '🎬', desc: '12s per scene · Rich detail', duration: '~2 min' },
  { value: 'balanced', label: 'Balanced', icon: '⚖️', desc: '8s per scene · Natural flow', duration: '~1 min' },
  { value: 'fast', label: 'Quick Cut', icon: '⚡', desc: '5s per scene · High energy', duration: '~30s' },
];

const SCENE_COUNT_OPTIONS = [
  { value: 3, label: '3 Scenes', desc: 'Brief highlight reel', tier: 'all' },
  { value: 4, label: '4 Scenes', desc: 'Compact story', tier: 'all' },
  { value: 6, label: '6 Scenes', desc: 'Recommended', tier: 'all' },
  { value: 8, label: '8 Scenes', desc: 'Detailed adaptation', tier: 'all' },
  { value: 10, label: '10 Scenes', desc: 'Full cinematic', tier: 'all' },
  { value: 12, label: '12 Scenes', desc: 'Extended film', tier: 'paid' },
  { value: 15, label: '15 Scenes', desc: 'Feature-length feel', tier: 'paid' },
  { value: 20, label: '20 Scenes', desc: 'Full movie experience', tier: 'studio' },
];

export function ProjectContent() {
  const { data: session, status: authStatus } = useSession() || {};
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const projectId = params?.id as string;
  const autoGenerate = searchParams?.get('auto') === 'true';
  const autoGenerateTriggered = useRef(false);
  const resumeTriggered = useRef(false);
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
  const [hasFullAccess, setHasFullAccess] = useState(false);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [upgradeReason, setUpgradeReason] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  // Time Capsule
  const [showCapsuleForm, setShowCapsuleForm] = useState(false);
  const [capsuleDate, setCapsuleDate] = useState('');
  const [capsuleMsg, setCapsuleMsg] = useState('');
  const [capsuleLoading, setCapsuleLoading] = useState(false);
  // Customization
  const [showCustomize, setShowCustomize] = useState(true);
  const [customVoice, setCustomVoice] = useState('dramatic');
  const [customVoiceMode, setCustomVoiceMode] = useState('narration');
  const [customPacing, setCustomPacing] = useState('balanced');
  const [customSceneCount, setCustomSceneCount] = useState(6);
  const [customAesthetic, setCustomAesthetic] = useState<string | null>(null);
  const [customQuality, setCustomQuality] = useState('cinematic');
  // Language + specific voice (null = use default for voiceStyle)
  const [customLanguage, setCustomLanguage] = useState<string>('en-US');
  const [customVoiceName, setCustomVoiceName] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  // Scene editing
  const [editingSceneId, setEditingSceneId] = useState<string | null>(null);
  const [editNarration, setEditNarration] = useState('');
  const [editDuration, setEditDuration] = useState<number>(8);
  const [editEffect, setEditEffect] = useState<string>('fade');
  const [savingScene, setSavingScene] = useState(false);
  const [regeneratingImage, setRegeneratingImage] = useState<string | null>(null);
  // Scene Remix
  const [remixSceneId, setRemixSceneId] = useState<string | null>(null);
  const [remixPrompt, setRemixPrompt] = useState('');
  const [remixing, setRemixing] = useState(false);
  const [remixResults, setRemixResults] = useState<Record<string, { id: string; imageUrl: string; remixPrompt: string }[]>>({});
  const [showRemixGallery, setShowRemixGallery] = useState<string | null>(null);
  const [applyingRemix, setApplyingRemix] = useState<string | null>(null);
  const [deletingRemix, setDeletingRemix] = useState<string | null>(null);
  const [compareRemix, setCompareRemix] = useState<{ sceneId: string; remixId: string; remixUrl: string; remixPrompt: string; originalUrl: string; sceneTitle: string } | null>(null);
  // Celebration
  const [showCelebration, setShowCelebration] = useState(false);
  const celebrationShownRef = useRef(false);
  const { requestPermission, notifyVideoComplete } = useVideoNotification();

  const canDownload = hasFullAccess || DOWNLOAD_ALLOWED_PLANS.includes(userPlan.toLowerCase());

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
          if (data.hasFullAccess) setHasFullAccess(true);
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
        const p = data?.project ?? null;
        setProject(p);
        if (p) {
          setCustomVoice(p.voiceStyle || 'dramatic');
          setCustomVoiceMode(p.voiceMode || 'narration');
          setCustomPacing(p.pacing || 'balanced');
          setCustomSceneCount(p.sceneCount || 6);
          setCustomAesthetic(p.aestheticEngine || p.book?.aestheticEngine || null);
          setCustomQuality(p.videoQuality || 'auto');
          // Voice config (language + specific voice)
          setCustomLanguage(p.voiceConfig?.language || 'en-US');
          setCustomVoiceName(p.voiceConfig?.voiceName || null);
          setHasChanges(false);
          setSaveError(null);
        }
      }
    } catch (err) { console.error(err); }
    setLoading(false);
  }, [projectId]);

  useEffect(() => {
    if (authStatus === 'authenticated' && projectId) fetchProject();
  }, [authStatus, projectId, fetchProject]);

  // When arriving from "Create My Version", auto-start video generation immediately
  useEffect(() => {
    if (
      autoGenerate &&
      !autoGenerateTriggered.current &&
      project &&
      !loading &&
      !generating &&
      (project.status === 'draft' || project.status === 'failed')
    ) {
      autoGenerateTriggered.current = true;
      // Remove ?auto=true from URL without reload
      window.history.replaceState({}, '', `/projects/${projectId}`);
      // Auto-start the full generation pipeline
      handleGenerate();
    }
  }, [autoGenerate, project, loading, generating, projectId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Auto-resume: if project is in 'generating' status (e.g. page was closed mid-generation),
  // poll for completion instead of restarting the entire pipeline
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (
      !resumeTriggered.current &&
      !autoGenerate &&
      project &&
      !loading &&
      !generating &&
      project.status === 'generating'
    ) {
      resumeTriggered.current = true;
      // Show generating UI while we poll for the background process to finish
      setGenerating(true);
      setProgressMessage('Your video is still being generated in the background...');
      setCurrentStep('polling');
      setProgress(50); // Show midway progress since we don't know exact state

      // Poll the project status every 5 seconds
      pollingRef.current = setInterval(async () => {
        try {
          const res = await fetch(`/api/projects/${projectId}`);
          if (res.ok) {
            const data = await res.json();
            const p = data?.project;
            if (p) {
              if (p.status === 'completed') {
                // Generation finished in background!
                if (pollingRef.current) clearInterval(pollingRef.current);
                pollingRef.current = null;
                setProject(p);
                setGenerating(false);
                setProgress(100);
                setProgressMessage('Video generated successfully!');
                setCurrentStep('complete');
                // Trigger celebration & browser notification
                if (!celebrationShownRef.current) {
                  celebrationShownRef.current = true;
                  setShowCelebration(true);
                  notifyVideoComplete(p.title, p.book?.title || 'Your Book');
                }
              } else if (p.status === 'failed') {
                // Generation failed in background
                if (pollingRef.current) clearInterval(pollingRef.current);
                pollingRef.current = null;
                setProject(p);
                setGenerating(false);
                setProgressMessage(p.errorMessage || 'Generation failed');
                setCurrentStep('error');
              } else if (p.status === 'generating') {
                // Still running — update scene progress based on what's been generated
                const scenesWithImages = p.scenes?.filter((s: SceneItem) => s.imageUrl)?.length || 0;
                const scenesWithAudio = p.scenes?.filter((s: SceneItem) => s.audioUrl)?.length || 0;
                const totalScenes = p.scenes?.length || 1;
                
                if (p.videoUrl) {
                  setProgress(95);
                  setProgressMessage('Finalizing video...');
                } else if (scenesWithAudio > 0) {
                  const pct = 50 + Math.round((scenesWithAudio / totalScenes) * 25);
                  setProgress(pct);
                  setProgressMessage(`Generating narration ${scenesWithAudio}/${totalScenes}...`);
                  setCurrentStep('audio');
                } else if (scenesWithImages > 0) {
                  const pct = 15 + Math.round((scenesWithImages / totalScenes) * 35);
                  setProgress(pct);
                  setProgressMessage(`Generating images ${scenesWithImages}/${totalScenes}...`);
                  setCurrentStep('images');
                } else {
                  setProgressMessage('Generation in progress...');
                }
              } else {
                // Status changed to something else (draft = retry scenario)
                if (pollingRef.current) clearInterval(pollingRef.current);
                pollingRef.current = null;
                setProject(p);
                setGenerating(false);
              }
            }
          }
        } catch { /* network error, keep polling */ }
      }, 5000);
    }

    return () => {
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
        pollingRef.current = null;
      }
    };
  }, [project, loading, generating, autoGenerate, projectId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Safety-net polling: while generating is true, poll every 6s to catch completion
  // AND update intermediate progress even if the SSE stream disconnects
  useEffect(() => {
    if (!generating || !projectId) return;

    const safetyPollId = setInterval(async () => {
      try {
        const res = await fetch(`/api/projects/${projectId}`);
        if (!res.ok) return;
        const data = await res.json();
        const p = data?.project;
        if (!p) return;

        if (p.status === 'completed') {
          clearInterval(safetyPollId);
          setProject(p);
          setGenerating(false);
          setProgress(100);
          setProgressMessage('Video generated successfully!');
          setCurrentStep('complete');
          if (!celebrationShownRef.current) {
            celebrationShownRef.current = true;
            setShowCelebration(true);
            notifyVideoComplete(p.title, p.book?.title || 'Your Book');
          }
        } else if (p.status === 'failed') {
          clearInterval(safetyPollId);
          setProject(p);
          setGenerating(false);
          setProgressMessage(p.errorMessage || 'Generation failed');
          setCurrentStep('error');
        } else if (p.status === 'generating') {
          // Update intermediate progress from DB state so UI stays live
          const scenesWithImages = p.scenes?.filter((s: SceneItem) => s.imageUrl)?.length || 0;
          const scenesWithAudio = p.scenes?.filter((s: SceneItem) => s.audioUrl)?.length || 0;
          const totalScenes = p.scenes?.length || 1;

          if (p.videoUrl) {
            setProgress(prev => Math.max(prev, 95));
            setProgressMessage('Finalizing video...');
            setCurrentStep('video');
          } else if (scenesWithAudio > 0 || scenesWithImages > 0) {
            // Show whichever is further along
            const imgPct = 15 + Math.round((scenesWithImages / totalScenes) * 35);
            const audPct = 50 + Math.round((scenesWithAudio / totalScenes) * 25);
            const pct = Math.max(imgPct, audPct);
            setProgress(prev => Math.max(prev, pct));
            if (scenesWithAudio > 0) {
              setProgressMessage(`Images ${scenesWithImages}/${totalScenes}, Audio ${scenesWithAudio}/${totalScenes}...`);
              setCurrentStep('audio');
            } else {
              setProgressMessage(`Generating images ${scenesWithImages}/${totalScenes}...`);
              setCurrentStep('images');
            }
          }
        }
      } catch { /* network error, keep polling */ }
    }, 6000);

    return () => clearInterval(safetyPollId);
  }, [generating, projectId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Track changes
  useEffect(() => {
    if (!project) return;
    const changed = customVoice !== (project.voiceStyle || 'dramatic') ||
      customVoiceMode !== (project.voiceMode || 'narration') ||
      customPacing !== (project.pacing || 'balanced') ||
      customSceneCount !== (project.sceneCount || 6) ||
      (customAesthetic || null) !== (project.aestheticEngine || project.book?.aestheticEngine || null) ||
      customQuality !== (project.videoQuality || 'auto') ||
      customLanguage !== (project.voiceConfig?.language || 'en-US') ||
      (customVoiceName || null) !== (project.voiceConfig?.voiceName || null);
    setHasChanges(changed);
  }, [customVoice, customVoiceMode, customPacing, customSceneCount, customAesthetic, customQuality, customLanguage, customVoiceName, project]);

  const handleSaveCustomization = async () => {
    setSaving(true);
    setSaveError(null);
    try {
      // 1) Save core project customization
      const res = await fetch(`/api/projects/${projectId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          voiceStyle: customVoice,
          voiceMode: customVoiceMode,
          pacing: customPacing,
          sceneCount: customSceneCount,
          aestheticEngine: customAesthetic,
          videoQuality: customQuality,
        }),
      });
      if (!res.ok) {
        let msg = 'Failed to save settings';
        try { const j = await res.json(); msg = j?.error || msg; } catch {}
        setSaveError(msg);
        setSaving(false);
        return false;
      }
      // 2) Save voice config separately (language + specific voice) — only if the user picked a specific voice
      if (customVoiceName) {
        const vRes = await fetch(`/api/projects/${projectId}/voice`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ voiceName: customVoiceName, language: customLanguage }),
        });
        if (!vRes.ok) {
          let msg = 'Failed to save voice configuration';
          try { const j = await vRes.json(); msg = j?.error || msg; } catch {}
          setSaveError(msg);
          setSaving(false);
          return false;
        }
      } else if (project?.voiceConfig) {
        // User cleared the specific voice — remove the stored voice config so voice-style default applies
        await fetch(`/api/projects/${projectId}/voice`, { method: 'DELETE' }).catch(() => {});
      }
      await fetchProject();
      setSaving(false);
      return true;
    } catch (err) {
      console.error(err);
      setSaveError('Network error while saving settings');
      setSaving(false);
      return false;
    }
  };

  const handleGenerate = async () => {
    // Save any customization changes first
    if (hasChanges) await handleSaveCustomization();
    celebrationShownRef.current = false;
    setGenerating(true);
    setProgress(0);
    setProgressMessage('Starting generation...');
    setCurrentStep('analyze');
    // Request notification permission for background tab alerts
    requestPermission();
    abortControllerRef.current = new AbortController();

    try {
      const res = await fetch(`/api/projects/${projectId}/generate`, {
        method: 'POST',
        signal: abortControllerRef.current.signal,
      });

      if (!res.ok) {
        // Parse the JSON body to surface the real backend reason (e.g. "Upgrade to Storyteller...")
        let serverMsg = 'Generation failed';
        let limitReached = false;
        try {
          const data = await res.json();
          serverMsg = data?.error || data?.message || serverMsg;
          limitReached = !!data?.limitReached;
        } catch { /* non-JSON body */ }
        setGenerating(false);
        setCurrentStep('error');
        setProgressMessage(serverMsg);
        if (limitReached || res.status === 403) {
          // Show the upgrade modal with the specific server reason
          setUpgradeReason(serverMsg);
          setShowUpgradeModal(true);
        }
        return;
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
              if (data.status === 'retrying') {
                // Auto-retry signaled by backend — re-trigger generation
                setProgressMessage(data.message || 'Auto-retrying...');
                setProgress(0);
                setCurrentStep('retry');
                // Wait a moment then re-call generate
                await new Promise(r => setTimeout(r, 2000));
                handleGenerate();
                return;
              }
              if (data.status === 'completed') {
                await fetchProject();
                setGenerating(false);
                // Trigger celebration & browser notification
                if (!celebrationShownRef.current) {
                  celebrationShownRef.current = true;
                  setShowCelebration(true);
                  notifyVideoComplete(project?.title || 'Your Movie', project?.book?.title || 'Your Book');
                }
                return;
              }
              if (data.status === 'error') {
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
        setGenerating(false);
        await fetchProject();
        return;
      } else {
        console.error(err);
        setProgressMessage('Stream disconnected, checking status...');
      }
    }

    // Stream ended without a completed/error event — the server may still be processing.
    // Fetch the latest status and start polling if still generating.
    const latestRes = await fetch(`/api/projects/${projectId}`).catch(() => null);
    const latestData = latestRes?.ok ? await latestRes.json().catch(() => null) : null;
    const latestProject = latestData?.project;

    if (latestProject?.status === 'completed') {
      setProject(latestProject);
      setGenerating(false);
      setProgress(100);
      setProgressMessage('Video generated successfully!');
      setCurrentStep('complete');
      if (!celebrationShownRef.current) {
        celebrationShownRef.current = true;
        setShowCelebration(true);
        notifyVideoComplete(latestProject.title, latestProject.book?.title || 'Your Book');
      }
    } else if (latestProject?.status === 'failed') {
      setProject(latestProject);
      setGenerating(false);
      setProgressMessage(latestProject.errorMessage || 'Generation failed');
      setCurrentStep('error');
    } else if (latestProject?.status === 'generating') {
      // Server is still working — keep the generating UI and poll
      setProject(latestProject);
      setProgressMessage('Video is still being generated...');
      setCurrentStep('polling');

      // Start polling until it finishes
      const pollId = setInterval(async () => {
        try {
          const pRes = await fetch(`/api/projects/${projectId}`);
          if (!pRes.ok) return;
          const pData = await pRes.json();
          const p = pData?.project;
          if (!p) return;

          if (p.status === 'completed') {
            clearInterval(pollId);
            setProject(p);
            setGenerating(false);
            setProgress(100);
            setProgressMessage('Video generated successfully!');
            setCurrentStep('complete');
            if (!celebrationShownRef.current) {
              celebrationShownRef.current = true;
              setShowCelebration(true);
              notifyVideoComplete(p.title, p.book?.title || 'Your Book');
            }
          } else if (p.status === 'failed') {
            clearInterval(pollId);
            setProject(p);
            setGenerating(false);
            setProgressMessage(p.errorMessage || 'Generation failed');
            setCurrentStep('error');
          } else if (p.status === 'generating') {
            // Update progress based on scenes
            const scenesWithImages = p.scenes?.filter((s: SceneItem) => s.imageUrl)?.length || 0;
            const scenesWithAudio = p.scenes?.filter((s: SceneItem) => s.audioUrl)?.length || 0;
            const totalScenes = p.scenes?.length || 1;
            if (p.videoUrl) {
              setProgress(95);
              setProgressMessage('Finalizing video...');
            } else if (scenesWithAudio > 0) {
              setProgress(50 + Math.round((scenesWithAudio / totalScenes) * 25));
              setProgressMessage(`Generating narration ${scenesWithAudio}/${totalScenes}...`);
              setCurrentStep('audio');
            } else if (scenesWithImages > 0) {
              setProgress(15 + Math.round((scenesWithImages / totalScenes) * 35));
              setProgressMessage(`Generating images ${scenesWithImages}/${totalScenes}...`);
              setCurrentStep('images');
            }
          } else {
            clearInterval(pollId);
            setProject(p);
            setGenerating(false);
          }
        } catch { /* network error, keep polling */ }
      }, 5000);
      // Store poll interval so cleanup can clear it
      pollingRef.current = pollId;
    } else {
      // Unknown state — just stop generating
      if (latestProject) setProject(latestProject);
      setGenerating(false);
      setProgressMessage('');
    }
  };

  const handleCancel = async () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    // Reset project status in DB so it doesn't auto-resume
    try {
      await fetch(`/api/projects/${projectId}/cancel`, { method: 'POST' });
    } catch { /* ignore */ }
    setGenerating(false);
    await fetchProject();
  };

  const handleWatchAll = () => {
    if (project?.videoUrl) {
      setModalVideoSrc(project.videoUrl);
      setShowVideoModal(true);
    }
  };

  const handleWatchScene = (index: number) => {
    setPlayingSceneIndex(prev => prev === index ? null : index);
  };

  // Scene editing handlers
  const handleEditScene = (scene: SceneItem) => {
    setEditingSceneId(scene.id);
    setEditNarration(scene.narrationText);
    setEditDuration(scene.duration ?? 8);
    setEditEffect(scene.effect ?? 'fade');
  };

  const handleSaveSceneNarration = async (sceneId: string) => {
    setSavingScene(true);
    try {
      const res = await fetch(`/api/projects/${projectId}/scenes/${sceneId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ narrationText: editNarration, duration: editDuration, effect: editEffect }),
      });
      if (res.ok) {
        setProject(p => p ? {
          ...p,
          scenes: p.scenes.map(s => s.id === sceneId ? { ...s, narrationText: editNarration, duration: editDuration, effect: editEffect } : s),
        } : p);
        setEditingSceneId(null);
      }
    } catch (err) { console.error(err); }
    setSavingScene(false);
  };

  const handleRegenerateImage = async (sceneId: string) => {
    setRegeneratingImage(sceneId);
    try {
      const res = await fetch(`/api/projects/${projectId}/scenes/${sceneId}/regenerate-image`, {
        method: 'POST',
      });
      if (res.ok) {
        const data = await res.json();
        setProject(p => p ? {
          ...p,
          scenes: p.scenes.map(s => s.id === sceneId ? { ...s, imageUrl: data.imageUrl } : s),
        } : p);
      }
    } catch (err) { console.error(err); }
    setRegeneratingImage(null);
  };

  const handleRemixScene = async (sceneId: string) => {
    if (!remixPrompt.trim() || remixing) return;
    setRemixing(true);
    try {
      const res = await fetch(`/api/projects/${projectId}/scenes/${sceneId}/remix`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ remixPrompt: remixPrompt.trim() }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.remix?.imageUrl) {
          setRemixResults(prev => ({
            ...prev,
            [sceneId]: [{ id: data.remix.id, imageUrl: data.remix.imageUrl, remixPrompt: data.remix.remixPrompt }, ...(prev[sceneId] || [])],
          }));
          setShowRemixGallery(sceneId);
        }
        setRemixSceneId(null);
        setRemixPrompt('');
      } else {
        const err = await res.json();
        alert(err.error || 'Remix failed');
      }
    } catch (err) { console.error(err); }
    setRemixing(false);
  };

  const loadRemixes = async (sceneId: string) => {
    try {
      const res = await fetch(`/api/projects/${projectId}/scenes/${sceneId}/remix`);
      if (res.ok) {
        const data = await res.json();
        setRemixResults(prev => ({
          ...prev,
          [sceneId]: (data.remixes || []).filter((r: { status: string }) => r.status === 'completed').map((r: { id: string; imageUrl: string; remixPrompt: string }) => ({ id: r.id, imageUrl: r.imageUrl, remixPrompt: r.remixPrompt })),
        }));
      }
    } catch (err) { console.error(err); }
  };

  const handleApplyRemix = async (sceneId: string, remixId: string) => {
    if (applyingRemix) return;
    if (!confirm('Apply this remix as the main scene image? This will replace the current scene image.')) return;
    setApplyingRemix(remixId);
    try {
      const res = await fetch(`/api/projects/${projectId}/scenes/${sceneId}/remix`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ remixId }),
      });
      if (res.ok) {
        const data = await res.json();
        // Update the scene image in local state
        setProject(prev => {
          if (!prev) return prev;
          return {
            ...prev,
            scenes: prev.scenes.map(s => s.id === sceneId ? { ...s, imageUrl: data.newImageUrl } : s),
          };
        });
        setCompareRemix(null);
      }
    } catch (err) { console.error(err); }
    setApplyingRemix(null);
  };

  const handleDeleteRemix = async (sceneId: string, remixId: string) => {
    if (deletingRemix) return;
    if (!confirm('Delete this remix? This cannot be undone.')) return;
    setDeletingRemix(remixId);
    try {
      const res = await fetch(`/api/projects/${projectId}/scenes/${sceneId}/remix?remixId=${remixId}`, { method: 'DELETE' });
      if (res.ok) {
        setRemixResults(prev => ({
          ...prev,
          [sceneId]: (prev[sceneId] || []).filter(r => r.id !== remixId),
        }));
        if (compareRemix?.remixId === remixId) setCompareRemix(null);
      }
    } catch (err) { console.error(err); }
    setDeletingRemix(null);
  };

  const REMIX_PRESETS = [
    { label: '🌅 Sunset', prompt: 'Set this scene at golden hour sunset with warm orange and pink sky' },
    { label: '🌧️ Rain', prompt: 'Add heavy rain with wet reflections and moody atmosphere' },
    { label: '🌙 Night', prompt: 'Change to a nighttime scene with moonlight and shadows' },
    { label: '❄️ Winter', prompt: 'Set in winter with snow falling and cold blue tones' },
    { label: '🎭 Noir', prompt: 'Reimagine in black and white film noir style with dramatic shadows' },
    { label: '🔮 Fantasy', prompt: 'Add magical fantasy elements with glowing particles and ethereal light' },
    { label: '🏙️ Cyberpunk', prompt: 'Transform into a neon-lit cyberpunk setting with futuristic elements' },
    { label: '🎨 Watercolor', prompt: 'Render in soft watercolor painting style with flowing colors' },
  ];

  const getStepLabel = (step: string) => {
    switch (step) {
      case 'analyze': return 'Analyzing Chapter';
      case 'images': return 'Generating Images';
      case 'audio': return 'Creating Narration';
      case 'video': return 'Assembling Video';
      default: return 'Processing';
    }
  };

  const isReadyToGenerate = project?.status === 'draft' || project?.status === 'failed' || project?.status === 'generating';
  const isCompleted = project?.status === 'completed';
  const activeAesthetic = AESTHETIC_ENGINES.find(e => e.id === customAesthetic);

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
                      <p className="text-sm text-platinum-500 mb-4">Lock this video until a future date. Perfect for birthdays, anniversaries, or surprise reveals!</p>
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
                <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 mb-6">
                  <div className="flex items-start gap-3">
                    <XCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <p className="font-medium text-red-400">Generation Failed</p>
                      <p className="text-sm text-platinum-500">{project?.errorMessage ?? 'An error occurred during processing.'}</p>
                      {(project?.retryCount ?? 0) > 0 && (
                        <p className="text-xs text-platinum-600 mt-1">Auto-retried {project.retryCount} time{project.retryCount === 1 ? '' : 's'} before failing.</p>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={() => { handleGenerate(); }}
                    className="mt-3 w-full py-2.5 rounded-lg bg-gradient-to-r from-amber-500/20 to-amber-600/20 text-amber-400 font-medium text-sm hover:from-amber-500/30 hover:to-amber-600/30 border border-amber-500/20 transition-all flex items-center justify-center gap-2"
                  >
                    <RefreshCw className="w-4 h-4" />
                    Retry Generation
                  </button>
                </div>
              )}

              {/* ========== CUSTOMIZATION PANEL (before generation) ========== */}
              {isReadyToGenerate && !generating && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
                  <div className="bg-[#111111] border border-white/5 rounded-2xl overflow-hidden">
                    {/* Collapsible Header */}
                    <button
                      onClick={() => setShowCustomize(!showCustomize)}
                      className="w-full flex items-center justify-between p-6 hover:bg-white/[0.02] transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-gold-500/20 flex items-center justify-center">
                          <Settings2 className="w-5 h-5 text-gold-400" />
                        </div>
                        <div className="text-left">
                          <h3 className="text-lg font-semibold text-white">Customize Your Video</h3>
                          <p className="text-sm text-platinum-500">Adjust voice, pacing, scenes, and visual style before generating</p>
                        </div>
                      </div>
                      {showCustomize ? <ChevronUp className="w-5 h-5 text-platinum-500" /> : <ChevronDown className="w-5 h-5 text-platinum-500" />}
                    </button>

                    <AnimatePresence>
                      {showCustomize && (
                        <motion.div
                          id="customization-panel"
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.3 }}
                          className="overflow-hidden"
                        >
                          <div className="px-6 pb-6 space-y-6">
                            {/* Divider */}
                            <div className="border-t border-white/5" />

                            {/* Voice Style */}
                            <div>
                              <label className="flex items-center gap-2 text-sm font-medium text-platinum-300 mb-3">
                                <Mic className="w-4 h-4 text-gold-400" /> Voice Style
                              </label>
                              <div className="grid grid-cols-3 gap-3">
                                {VOICE_OPTIONS.map(opt => (
                                  <button
                                    key={opt.value}
                                    onClick={() => setCustomVoice(opt.value)}
                                    className={`p-3 rounded-xl border transition-all text-left ${
                                      customVoice === opt.value
                                        ? 'border-gold-400/50 bg-gold-400/10'
                                        : 'border-white/10 bg-white/[0.02] hover:border-white/20'
                                    }`}
                                  >
                                    <span className="text-lg">{opt.icon}</span>
                                    <p className="text-sm font-medium text-white mt-1">{opt.label}</p>
                                    <p className="text-xs text-platinum-500 mt-0.5">{opt.desc}</p>
                                  </button>
                                ))}
                              </div>
                            </div>

                            {/* Language & Specific Voice */}
                            <div>
                              <label className="flex items-center gap-2 text-sm font-medium text-platinum-300 mb-3">
                                <Mic className="w-4 h-4 text-gold-400" /> Narration Language &amp; Voice
                              </label>
                              <div className="grid sm:grid-cols-2 gap-3">
                                <div>
                                  <p className="text-xs text-platinum-500 mb-1.5">Language</p>
                                  <select
                                    value={customLanguage}
                                    onChange={(e) => { setCustomLanguage(e.target.value); setCustomVoiceName(null); }}
                                    className="w-full bg-white/[0.02] border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:border-gold-400/50 focus:outline-none"
                                  >
                                    {getAvailableLanguages().map(l => (
                                      <option key={l.code} value={l.code} className="bg-[#111]">{l.name}</option>
                                    ))}
                                  </select>
                                </div>
                                <div>
                                  <p className="text-xs text-platinum-500 mb-1.5">Specific Voice</p>
                                  <select
                                    value={customVoiceName || ''}
                                    onChange={(e) => setCustomVoiceName(e.target.value || null)}
                                    className="w-full bg-white/[0.02] border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:border-gold-400/50 focus:outline-none"
                                  >
                                    <option value="" className="bg-[#111]">Auto — use Voice Style default</option>
                                    {getVoicesForLanguage(customLanguage).map(v => (
                                      <option key={v.voiceId} value={v.voiceId} className="bg-[#111]">
                                        {v.name} — {v.gender === 'male' ? 'Male' : 'Female'}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              </div>
                              <p className="text-xs text-platinum-500 mt-2">
                                Pick a language and specific voice. Leave on <span className="text-gold-400/80">Auto</span> to use the Voice Style default.
                              </p>
                            </div>

                            {/* Voice Mode */}
                            <div>
                              <label className="flex items-center gap-2 text-sm font-medium text-platinum-300 mb-3">
                                <Users className="w-4 h-4 text-gold-400" /> Voice Mode
                              </label>
                              <div className="grid grid-cols-2 gap-3">
                                {[
                                  { value: 'narration', icon: '🎙️', label: 'Narration', desc: 'Single narrator voice tells the story' },
                                  { value: 'character_voices', icon: '🎭', label: 'Character Voices', desc: 'Distinct voices for each character + narrator', studioOnly: true },
                                ].map(opt => {
                                  const planOrder = ['dreamer', 'storyteller', 'visionary', 'studio'];
                                  const isStudio = hasFullAccess || planOrder.indexOf(userPlan.toLowerCase()) >= planOrder.indexOf('studio');
                                  const isLocked = opt.studioOnly && !isStudio;
                                  return (
                                    <button
                                      key={opt.value}
                                      onClick={() => !isLocked && setCustomVoiceMode(opt.value)}
                                      className={`p-3 rounded-xl border transition-all text-left relative ${
                                        isLocked
                                          ? 'border-white/5 bg-white/[0.01] opacity-50 cursor-not-allowed'
                                          : customVoiceMode === opt.value
                                            ? 'border-gold-400/50 bg-gold-400/10'
                                            : 'border-white/10 bg-white/[0.02] hover:border-white/20'
                                      }`}
                                    >
                                      <div className="flex items-center gap-2">
                                        <span className="text-lg">{opt.icon}</span>
                                        {isLocked && <Lock className="w-3 h-3 text-platinum-600" />}
                                        {opt.studioOnly && (
                                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-400 font-medium">Studio</span>
                                        )}
                                      </div>
                                      <p className="text-sm font-medium text-white mt-1">{opt.label}</p>
                                      <p className="text-xs text-platinum-500 mt-0.5">{opt.desc}</p>
                                      {isLocked && (
                                        <p className="text-[10px] text-gold-400/60 mt-1">Upgrade to Studio to unlock</p>
                                      )}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>

                            {/* Pacing */}
                            <div>
                              <label className="flex items-center gap-2 text-sm font-medium text-platinum-300 mb-3">
                                <Gauge className="w-4 h-4 text-gold-400" /> Pacing
                              </label>
                              <div className="grid grid-cols-3 gap-3">
                                {PACING_OPTIONS.map(opt => (
                                  <button
                                    key={opt.value}
                                    onClick={() => setCustomPacing(opt.value)}
                                    className={`p-3 rounded-xl border transition-all text-left ${
                                      customPacing === opt.value
                                        ? 'border-gold-400/50 bg-gold-400/10'
                                        : 'border-white/10 bg-white/[0.02] hover:border-white/20'
                                    }`}
                                  >
                                    <span className="text-lg">{opt.icon}</span>
                                    <p className="text-sm font-medium text-white mt-1">{opt.label}</p>
                                    <p className="text-xs text-platinum-500 mt-0.5">{opt.desc}</p>
                                    <p className="text-xs text-gold-400/70 mt-1">{opt.duration}</p>
                                  </button>
                                ))}
                              </div>
                            </div>

                            {/* Video Quality Tier */}
                            <div>
                              <label className="flex items-center gap-2 text-sm font-medium text-platinum-300 mb-3">
                                <Film className="w-4 h-4 text-gold-400" /> Video Quality
                              </label>
                              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                {VIDEO_QUALITY_TIERS.map(tier => {
                                  const planOrder = ['dreamer', 'storyteller', 'visionary', 'studio'];
                                  const userPlanIndex = planOrder.indexOf(userPlan.toLowerCase());
                                  const tierPlanIndex = planOrder.indexOf(tier.minPlan);
                                  const isLocked = userPlanIndex < tierPlanIndex && !hasFullAccess;
                                  return (
                                    <button
                                      key={tier.id}
                                      onClick={() => !isLocked && setCustomQuality(tier.id)}
                                      className={`p-3 rounded-xl border transition-all text-left relative ${
                                        customQuality === tier.id
                                          ? 'border-gold-400/50 bg-gold-400/10'
                                          : isLocked
                                            ? 'border-white/5 bg-white/[0.01] opacity-50 cursor-not-allowed'
                                            : 'border-white/10 bg-white/[0.02] hover:border-white/20'
                                      }`}
                                      disabled={isLocked}
                                    >
                                      {tier.badge && (
                                        <span className="absolute top-1.5 right-1.5 text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-purple-500/20 text-purple-400 border border-purple-500/30">
                                          {tier.badge}
                                        </span>
                                      )}
                                      {isLocked && (
                                        <Lock className="absolute top-2 right-2 w-3.5 h-3.5 text-platinum-600" />
                                      )}
                                      <span className="text-lg">{tier.icon}</span>
                                      <p className="text-sm font-medium text-white mt-1">{tier.label}</p>
                                      <p className="text-xs text-platinum-500 mt-0.5">{tier.description}</p>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>

                            {/* Scene Count */}
                            <div>
                              <label className="flex items-center gap-2 text-sm font-medium text-platinum-300 mb-3">
                                <Layers className="w-4 h-4 text-gold-400" /> Number of Scenes
                              </label>
                              <div className="flex flex-wrap gap-2">
                                {SCENE_COUNT_OPTIONS.map(opt => {
                                  const isPaidTier = opt.tier === 'paid' || opt.tier === 'studio';
                                  const isStudioTier = opt.tier === 'studio';
                                  const planLower = userPlan.toLowerCase();
                                  const isStudioUser = hasFullAccess || planLower === 'studio';
                                  const isPaidUser = isStudioUser || planLower === 'visionary' || planLower === 'storyteller';
                                  const locked = (isPaidTier && !isPaidUser) || (isStudioTier && !isStudioUser);
                                  return (
                                    <button
                                      key={opt.value}
                                      onClick={() => !locked && setCustomSceneCount(opt.value)}
                                      className={`px-4 py-2.5 rounded-xl border transition-all relative ${
                                        locked
                                          ? 'border-white/5 bg-white/[0.01] text-platinum-600 cursor-not-allowed opacity-50'
                                          : customSceneCount === opt.value
                                            ? 'border-gold-400/50 bg-gold-400/10 text-gold-400'
                                            : 'border-white/10 bg-white/[0.02] text-platinum-400 hover:border-white/20'
                                      }`}
                                      title={locked ? `Requires ${isStudioTier ? 'Studio' : 'paid'} plan` : opt.desc}
                                    >
                                      <span className="text-sm font-medium">{opt.label}</span>
                                      <span className="text-xs block text-platinum-500 mt-0.5">
                                        {locked ? (isStudioTier ? '🔒 Studio' : '🔒 Upgrade') : opt.desc}
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>

                            {/* Visual Style */}
                            <div>
                              <label className="flex items-center gap-2 text-sm font-medium text-platinum-300 mb-3">
                                <Palette className="w-4 h-4 text-gold-400" /> Visual Style
                              </label>
                              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                                {/* Default option */}
                                <button
                                  onClick={() => setCustomAesthetic(null)}
                                  className={`p-3 rounded-xl border transition-all text-left ${
                                    !customAesthetic
                                      ? 'border-gold-400/50 bg-gold-400/10'
                                      : 'border-white/10 bg-white/[0.02] hover:border-white/20'
                                  }`}
                                >
                                  <div className="flex gap-1 mb-2">
                                    <div className="w-4 h-4 rounded-full bg-amber-500" />
                                    <div className="w-4 h-4 rounded-full bg-orange-600" />
                                    <div className="w-4 h-4 rounded-full bg-yellow-400" />
                                  </div>
                                  <p className="text-sm font-medium text-white">Cinematic Default</p>
                                  <p className="text-xs text-platinum-500 mt-0.5">Rich, dramatic lighting</p>
                                </button>
                                {AESTHETIC_ENGINES.filter(e => !e.isPremium).map(engine => (
                                  <button
                                    key={engine.id}
                                    onClick={() => setCustomAesthetic(engine.id)}
                                    className={`p-3 rounded-xl border transition-all text-left ${
                                      customAesthetic === engine.id
                                        ? 'border-gold-400/50 bg-gold-400/10'
                                        : 'border-white/10 bg-white/[0.02] hover:border-white/20'
                                    }`}
                                  >
                                    <div className="flex gap-1 mb-2">
                                      <div className="w-4 h-4 rounded-full" style={{ backgroundColor: engine.colorPalette.primary }} />
                                      <div className="w-4 h-4 rounded-full" style={{ backgroundColor: engine.colorPalette.secondary }} />
                                      <div className="w-4 h-4 rounded-full" style={{ backgroundColor: engine.colorPalette.accent }} />
                                    </div>
                                    <p className="text-sm font-medium text-white">{engine.displayName}</p>
                                    <p className="text-xs text-platinum-500 mt-0.5 line-clamp-2">{engine.description.split('.')[0]}</p>
                                  </button>
                                ))}
                              </div>
                            </div>

                            {/* Summary & Save */}
                            <div className="bg-white/[0.03] rounded-xl p-4 border border-white/5">
                              <div className="flex flex-wrap items-center gap-3 text-sm">
                                <span className="text-platinum-500">Your video:</span>
                                <span className="px-2 py-1 rounded-lg bg-gold-400/10 text-gold-400 text-xs font-medium">{customSceneCount} scenes</span>
                                <span className="px-2 py-1 rounded-lg bg-gold-400/10 text-gold-400 text-xs font-medium">{PACING_OPTIONS.find(p => p.value === customPacing)?.label}</span>
                                <span className="px-2 py-1 rounded-lg bg-gold-400/10 text-gold-400 text-xs font-medium">{VOICE_OPTIONS.find(v => v.value === customVoice)?.label} voice</span>
                                {customVoiceMode === 'character_voices' && (
                                  <span className="px-2 py-1 rounded-lg bg-purple-400/10 text-purple-400 text-xs font-medium">🎭 Character Voices</span>
                                )}
                                <span className="px-2 py-1 rounded-lg bg-gold-400/10 text-gold-400 text-xs font-medium">
                                  {getAvailableLanguages().find(l => l.code === customLanguage)?.name || customLanguage}
                                  {customVoiceName ? ` • ${VOICE_LIBRARY.find(v => v.voiceId === customVoiceName)?.name || 'Custom'}` : ' • Auto voice'}
                                </span>
                                <span className="px-2 py-1 rounded-lg bg-gold-400/10 text-gold-400 text-xs font-medium">{activeAesthetic?.displayName || 'Cinematic Default'}</span>
                                <span className="px-2 py-1 rounded-lg bg-purple-400/10 text-purple-400 text-xs font-medium">{VIDEO_QUALITY_TIERS.find(t => t.id === customQuality)?.label || 'Cinematic'} quality</span>
                              </div>
                              {hasChanges && (
                                <button onClick={handleSaveCustomization} disabled={saving}
                                  className="mt-3 text-xs text-gold-400 hover:text-gold-300 underline transition-colors">
                                  {saving ? 'Saving...' : 'Save settings'}
                                </button>
                              )}
                              {saveError && (
                                <p className="mt-2 text-xs text-red-400 flex items-start gap-1.5">
                                  <span>⚠</span><span>{saveError}</span>
                                </p>
                              )}
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </motion.div>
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

                    {/* Previous Video Versions */}
                    {project.previousVideoUrls && (() => {
                      try {
                        const oldUrls: string[] = JSON.parse(project.previousVideoUrls);
                        if (oldUrls.length === 0) return null;
                        return (
                          <div className="mt-6 pt-6 border-t border-white/5">
                            <h3 className="text-sm font-medium text-platinum-400 mb-3 flex items-center gap-2">
                              <Clock className="w-4 h-4" /> Previous Versions ({oldUrls.length})
                            </h3>
                            <div className="space-y-2">
                              {oldUrls.map((url, i) => (
                                <div key={i} className="flex items-center justify-between bg-white/[0.03] border border-white/5 rounded-lg px-4 py-3">
                                  <span className="text-sm text-platinum-500">Version {i + 1}</span>
                                  <div className="flex items-center gap-2">
                                    <button
                                      onClick={() => { setModalVideoSrc(url); setShowVideoModal(true); }}
                                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 text-platinum-400 text-xs hover:bg-white/10 transition-all"
                                    >
                                      <Play className="w-3.5 h-3.5" /> Watch
                                    </button>
                                    {canDownload && (
                                      <a
                                        href={url}
                                        download
                                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gold-500/10 text-gold-400 text-xs hover:bg-gold-500/20 transition-all"
                                      >
                                        <Download className="w-3.5 h-3.5" /> Download
                                      </a>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      } catch { return null; }
                    })()}
                  </div>
                ) : (
                  // Ready to Generate View
                  <div className="text-center py-8">
                    <div className="w-20 h-20 rounded-2xl bg-gold-500/20 flex items-center justify-center mx-auto mb-6">
                      <Film className="w-10 h-10 text-gold-400" />
                    </div>
                    <h2 className="text-2xl font-bold text-white mb-2">Ready to Create Your Video</h2>
                    <p className="text-platinum-500 mb-3 max-w-md mx-auto">
                      AI will analyze the chapter, generate cinematic images, create narration, and assemble everything into a video.
                    </p>
                    {/* Quick summary of settings */}
                    <div className="flex flex-wrap justify-center gap-2 mb-6">
                      <span className="px-3 py-1 rounded-full bg-white/5 text-xs text-platinum-400">{VOICE_OPTIONS.find(v => v.value === customVoice)?.icon} {VOICE_OPTIONS.find(v => v.value === customVoice)?.label}</span>
                      {customVoiceMode === 'character_voices' && (
                        <span className="px-3 py-1 rounded-full bg-purple-500/10 text-xs text-purple-400">🎭 Character Voices</span>
                      )}
                      <span className="px-3 py-1 rounded-full bg-white/5 text-xs text-platinum-400">{PACING_OPTIONS.find(p => p.value === customPacing)?.icon} {PACING_OPTIONS.find(p => p.value === customPacing)?.label}</span>
                      <span className="px-3 py-1 rounded-full bg-white/5 text-xs text-platinum-400">🎞️ {customSceneCount} scenes</span>
                      <span className="px-3 py-1 rounded-full bg-white/5 text-xs text-platinum-400">🎨 {activeAesthetic?.displayName || 'Cinematic Default'}</span>
                      <span className="px-3 py-1 rounded-full bg-purple-500/10 text-xs text-purple-400">{VIDEO_QUALITY_TIERS.find(t => t.id === customQuality)?.icon} {VIDEO_QUALITY_TIERS.find(t => t.id === customQuality)?.label || 'Cinematic'}</span>
                    </div>
                    <button
                      onClick={handleGenerate}
                      className="inline-flex items-center gap-3 px-8 py-4 rounded-xl bg-white text-black font-semibold text-lg hover:bg-platinum-100 transition-all shadow-lg shadow-white/10"
                    >
                      <Sparkles className="w-6 h-6" /> Generate Video
                    </button>
                    <p className="text-xs text-platinum-600 mt-4">This may take 2-5 minutes • Customize options above ↑</p>
                  </div>
                )}
              </div>

              {/* Premium Add-Ons for this project */}
              {isCompleted && project?.videoUrl && (
                <ProjectAddOns projectId={params.id as string} bookId={project?.bookId} />
              )}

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
                              {/* Overlay controls */}
                              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100 transition-all">
                                {scene?.audioUrl && (
                                  <button
                                    onClick={() => handleWatchScene(i)}
                                    className="w-10 h-10 rounded-full bg-white/90 flex items-center justify-center hover:scale-110 transition-transform"
                                  >
                                    <Play className="w-4 h-4 text-black ml-0.5" />
                                  </button>
                                )}
                                {isCompleted && (
                                  <>
                                    <button
                                      onClick={() => handleRegenerateImage(scene.id)}
                                      disabled={regeneratingImage === scene.id}
                                      className="w-10 h-10 rounded-full bg-gold-500/90 flex items-center justify-center hover:scale-110 transition-transform disabled:opacity-50"
                                      title="Regenerate image"
                                    >
                                      {regeneratingImage === scene.id 
                                        ? <Loader2 className="w-4 h-4 text-black animate-spin" />
                                        : <ImageIcon className="w-4 h-4 text-black" />}
                                    </button>
                                    <button
                                      onClick={() => { setRemixSceneId(scene.id); setRemixPrompt(''); }}
                                      className="w-10 h-10 rounded-full bg-purple-500/90 flex items-center justify-center hover:scale-110 transition-transform"
                                      title="Remix scene"
                                    >
                                      <Shuffle className="w-4 h-4 text-white" />
                                    </button>
                                  </>
                                )}
                              </div>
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
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="font-medium text-sm text-white truncate">{scene?.title ?? `Scene ${i + 1}`}</h4>
                            {isCompleted && editingSceneId !== scene.id && (
                              <button
                                onClick={() => handleEditScene(scene)}
                                className="flex-shrink-0 p-1 rounded-lg hover:bg-white/10 text-platinum-500 hover:text-gold-400 transition-all"
                                title="Edit scene (narration, duration, effects)"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>

                          {/* Scene editing panel */}
                          {editingSceneId === scene.id ? (
                            <div className="mt-2 space-y-3">
                              {/* Narration */}
                              <div>
                                <label className="text-[10px] uppercase tracking-wider text-platinum-500 mb-1 block">Narration</label>
                                <textarea
                                  value={editNarration}
                                  onChange={e => setEditNarration(e.target.value)}
                                  rows={3}
                                  className="w-full bg-black/50 border border-white/20 rounded-lg px-3 py-2 text-xs text-white resize-none focus:border-gold-400 focus:outline-none"
                                />
                              </div>

                              {/* Duration slider */}
                              <div>
                                <label className="text-[10px] uppercase tracking-wider text-platinum-500 mb-1 flex items-center gap-1.5">
                                  <Clock className="w-3 h-3" /> Duration: <span className="text-gold-400 font-semibold">{editDuration}s</span>
                                </label>
                                <input
                                  type="range"
                                  min={2}
                                  max={25}
                                  step={1}
                                  value={editDuration}
                                  onChange={e => setEditDuration(Number(e.target.value))}
                                  className="w-full h-1.5 rounded-full appearance-none cursor-pointer bg-white/10 accent-gold-400 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-gold-400 [&::-webkit-slider-thumb]:shadow-md"
                                />
                                <div className="flex justify-between text-[9px] text-platinum-600 mt-0.5">
                                  <span>2s</span><span>Quick</span><span>Normal</span><span>Cinematic</span><span>25s</span>
                                </div>
                              </div>

                              {/* Transition effect */}
                              <div>
                                <label className="text-[10px] uppercase tracking-wider text-platinum-500 mb-1.5 flex items-center gap-1.5">
                                  <ArrowRightLeft className="w-3 h-3" /> Transition Effect
                                </label>
                                <div className="grid grid-cols-4 gap-1">
                                  {SCENE_EFFECTS.map(fx => (
                                    <button
                                      key={fx.value}
                                      onClick={() => setEditEffect(fx.value)}
                                      className={`px-1.5 py-1 rounded-lg text-center transition-all ${
                                        editEffect === fx.value
                                          ? 'bg-gold-400/20 border border-gold-400/50 text-gold-400'
                                          : 'bg-white/[0.03] border border-white/10 text-platinum-500 hover:border-white/20'
                                      }`}
                                      title={fx.desc}
                                    >
                                      <span className="text-xs">{fx.icon}</span>
                                      <p className="text-[9px] mt-0.5 leading-tight">{fx.label}</p>
                                    </button>
                                  ))}
                                </div>
                              </div>

                              <div className="flex gap-2 pt-1">
                                <button
                                  onClick={() => handleSaveSceneNarration(scene.id)}
                                  disabled={savingScene}
                                  className="px-3 py-1.5 rounded-lg bg-gold-400/20 text-gold-400 text-xs hover:bg-gold-400/30 transition-all disabled:opacity-50 flex items-center gap-1"
                                >
                                  {savingScene ? <><Loader2 className="w-3 h-3 animate-spin" /> Saving...</> : <><Check className="w-3 h-3" /> Save All</>}
                                </button>
                                <button
                                  onClick={() => setEditingSceneId(null)}
                                  className="px-3 py-1.5 rounded-lg bg-white/5 text-platinum-400 text-xs hover:bg-white/10 transition-all"
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          ) : (
                            <>
                              <p className="text-xs text-platinum-600 mt-1 line-clamp-2">{scene?.narrationText ?? scene?.description ?? ''}</p>
                              {/* Scene metadata badges */}
                              <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-white/5 text-[10px] text-platinum-500">
                                  <Clock className="w-2.5 h-2.5" /> {scene.duration ?? 8}s
                                </span>
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-white/5 text-[10px] text-platinum-500">
                                  <ArrowRightLeft className="w-2.5 h-2.5" /> {SCENE_EFFECTS.find(fx => fx.value === (scene.effect ?? 'fade'))?.label ?? 'Fade'}
                                </span>
                              </div>
                            </>
                          )}
                          
                          {/* Scene Player */}
                          <AnimatePresence>
                            {playingSceneIndex === i && scene?.imageUrl && (
                              <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={{ opacity: 0, height: 0 }}
                                className="mt-3"
                              >
                                <div className="relative rounded-xl overflow-hidden bg-black border border-white/10">
                                  {/* Ken Burns animated preview */}
                                  <div className="aspect-video overflow-hidden relative">
                                    <img
                                      src={scene.imageUrl}
                                      alt={scene?.title ?? `Scene ${i + 1}`}
                                      className="w-full h-full object-cover"
                                      style={{
                                        animation: `kenBurns${i % 4} ${scene.duration ?? 8}s ease-in-out infinite`,
                                      }}
                                    />
                                    {/* Cinematic letterbox bars */}
                                    <div className="absolute inset-x-0 top-0 h-[8%] bg-gradient-to-b from-black to-transparent pointer-events-none" />
                                    <div className="absolute inset-x-0 bottom-0 h-[8%] bg-gradient-to-t from-black to-transparent pointer-events-none" />
                                    {/* Narration text overlay */}
                                    <div className="absolute bottom-3 left-3 right-3 text-center">
                                      <p className="text-[11px] text-white/80 bg-black/60 backdrop-blur-sm rounded-lg px-3 py-1.5 line-clamp-2 italic">
                                        {scene.narrationText}
                                      </p>
                                    </div>
                                  </div>
                                  {/* Audio + controls */}
                                  <div className="flex items-center gap-2 p-2 bg-[#0a0a0a]">
                                    <button
                                      onClick={() => setPlayingSceneIndex(null)}
                                      className="flex-shrink-0 w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
                                      title="Stop"
                                    >
                                      <span className="w-2.5 h-2.5 bg-white rounded-sm" />
                                    </button>
                                    {scene.audioUrl ? (
                                      <audio
                                        controls
                                        autoPlay
                                        className="w-full h-8 [&::-webkit-media-controls-panel]:bg-transparent"
                                        src={scene.audioUrl}
                                        onEnded={() => setPlayingSceneIndex(null)}
                                      />
                                    ) : (
                                      <span className="text-[10px] text-platinum-500 italic">No audio generated yet</span>
                                    )}
                                  </div>
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>

                          {playingSceneIndex !== i && !editingSceneId && (scene?.audioUrl || scene?.imageUrl) && (
                            <button
                              onClick={() => handleWatchScene(i)}
                              className="mt-3 w-full flex items-center justify-center gap-2 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-sm text-platinum-400 transition-all"
                            >
                              <Play className="w-4 h-4" /> Play Scene
                            </button>
                          )}

                          {/* Remix Modal */}
                          <AnimatePresence>
                            {remixSceneId === scene.id && (
                              <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={{ opacity: 0, height: 0 }}
                                className="mt-3"
                              >
                                <div className="bg-purple-500/10 border border-purple-500/20 rounded-xl p-3 space-y-3">
                                  <p className="text-xs text-purple-300 font-medium flex items-center gap-1.5"><Shuffle className="w-3 h-3" /> Scene Remix</p>
                                  {/* Preset chips */}
                                  <div className="flex flex-wrap gap-1.5">
                                    {REMIX_PRESETS.map(preset => (
                                      <button
                                        key={preset.label}
                                        onClick={() => setRemixPrompt(preset.prompt)}
                                        className={`px-2 py-1 rounded-full text-[10px] border transition-all ${
                                          remixPrompt === preset.prompt
                                            ? 'bg-purple-500/30 border-purple-400/50 text-purple-200'
                                            : 'bg-white/5 border-white/10 text-platinum-400 hover:bg-purple-500/10 hover:border-purple-500/30 hover:text-purple-300'
                                        }`}
                                      >
                                        {preset.label}
                                      </button>
                                    ))}
                                  </div>
                                  <textarea
                                    value={remixPrompt}
                                    onChange={e => setRemixPrompt(e.target.value)}
                                    placeholder="Or describe your own remix: swap characters, change the setting, alter the mood..."
                                    rows={2}
                                    className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-xs text-white resize-none focus:border-purple-400 focus:outline-none placeholder:text-platinum-600"
                                  />
                                  <div className="flex gap-2">
                                    <button
                                      onClick={() => handleRemixScene(scene.id)}
                                      disabled={remixing || !remixPrompt.trim()}
                                      className="px-3 py-1.5 rounded-lg bg-purple-500/20 text-purple-300 text-xs hover:bg-purple-500/30 transition-all disabled:opacity-50 flex items-center gap-1.5"
                                    >
                                      {remixing ? <Loader2 className="w-3 h-3 animate-spin" /> : <Shuffle className="w-3 h-3" />}
                                      {remixing ? 'Generating...' : 'Generate Remix'}
                                    </button>
                                    <button
                                      onClick={() => setRemixSceneId(null)}
                                      className="px-3 py-1.5 rounded-lg bg-white/5 text-platinum-400 text-xs hover:bg-white/10 transition-all"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>

                          {/* Remix Gallery Toggle */}
                          {isCompleted && (
                            <button
                              onClick={() => {
                                if (showRemixGallery === scene.id) { setShowRemixGallery(null); }
                                else { setShowRemixGallery(scene.id); if (!remixResults[scene.id]) loadRemixes(scene.id); }
                              }}
                              className="mt-2 w-full flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs text-purple-400 hover:bg-purple-500/10 transition-all"
                            >
                              <Shuffle className="w-3 h-3" />
                              {showRemixGallery === scene.id ? 'Hide Remixes' : `View Remixes${remixResults[scene.id]?.length ? ` (${remixResults[scene.id].length})` : ''}`}
                            </button>
                          )}

                          {/* Remix Gallery */}
                          <AnimatePresence>
                            {showRemixGallery === scene.id && remixResults[scene.id]?.length > 0 && (
                              <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={{ opacity: 0, height: 0 }}
                                className="mt-2 space-y-2"
                              >
                                {remixResults[scene.id].map(remix => (
                                  <div key={remix.id} className="rounded-lg overflow-hidden border border-purple-500/20 group/remix">
                                    <div className="relative">
                                      <img src={remix.imageUrl} alt={`Remix: ${remix.remixPrompt}`} className="w-full aspect-video object-cover" />
                                      {/* Hover action overlay */}
                                      <div className="absolute inset-0 bg-black/0 group-hover/remix:bg-black/50 flex items-center justify-center gap-2 opacity-0 group-hover/remix:opacity-100 transition-all">
                                        <button
                                          onClick={() => setCompareRemix({ sceneId: scene.id, remixId: remix.id, remixUrl: remix.imageUrl, remixPrompt: remix.remixPrompt, originalUrl: scene.imageUrl || '', sceneTitle: scene.title })}
                                          className="w-8 h-8 rounded-full bg-white/90 flex items-center justify-center hover:scale-110 transition-transform"
                                          title="Compare with original"
                                        >
                                          <ArrowRightLeft className="w-3.5 h-3.5 text-black" />
                                        </button>
                                        <button
                                          onClick={() => handleApplyRemix(scene.id, remix.id)}
                                          disabled={applyingRemix === remix.id}
                                          className="w-8 h-8 rounded-full bg-green-500/90 flex items-center justify-center hover:scale-110 transition-transform disabled:opacity-50"
                                          title="Apply as main image"
                                        >
                                          {applyingRemix === remix.id ? <Loader2 className="w-3.5 h-3.5 text-white animate-spin" /> : <Check className="w-3.5 h-3.5 text-white" />}
                                        </button>
                                        <button
                                          onClick={() => handleDeleteRemix(scene.id, remix.id)}
                                          disabled={deletingRemix === remix.id}
                                          className="w-8 h-8 rounded-full bg-red-500/90 flex items-center justify-center hover:scale-110 transition-transform disabled:opacity-50"
                                          title="Delete remix"
                                        >
                                          {deletingRemix === remix.id ? <Loader2 className="w-3.5 h-3.5 text-white animate-spin" /> : <Trash2 className="w-3.5 h-3.5 text-white" />}
                                        </button>
                                      </div>
                                    </div>
                                    <div className="px-2.5 py-1.5 bg-purple-500/10 flex items-center justify-between">
                                      <p className="text-[10px] text-purple-300 line-clamp-1 flex-1">{remix.remixPrompt}</p>
                                    </div>
                                  </div>
                                ))}
                              </motion.div>
                            )}
                          </AnimatePresence>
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

      {/* Remix Comparison Modal */}
      <AnimatePresence>
        {compareRemix && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[70] flex items-center justify-center bg-black/90 p-4"
            onClick={() => setCompareRemix(null)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative w-full max-w-6xl"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={() => setCompareRemix(null)}
                className="absolute -top-12 right-0 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-all z-10"
              >
                <X className="w-6 h-6" />
              </button>
              <div className="text-center mb-4">
                <h3 className="text-lg font-semibold text-white">{compareRemix.sceneTitle}</h3>
                <p className="text-sm text-purple-300 mt-1">
                  <Shuffle className="w-3.5 h-3.5 inline mr-1" />
                  {compareRemix.remixPrompt}
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <p className="text-xs text-platinum-400 text-center font-medium uppercase tracking-wider">Original</p>
                  <div className="rounded-xl overflow-hidden border border-white/10">
                    <img src={compareRemix.originalUrl} alt="Original scene" className="w-full aspect-video object-cover" />
                  </div>
                </div>
                <div className="space-y-2">
                  <p className="text-xs text-purple-400 text-center font-medium uppercase tracking-wider">Remix</p>
                  <div className="rounded-xl overflow-hidden border border-purple-500/30">
                    <img src={compareRemix.remixUrl} alt="Remixed scene" className="w-full aspect-video object-cover" />
                  </div>
                </div>
              </div>
              <div className="mt-6 flex justify-center gap-3">
                <button
                  onClick={() => handleApplyRemix(compareRemix.sceneId, compareRemix.remixId)}
                  disabled={!!applyingRemix}
                  className="px-5 py-2.5 rounded-xl bg-green-500/20 text-green-300 text-sm hover:bg-green-500/30 transition-all disabled:opacity-50 flex items-center gap-2 border border-green-500/30"
                >
                  {applyingRemix === compareRemix.remixId ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                  Apply as Main Image
                </button>
                <button
                  onClick={() => setCompareRemix(null)}
                  className="px-5 py-2.5 rounded-xl bg-white/5 text-platinum-300 text-sm hover:bg-white/10 transition-all border border-white/10"
                >
                  Close
                </button>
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
            onClick={() => { setShowUpgradeModal(false); setUpgradeReason(null); }}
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
              <h3 className="text-2xl font-bold text-white mb-3">
                {upgradeReason ? 'Upgrade Required' : 'Upgrade to Download'}
              </h3>
              <p className="text-platinum-400 mb-6">
                {upgradeReason || (
                  <>Downloading videos is available for <span className="text-gold-400 font-semibold">Visionary</span> and <span className="text-gold-400 font-semibold">Studio</span> subscribers.</>
                )}
              </p>
              <p className="text-sm text-platinum-500 mb-6">
                Your current plan: <span className="text-white font-medium capitalize">{userPlan}</span>
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Link
                  href="/pricing"
                  className="px-6 py-3 rounded-xl bg-gold-500 text-black font-semibold hover:bg-gold-400 transition-all"
                  onClick={() => { setShowUpgradeModal(false); setUpgradeReason(null); }}
                >
                  View Plans
                </Link>
                <button
                  onClick={() => { setShowUpgradeModal(false); setUpgradeReason(null); }}
                  className="px-6 py-3 rounded-xl bg-white/5 text-platinum-300 hover:bg-white/10 transition-all"
                >
                  Maybe Later
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Video Completion Celebration */}
      <VideoCelebration
        show={showCelebration}
        onClose={() => setShowCelebration(false)}
        projectTitle={project?.title || 'Your Movie'}
        bookTitle={project?.book?.title || 'Your Book'}
        bookAuthor={project?.book?.author || 'Unknown'}
        projectId={projectId}
        videoUrl={project?.videoUrl}
      />
    </div>
  );
}