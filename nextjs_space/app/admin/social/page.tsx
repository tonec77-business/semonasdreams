'use client';

import { useState, useEffect, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Header } from '@/app/components/header';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Instagram, Twitter, Sparkles, Check, X, Plus, Trash2,
  RefreshCw, Copy, Calendar, Clock, ChevronLeft, ChevronRight,
  Hash, Image, FileText, MessageSquare, Send, Eye, Pencil,
  CheckCircle2, Circle, ArrowLeft, Zap, Target, BarChart3,
  TrendingUp, Heart, Users, AlertCircle, LayoutGrid, Download,
  Music, Video,
} from 'lucide-react';
// NextImage removed — using plain <img> for external URLs to avoid loading issues

// ── Types ─────────────────────────────────────────────
interface SocialPost {
  id: string;
  platform: string;
  postType: string;
  caption: string;
  hashtags: string | null;
  imagePrompt: string | null;
  imageUrl: string | null;
  status: string;
  scheduledFor: string | null;
  postedAt: string | null;
  notes: string | null;
  createdAt: string;
}

interface SocialTask {
  id: string;
  title: string;
  description: string;
  category: string;
  priority: string;
  isCompleted: boolean;
  dueDate: string;
  completedAt: string | null;
}

interface CarouselSlide {
  slideNumber: number;
  imageUrl: string;
  description: string;
}

type Tab = 'tasks' | 'posts';

const PRIORITY_COLORS: Record<string, string> = {
  high: 'text-red-400 bg-red-500/15 border-red-500/30',
  medium: 'text-amber-400 bg-amber-500/15 border-amber-500/30',
  low: 'text-emerald-400 bg-emerald-500/15 border-emerald-500/30',
};

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  engagement: <Heart className="w-4 h-4" />,
  posting: <Send className="w-4 h-4" />,
  growth: <TrendingUp className="w-4 h-4" />,
  analytics: <BarChart3 className="w-4 h-4" />,
};

const POST_TYPE_ICONS: Record<string, React.ReactNode> = {
  feed: <Image className="w-4 h-4" />,
  reel: <Zap className="w-4 h-4" />,
  carousel: <LayoutGrid className="w-4 h-4" />,
  story: <Clock className="w-4 h-4" />,
  linkedin_post: <FileText className="w-4 h-4" />,
  tiktok_video: <Video className="w-4 h-4" />,
};

const POST_TYPE_COLORS: Record<string, string> = {
  feed: 'text-white/50 bg-white/5',
  reel: 'text-purple-400 bg-purple-500/15 border border-purple-500/30',
  carousel: 'text-gold-400 bg-gold-500/15 border border-gold-500/30',
  story: 'text-amber-400 bg-amber-500/15',
  linkedin_post: 'text-blue-400 bg-blue-500/15 border border-blue-500/30',
  tiktok_video: 'text-cyan-400 bg-cyan-500/15 border border-cyan-500/30',
};

const PLATFORM_ICON: Record<string, React.ReactNode> = {
  instagram: <Instagram className="w-4 h-4 text-pink-400" />,
  tiktok: <Music className="w-4 h-4 text-cyan-400" />,
  linkedin: <FileText className="w-4 h-4 text-blue-400" />,
};

const PLATFORM_COLORS: Record<string, string> = {
  instagram: 'text-pink-400 border-pink-500/30 bg-pink-500/10',
  tiktok: 'text-cyan-400 border-cyan-500/30 bg-cyan-500/10',
  linkedin: 'text-blue-400 border-blue-500/30 bg-blue-500/10',
};

const STATUS_COLORS: Record<string, string> = {
  draft: 'text-white/60 bg-white/10',
  scheduled: 'text-blue-400 bg-blue-500/15',
  posted: 'text-emerald-400 bg-emerald-500/15',
  skipped: 'text-white/40 bg-white/5',
};

export default function AdminSocialPage() {
  const { data: session, status } = useSession() || {};
  const router = useRouter();
  const [tab, setTab] = useState<Tab>('tasks');
  const [platformFilter, setPlatformFilter] = useState<'all' | 'instagram' | 'tiktok'>('all');

  // Tasks state
  const [tasks, setTasks] = useState<SocialTask[]>([]);
  const [tasksLoading, setTasksLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(() => {
    const d = new Date();
    return d.toISOString().split('T')[0];
  });

  // Posts state
  const [posts, setPosts] = useState<SocialPost[]>([]);
  const [postsLoading, setPostsLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  // Expanded post for viewing
  const [expandedPost, setExpandedPost] = useState<string | null>(null);
  // Editing post caption
  const [editingPost, setEditingPost] = useState<string | null>(null);
  const [editCaption, setEditCaption] = useState('');

  // Carousel generation
  const [generatingCarousel, setGeneratingCarousel] = useState(false);
  const [carouselSlides, setCarouselSlides] = useState<CarouselSlide[]>([]);
  const [showCarouselModal, setShowCarouselModal] = useState(false);
  const [carouselBooks, setCarouselBooks] = useState<Array<{ title: string; author: string }>>([]);

  // Media generation per post
  const [generatingMedia, setGeneratingMedia] = useState<Record<string, boolean>>({});
  const [mediaProgress, setMediaProgress] = useState<Record<string, string>>({});
  const [migratingPosts, setMigratingPosts] = useState<Record<string, boolean>>({});
  const [mediaResults, setMediaResults] = useState<Record<string, { url: string; type: 'image' | 'video' }>>({});

  // Auth guard
  useEffect(() => {
    if (status === 'unauthenticated') router.push('/login');
    if (status === 'authenticated') {
      const role = (session?.user as { role?: string })?.role;
      if (role !== 'admin') router.push('/dashboard');
    }
  }, [status, session, router]);

  // Fetch tasks
  const fetchTasks = useCallback(async () => {
    setTasksLoading(true);
    try {
      const res = await fetch(`/api/admin/social/tasks?date=${selectedDate}`);
      if (res.ok) setTasks(await res.json());
    } catch (e) { console.error('Fetch tasks error:', e); }
    setTasksLoading(false);
  }, [selectedDate]);

  useEffect(() => {
    if (status === 'authenticated') fetchTasks();
  }, [status, fetchTasks]);

  // Fetch posts
  const fetchPosts = useCallback(async () => {
    setPostsLoading(true);
    try {
      const res = await fetch('/api/admin/social/posts');
      if (res.ok) setPosts(await res.json());
    } catch (e) { console.error('Fetch posts error:', e); }
    setPostsLoading(false);
  }, []);

  useEffect(() => {
    if (status === 'authenticated' && tab === 'posts') fetchPosts();
  }, [status, tab, fetchPosts]);

  // Toggle task completion
  const toggleTask = async (task: SocialTask) => {
    try {
      const res = await fetch('/api/admin/social/tasks', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: task.id, isCompleted: !task.isCompleted }),
      });
      if (res.ok) {
        setTasks(prev => prev.map(t => t.id === task.id ? { ...t, isCompleted: !t.isCompleted } : t));
      }
    } catch (e) { console.error('Toggle task error:', e); }
  };

  // Generate posts
  const generatePosts = async () => {
    setGenerating(true);
    try {
      const res = await fetch('/api/admin/social/generate', { method: 'POST' });
      if (res.ok) {
        await fetchPosts();
      }
    } catch (e) { console.error('Generate posts error:', e); }
    setGenerating(false);
  };

  // Update post status
  const updatePostStatus = async (id: string, newStatus: string) => {
    try {
      const data: Record<string, unknown> = { id, status: newStatus };
      if (newStatus === 'posted') data.postedAt = new Date().toISOString();
      const res = await fetch('/api/admin/social/posts', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (res.ok) {
        setPosts(prev => prev.map(p => p.id === id ? { ...p, status: newStatus, ...(newStatus === 'posted' ? { postedAt: new Date().toISOString() } : {}) } : p));
      }
    } catch (e) { console.error('Update post error:', e); }
  };

  // Save edited caption
  const saveCaption = async (id: string) => {
    try {
      const res = await fetch('/api/admin/social/posts', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, caption: editCaption }),
      });
      if (res.ok) {
        setPosts(prev => prev.map(p => p.id === id ? { ...p, caption: editCaption } : p));
        setEditingPost(null);
      }
    } catch (e) { console.error('Save caption error:', e); }
  };

  // Delete post
  const deletePost = async (id: string) => {
    try {
      const res = await fetch(`/api/admin/social/posts?id=${id}`, { method: 'DELETE' });
      if (res.ok) setPosts(prev => prev.filter(p => p.id !== id));
    } catch (e) { console.error('Delete post error:', e); }
  };

  // Generate carousel
  const generateCarousel = async () => {
    setGeneratingCarousel(true);
    setCarouselSlides([]);
    setCarouselBooks([]);
    try {
      const res = await fetch('/api/admin/social/generate-carousel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookCount: 3 }),
      });
      if (res.ok) {
        const data = await res.json();
        setCarouselSlides(data.slides || []);
        setCarouselBooks(data.booksUsed || []);
        setShowCarouselModal(true);
        await fetchPosts();
      }
    } catch (e) { console.error('Generate carousel error:', e); }
    setGeneratingCarousel(false);
  };

  // Generate media for a post
  // Migrate data URI images to S3 for a specific post
  const migratePostImages = async (postId: string) => {
    setMigratingPosts(prev => ({ ...prev, [postId]: true }));
    try {
      const res = await fetch('/api/admin/social/migrate-images', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ postId }),
      });
      if (res.ok) {
        // Refresh posts to get updated URLs
        const postsRes = await fetch('/api/admin/social/posts');
        if (postsRes.ok) {
          const data = await postsRes.json();
          setPosts(data.posts || []);
        }
      }
    } catch (err) {
      console.error('Migration error:', err);
    } finally {
      setMigratingPosts(prev => ({ ...prev, [postId]: false }));
    }
  };

  const generateMedia = async (postId: string, mediaType?: 'image' | 'video') => {
    setGeneratingMedia(prev => ({ ...prev, [postId]: true }));
    try {
      const res = await fetch('/api/admin/social/generate-media', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ postId, mediaType }),
      });

      if (!res.ok) {
        console.error('Generate media HTTP error:', res.status);
        setGeneratingMedia(prev => ({ ...prev, [postId]: false }));
        return;
      }

      // Handle SSE streaming response
      const reader = res.body?.getReader();
      if (!reader) {
        setGeneratingMedia(prev => ({ ...prev, [postId]: false }));
        return;
      }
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
              const data = JSON.parse(line.slice(6));
              if (data.status === 'done' && data.success) {
                setMediaResults(prev => ({ ...prev, [postId]: { url: data.mediaUrl, type: data.mediaType } }));
                await fetchPosts();
              } else if (data.status === 'progress' && data.step) {
                setMediaProgress(prev => ({ ...prev, [postId]: data.step }));
              } else if (data.status === 'error') {
                console.error('Generate media error:', data.error);
              }
            } catch {}
          }
        }
      }
    } catch (e) { console.error('Generate media error:', e); }
    setGeneratingMedia(prev => ({ ...prev, [postId]: false }));
  };

  // Copy to clipboard
  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  // Navigate date
  const changeDate = (delta: number) => {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() + delta);
    setSelectedDate(d.toISOString().split('T')[0]);
  };

  const isToday = selectedDate === new Date().toISOString().split('T')[0];
  const completedCount = tasks.filter(t => t.isCompleted).length;

  if (status === 'loading') {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <RefreshCw className="w-8 h-8 text-gold-400 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      <Header />
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {/* Back + Title */}
        <div className="flex items-center gap-3 mb-6">
          <button
            onClick={() => router.push('/admin/users')}
            className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-white/60 hover:text-white transition-all"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white font-formal flex items-center gap-3">
              <Instagram className="w-6 h-6 text-pink-400" />
              <Music className="w-6 h-6 text-cyan-400" />
              Social Media Hub
            </h1>
            <p className="text-sm text-white/50 mt-0.5">Instagram + TikTok — auto-generated posts & daily tasks</p>
          </div>
          <button
            onClick={() => router.push('/admin/social/assets')}
            className="px-4 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-sm text-platinum-300 hover:text-white transition-all flex items-center gap-2"
          >
            <Calendar className="w-4 h-4" /> Content Calendar
          </button>
          <button
            onClick={() => router.push('/admin/outreach')}
            className="px-4 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-sm text-platinum-300 hover:text-white transition-all flex items-center gap-2"
          >
            🎯 Outreach
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6 border-b border-white/10 pb-3">
          {[
            { id: 'tasks' as Tab, label: 'Daily To-Do', icon: Target },
            { id: 'posts' as Tab, label: 'Post Queue', icon: Instagram },
          ].map(t => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${
                tab === t.id
                  ? 'bg-gradient-to-r from-gold-500/20 to-amber-500/20 text-gold-400 border border-gold-500/30'
                  : 'bg-white/5 text-white/60 hover:bg-white/10 hover:text-white border border-transparent'
              }`}
            >
              <t.icon className="w-4 h-4" />
              {t.label}
            </button>
          ))}
        </div>

        {/* ── DAILY TO-DO TAB ─────────────────────────── */}
        {tab === 'tasks' && (
          <div>
            {/* Date nav + progress */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
              <div className="flex items-center gap-3">
                <button onClick={() => changeDate(-1)} className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-white/60 transition-all">
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <div className="text-center">
                  <p className="text-lg font-semibold text-white font-formal">
                    {isToday ? 'Today' : new Date(selectedDate + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
                  </p>
                  {!isToday && <p className="text-xs text-white/40">{selectedDate}</p>}
                </div>
                <button onClick={() => changeDate(1)} className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-white/60 transition-all">
                  <ChevronRight className="w-5 h-5" />
                </button>
                {!isToday && (
                  <button onClick={() => setSelectedDate(new Date().toISOString().split('T')[0])} className="text-xs text-gold-400 hover:text-gold-300 ml-2">
                    Back to Today
                  </button>
                )}
              </div>

              {tasks.length > 0 && (
                <div className="flex items-center gap-3">
                  <div className="w-32 h-2 bg-white/10 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-gold-500 to-amber-500 rounded-full transition-all duration-500"
                      style={{ width: `${tasks.length > 0 ? (completedCount / tasks.length) * 100 : 0}%` }}
                    />
                  </div>
                  <span className="text-sm text-white/60">
                    {completedCount}/{tasks.length} done
                  </span>
                </div>
              )}
            </div>

            {/* Task list */}
            {tasksLoading ? (
              <div className="flex justify-center py-12">
                <RefreshCw className="w-6 h-6 text-gold-400 animate-spin" />
              </div>
            ) : tasks.length === 0 ? (
              <div className="text-center py-16">
                <Target className="w-12 h-12 text-white/20 mx-auto mb-4" />
                <p className="text-white/40 text-lg">No tasks for this day</p>
                <p className="text-white/30 text-sm mt-1">Tasks are auto-generated daily by the system</p>
              </div>
            ) : (
              <div className="space-y-3">
                <AnimatePresence mode="popLayout">
                  {tasks.map((task, idx) => (
                    <motion.div
                      key={task.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      transition={{ delay: idx * 0.05 }}
                      className={`group relative rounded-xl border p-4 sm:p-5 transition-all ${
                        task.isCompleted
                          ? 'bg-white/[0.02] border-white/5'
                          : 'bg-white/[0.04] border-white/10 hover:border-gold-500/30'
                      }`}
                    >
                      <div className="flex items-start gap-4">
                        {/* Check button */}
                        <button
                          onClick={() => toggleTask(task)}
                          className={`mt-0.5 flex-shrink-0 transition-all ${
                            task.isCompleted ? 'text-emerald-400' : 'text-white/30 hover:text-gold-400'
                          }`}
                        >
                          {task.isCompleted ? <CheckCircle2 className="w-6 h-6" /> : <Circle className="w-6 h-6" />}
                        </button>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap mb-1">
                            <h3 className={`font-semibold font-formal ${
                              task.isCompleted ? 'text-white/40 line-through' : 'text-white'
                            }`}>
                              {task.title}
                            </h3>
                            <span className={`text-[10px] px-2 py-0.5 rounded-full border font-medium ${PRIORITY_COLORS[task.priority] || PRIORITY_COLORS.medium}`}>
                              {task.priority}
                            </span>
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/5 text-white/40 flex items-center gap-1">
                              {CATEGORY_ICONS[task.category] || <Target className="w-3 h-3" />}
                              {task.category}
                            </span>
                          </div>
                          <p className={`text-sm leading-relaxed ${
                            task.isCompleted ? 'text-white/25' : 'text-white/60'
                          }`}>
                            {task.description}
                          </p>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            )}
          </div>
        )}

        {/* ── POST QUEUE TAB ──────────────────────────── */}
        {tab === 'posts' && (
          <div>
            {/* Platform filter + Generate buttons */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-6">
              <div className="flex items-center gap-2">
                {(['all', 'instagram', 'tiktok'] as const).map(pf => (
                  <button
                    key={pf}
                    onClick={() => setPlatformFilter(pf)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all border ${
                      platformFilter === pf
                        ? pf === 'tiktok' ? 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30' : pf === 'instagram' ? 'bg-pink-500/20 text-pink-400 border-pink-500/30' : 'bg-white/10 text-white border-white/20'
                        : 'bg-white/5 text-white/40 border-transparent hover:bg-white/10 hover:text-white/60'
                    }`}
                  >
                    {pf === 'instagram' && <Instagram className="w-3.5 h-3.5" />}
                    {pf === 'tiktok' && <Music className="w-3.5 h-3.5" />}
                    {pf === 'all' ? 'All' : pf === 'instagram' ? 'Instagram' : 'TikTok'}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={generateCarousel}
                  disabled={generatingCarousel}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-gold-500/20 to-amber-500/20 text-gold-400 border border-gold-500/30 hover:from-gold-500/30 hover:to-amber-500/30 text-sm font-medium transition-all disabled:opacity-50"
                >
                  {generatingCarousel ? <RefreshCw className="w-4 h-4 animate-spin" /> : <LayoutGrid className="w-4 h-4" />}
                  {generatingCarousel ? 'Creating Slides...' : 'Generate Carousel'}
                </button>
                <button
                  onClick={generatePosts}
                  disabled={generating}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-pink-500/20 to-purple-500/20 text-pink-400 border border-pink-500/30 hover:from-pink-500/30 hover:to-purple-500/30 text-sm font-medium transition-all disabled:opacity-50"
                >
                  {generating ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                  {generating ? 'Generating...' : 'Generate Posts'}
                </button>
              </div>
            </div>

            {/* Posts list */}
            {postsLoading ? (
              <div className="flex justify-center py-12">
                <RefreshCw className="w-6 h-6 text-gold-400 animate-spin" />
              </div>
            ) : posts.length === 0 ? (
              <div className="text-center py-16">
                <Instagram className="w-12 h-12 text-white/20 mx-auto mb-4" />
                <p className="text-white/40 text-lg">No posts yet</p>
                <p className="text-white/30 text-sm mt-1">Click &quot;Generate New Posts&quot; to create AI-powered content</p>
              </div>
            ) : (
              <div className="space-y-4">
                {posts.filter(p => platformFilter === 'all' || p.platform === platformFilter).map((post, idx) => (
                  <motion.div
                    key={post.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.03 }}
                    className="rounded-xl border border-white/10 bg-white/[0.03] overflow-hidden"
                  >
                    {/* Post header */}
                    <div className="flex items-center justify-between p-4 border-b border-white/5">
                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-1.5">
                          {PLATFORM_ICON[post.platform] || <Instagram className="w-4 h-4 text-pink-400" />}
                          <span className={`text-xs ${post.platform === 'tiktok' ? 'text-cyan-400' : post.platform === 'linkedin' ? 'text-blue-400' : 'text-pink-400/60'}`}>{post.platform}</span>
                        </div>
                        <span className={`flex items-center gap-1 text-xs px-2 py-0.5 rounded-full font-medium ${POST_TYPE_COLORS[post.postType] || 'text-white/50 bg-white/5'}`}>
                          {POST_TYPE_ICONS[post.postType] || <Image className="w-3 h-3" />}
                          {post.postType === 'reel' ? '🎬 Reel' : post.postType === 'tiktok_video' ? '🎵 TikTok' : post.postType}
                        </span>
                        <span className={`text-xs px-2 py-0.5 rounded-full ${STATUS_COLORS[post.status] || STATUS_COLORS.draft}`}>
                          {post.status}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => {
                            copyToClipboard(post.caption + (post.hashtags ? '\n\n' + post.hashtags : ''));
                          }}
                          className="p-2 rounded-lg text-white/40 hover:text-gold-400 hover:bg-white/5 transition-all"
                          title="Copy caption"
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => {
                            setEditingPost(post.id);
                            setEditCaption(post.caption);
                          }}
                          className="p-2 rounded-lg text-white/40 hover:text-blue-400 hover:bg-white/5 transition-all"
                          title="Edit caption"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setExpandedPost(expandedPost === post.id ? null : post.id)}
                          className="p-2 rounded-lg text-white/40 hover:text-white hover:bg-white/5 transition-all"
                          title="Expand"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => deletePost(post.id)}
                          className="p-2 rounded-lg text-white/40 hover:text-red-400 hover:bg-white/5 transition-all"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Media thumbnails (images/video) */}
                    {post.imageUrl && (
                      <div className="px-4 pt-3 pb-1">
                        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide items-end">
                          {post.imageUrl.split(',').filter(Boolean).map((url, i) => {
                            const trimmed = url.trim();
                            const isVideo = trimmed.endsWith('.mp4') || trimmed.includes('/videos/');
                            const isDataUri = trimmed.startsWith('data:');
                            return isVideo ? (
                              <a key={i} href={trimmed} target="_blank" rel="noopener noreferrer" className="flex-shrink-0">
                                <div className="relative w-20 h-20 rounded-lg overflow-hidden border border-purple-500/30 bg-purple-500/10 flex items-center justify-center hover:border-purple-400/50 transition-all">
                                  <Zap className="w-6 h-6 text-purple-400" />
                                  <span className="absolute bottom-1 text-[9px] text-purple-300 font-medium">Video</span>
                                </div>
                              </a>
                            ) : isDataUri ? (
                              <div key={i} className="flex-shrink-0 relative group">
                                <div className="relative w-16 h-16 rounded-lg overflow-hidden border border-amber-500/30 bg-amber-500/5">
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img src={trimmed} alt={`Media ${i + 1}`} className="w-full h-full object-cover" />
                                </div>
                                <span className="absolute -top-1 -right-1 bg-amber-600 text-[7px] text-white px-1 rounded font-bold">BASE64</span>
                              </div>
                            ) : (
                              <a key={i} href={trimmed} target="_blank" rel="noopener noreferrer" className="flex-shrink-0">
                                <div className="relative w-16 h-16 rounded-lg overflow-hidden border border-white/10 bg-white/5 hover:border-gold-500/40 transition-all">
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img src={trimmed} alt={`Media ${i + 1}`} className="w-full h-full object-cover" loading="lazy" />
                                </div>
                              </a>
                            );
                          })}
                          {/* Show migrate button if any URLs are data URIs */}
                          {post.imageUrl.split(',').some(u => u.trim().startsWith('data:')) && (
                            <button
                              onClick={() => migratePostImages(post.id)}
                              disabled={!!migratingPosts[post.id]}
                              className="flex-shrink-0 flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-500/15 text-amber-400 border border-amber-500/25 text-[10px] font-medium hover:bg-amber-500/25 transition-all disabled:opacity-50"
                            >
                              {migratingPosts[post.id] ? '⏳ Fixing...' : '🔧 Fix URLs'}
                            </button>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Generate Media buttons */}
                    {post.imagePrompt && (
                      <div className="px-4 pb-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          {!generatingMedia[post.id] ? (
                            <>
                              <button
                                onClick={() => generateMedia(post.id, 'image')}
                                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-gold-500/15 to-amber-500/15 text-gold-400 border border-gold-500/25 text-xs font-medium hover:from-gold-500/25 hover:to-amber-500/25 transition-all"
                              >
                                <Image className="w-3.5 h-3.5" />
                                Generate Image
                              </button>
                              {(post.postType === 'reel') && (
                                <button
                                  onClick={() => generateMedia(post.id, 'video')}
                                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-purple-500/15 to-pink-500/15 text-purple-400 border border-purple-500/25 text-xs font-medium hover:from-purple-500/25 hover:to-pink-500/25 transition-all"
                                >
                                  <Zap className="w-3.5 h-3.5" />
                                  Generate Reel Video
                                </button>
                              )}
                            </>
                          ) : (
                            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 text-white/50 text-xs">
                              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                              {mediaProgress[post.id] || (post.postType === 'reel' ? 'Creating reel... (may take 1-2 min)' : 'Generating image...')}
                            </div>
                          )}
                          {mediaResults[post.id] && (
                            <a
                              href={mediaResults[post.id].url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-400 border border-emerald-500/25 text-xs font-medium hover:bg-emerald-500/25 transition-all"
                            >
                              <Download className="w-3.5 h-3.5" />
                              Download {mediaResults[post.id].type === 'video' ? 'Video' : 'Image'}
                            </a>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Caption preview or edit */}
                    <div className="p-4">
                      {editingPost === post.id ? (
                        <div>
                          <textarea
                            value={editCaption}
                            onChange={(e) => setEditCaption(e.target.value)}
                            className="w-full bg-white/5 border border-white/10 rounded-lg p-3 text-sm text-white/80 resize-none focus:outline-none focus:border-gold-500/50 min-h-[120px]"
                            rows={6}
                          />
                          <div className="flex gap-2 mt-2">
                            <button
                              onClick={() => saveCaption(post.id)}
                              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gold-500/20 text-gold-400 text-xs font-medium hover:bg-gold-500/30 transition-all"
                            >
                              <Check className="w-3.5 h-3.5" /> Save
                            </button>
                            <button
                              onClick={() => setEditingPost(null)}
                              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 text-white/50 text-xs hover:bg-white/10 transition-all"
                            >
                              <X className="w-3.5 h-3.5" /> Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <p className="text-sm text-white/70 leading-relaxed whitespace-pre-wrap">
                          {expandedPost === post.id ? post.caption : post.caption.slice(0, 200) + (post.caption.length > 200 ? '...' : '')}
                        </p>
                      )}

                      {/* Expanded details */}
                      <AnimatePresence>
                        {expandedPost === post.id && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="overflow-hidden"
                          >
                            {post.hashtags && (
                              <div className="mt-4 pt-4 border-t border-white/5">
                                <div className="flex items-center gap-2 mb-2">
                                  <Hash className="w-4 h-4 text-blue-400" />
                                  <span className="text-xs text-white/40 font-medium">Hashtags</span>
                                  <button
                                    onClick={() => copyToClipboard(post.hashtags!)}
                                    className="text-[10px] text-gold-400 hover:text-gold-300 ml-auto"
                                  >
                                    Copy
                                  </button>
                                </div>
                                <p className="text-xs text-blue-400/70 leading-relaxed">{post.hashtags}</p>
                              </div>
                            )}

                            {post.imagePrompt && (
                              <div className="mt-3 pt-3 border-t border-white/5">
                                <div className="flex items-center gap-2 mb-2">
                                  {post.platform === 'tiktok' ? <Video className="w-4 h-4 text-cyan-400" /> : <Image className="w-4 h-4 text-purple-400" />}
                                  <span className="text-xs text-white/40 font-medium">{post.platform === 'tiktok' ? 'Scroll-Stopper Frame' : 'Image Idea'}</span>
                                </div>
                                <p className={`text-xs leading-relaxed ${post.platform === 'tiktok' ? 'text-cyan-400/70' : 'text-purple-400/70'}`}>{post.imagePrompt}</p>
                              </div>
                            )}

                            {post.notes && post.notes.includes('🎬 VIDEO SCRIPT:') ? (
                              <>
                                <div className="mt-3 pt-3 border-t border-white/5">
                                  <div className="flex items-center gap-2 mb-2">
                                    <Video className="w-4 h-4 text-cyan-400" />
                                    <span className="text-xs text-white/40 font-medium">Video Script</span>
                                    <button
                                      onClick={() => copyToClipboard(post.notes!.split('📋 STRATEGY:')[0].replace('🎬 VIDEO SCRIPT:\n', '').trim())}
                                      className="text-[10px] text-cyan-400 hover:text-cyan-300 ml-auto"
                                    >
                                      Copy Script
                                    </button>
                                  </div>
                                  <pre className="text-xs text-cyan-400/70 leading-relaxed whitespace-pre-wrap font-sans bg-cyan-500/5 rounded-lg p-3 border border-cyan-500/10">
                                    {post.notes.split('📋 STRATEGY:')[0].replace('🎬 VIDEO SCRIPT:\n', '').trim()}
                                  </pre>
                                </div>
                                {post.notes.includes('📋 STRATEGY:') && (
                                  <div className="mt-3 pt-3 border-t border-white/5">
                                    <div className="flex items-center gap-2 mb-2">
                                      <AlertCircle className="w-4 h-4 text-amber-400" />
                                      <span className="text-xs text-white/40 font-medium">Strategy Notes</span>
                                    </div>
                                    <p className="text-xs text-amber-400/70 leading-relaxed">{post.notes.split('📋 STRATEGY:\n')[1]?.trim()}</p>
                                  </div>
                                )}
                              </>
                            ) : post.notes ? (
                              <div className="mt-3 pt-3 border-t border-white/5">
                                <div className="flex items-center gap-2 mb-2">
                                  <AlertCircle className="w-4 h-4 text-amber-400" />
                                  <span className="text-xs text-white/40 font-medium">Strategy Notes</span>
                                </div>
                                <p className="text-xs text-amber-400/70 leading-relaxed">{post.notes}</p>
                              </div>
                            ) : null}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    {/* Post footer actions */}
                    <div className="flex items-center gap-2 px-4 pb-4">
                      {post.status === 'draft' && (
                        <>
                          <button
                            onClick={() => updatePostStatus(post.id, 'posted')}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-400 text-xs font-medium hover:bg-emerald-500/25 transition-all"
                          >
                            <Check className="w-3.5 h-3.5" /> Mark as Posted
                          </button>
                          <button
                            onClick={() => updatePostStatus(post.id, 'skipped')}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 text-white/40 text-xs hover:bg-white/10 transition-all"
                          >
                            <X className="w-3.5 h-3.5" /> Skip
                          </button>
                        </>
                      )}
                      {post.status === 'posted' && post.postedAt && (
                        <span className="text-[10px] text-white/30">
                          Posted {new Date(post.postedAt).toLocaleDateString()}
                        </span>
                      )}
                      <span className="text-[10px] text-white/20 ml-auto">
                        Created {new Date(post.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* ── CAROUSEL PREVIEW MODAL ──────────────────── */}
      <AnimatePresence>
        {showCarouselModal && carouselSlides.length > 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setShowCarouselModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-[#111] border border-gold-500/30 rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-xl font-bold text-gold-400 font-formal flex items-center gap-2">
                    <LayoutGrid className="w-5 h-5" />
                    Carousel Generated!
                  </h2>
                  <p className="text-sm text-white/50 mt-1">
                    {carouselSlides.length} slides featuring {carouselBooks.map(b => b.title).join(', ')}
                  </p>
                </div>
                <button
                  onClick={() => setShowCarouselModal(false)}
                  className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-white/60 hover:text-white transition-all"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-6">
                {carouselSlides.map((slide) => {
                  const isDataUri = slide.imageUrl.startsWith('data:');
                  return (
                    <div key={slide.slideNumber} className="relative group">
                      <div className="relative aspect-square rounded-lg overflow-hidden border border-white/10 bg-white/5">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={slide.imageUrl} alt={slide.description} className="w-full h-full object-cover" />
                      </div>
                      <p className="text-xs text-white/40 mt-2 text-center">{slide.description}</p>
                      {!isDataUri && (
                        <a
                          href={slide.imageUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="absolute top-2 right-2 p-1.5 rounded-lg bg-black/60 text-white/70 hover:text-gold-400 opacity-0 group-hover:opacity-100 transition-all"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center gap-3 pt-4 border-t border-white/10">
                <p className="text-xs text-white/40 flex-1">
                  Slides saved as a carousel post draft. Download each slide and post to Instagram.
                </p>
                <button
                  onClick={() => setShowCarouselModal(false)}
                  className="px-4 py-2 rounded-xl bg-gold-500/20 text-gold-400 border border-gold-500/30 text-sm font-medium hover:bg-gold-500/30 transition-all"
                >
                  Done
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
