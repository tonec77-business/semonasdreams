'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Header } from '@/app/components/header';
import { motion, AnimatePresence } from 'framer-motion';
import Image from 'next/image';
import {
  Calendar, Copy, Check, ChevronLeft, ChevronRight, Download,
  ImagePlus, Instagram, FileText, Hash, Clock, Eye, Trash2,
  CheckCircle2, Circle, ArrowLeft, Upload, X, Sparkles,
  MessageSquare, Film, LayoutGrid, Zap, Target, BarChart3,
  TrendingUp, Heart, Users,
} from 'lucide-react';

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

interface DayGroup {
  date: string;
  dateLabel: string;
  dayOfWeek: string;
  posts: SocialPost[];
  tasks: SocialTask[];
}

const PRIORITY_COLORS: Record<string, string> = {
  high: 'text-red-400 bg-red-500/15 border-red-500/30',
  medium: 'text-amber-400 bg-amber-500/15 border-amber-500/30',
  low: 'text-emerald-400 bg-emerald-500/15 border-emerald-500/30',
};

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  engagement: <Heart className="w-3.5 h-3.5" />,
  posting: <Instagram className="w-3.5 h-3.5" />,
  growth: <TrendingUp className="w-3.5 h-3.5" />,
  analytics: <BarChart3 className="w-3.5 h-3.5" />,
  content: <Sparkles className="w-3.5 h-3.5" />,
  community: <Users className="w-3.5 h-3.5" />,
};

const POST_TYPE_ICONS: Record<string, React.ReactNode> = {
  feed: <LayoutGrid className="w-4 h-4" />,
  carousel: <LayoutGrid className="w-4 h-4" />,
  reel: <Film className="w-4 h-4" />,
  story: <Circle className="w-4 h-4" />,
};

function CopyButton({ text, label }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <button onClick={handleCopy} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-platinum-400 hover:text-white transition-all">
      {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
      {copied ? 'Copied!' : label || 'Copy'}
    </button>
  );
}

export default function SocialAssetsPage() {
  const { data: session, status } = useSession() || {};
  const router = useRouter();
  const [days, setDays] = useState<DayGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedDay, setExpandedDay] = useState<string | null>(null);
  const [uploadingPostId, setUploadingPostId] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchData = useCallback(async () => {
    try {
      const [postsRes, tasksRes] = await Promise.all([
        fetch('/api/admin/social/posts'),
        fetch('/api/admin/social/tasks?all=true'),
      ]);
      const posts: SocialPost[] = await postsRes.json();
      const tasks: SocialTask[] = await tasksRes.json();

      // Group by date
      const dayMap = new Map<string, { posts: SocialPost[]; tasks: SocialTask[] }>();

      if (Array.isArray(posts)) {
        posts.forEach(p => {
          const dateKey = new Date(p.createdAt).toISOString().split('T')[0];
          if (!dayMap.has(dateKey)) dayMap.set(dateKey, { posts: [], tasks: [] });
          dayMap.get(dateKey)!.posts.push(p);
        });
      }

      if (Array.isArray(tasks)) {
        tasks.forEach(t => {
          const dateKey = new Date(t.dueDate).toISOString().split('T')[0];
          if (!dayMap.has(dateKey)) dayMap.set(dateKey, { posts: [], tasks: [] });
          dayMap.get(dateKey)!.tasks.push(t);
        });
      }

      const grouped: DayGroup[] = Array.from(dayMap.entries())
        .map(([dateKey, data]) => {
          const d = new Date(dateKey + 'T12:00:00');
          return {
            date: dateKey,
            dateLabel: d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
            dayOfWeek: d.toLocaleDateString('en-US', { weekday: 'long' }),
            posts: data.posts,
            tasks: data.tasks,
          };
        })
        .sort((a, b) => b.date.localeCompare(a.date));

      setDays(grouped);
      // Auto-expand today
      const today = new Date().toISOString().split('T')[0];
      if (grouped.length > 0 && !expandedDay) {
        setExpandedDay(grouped.find(g => g.date === today)?.date || grouped[0].date);
      }
    } catch (err) {
      console.error('Failed to fetch social data:', err);
    } finally {
      setLoading(false);
    }
  }, [expandedDay]);

  useEffect(() => {
    if (status === 'unauthenticated') router.push('/login');
    if (status === 'authenticated') fetchData();
  }, [status, router, fetchData]);

  const handleImageUpload = async (postId: string, file: File) => {
    setUploadProgress(true);
    try {
      // Get presigned URL
      const presignRes = await fetch('/api/upload/presigned', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: `social/${postId}/${file.name}`,
          contentType: file.type,
          isPublic: true,
        }),
      });
      const { uploadUrl, cloud_storage_path } = await presignRes.json();

      // Upload to S3
      await fetch(uploadUrl, {
        method: 'PUT',
        body: file,
        headers: { 'Content-Type': file.type, 'Content-Disposition': 'attachment' },
      });

      // Get public URL
      const urlRes = await fetch('/api/upload/get-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cloud_storage_path, isPublic: true }),
      });
      const { url: imageUrl } = await urlRes.json();

      // Update post with image URL (append to existing if present)
      const post = days.flatMap(d => d.posts).find(p => p.id === postId);
      const existingUrls = post?.imageUrl ? post.imageUrl : '';
      const newUrls = existingUrls ? `${existingUrls}\n${imageUrl}` : imageUrl;

      await fetch('/api/admin/social/posts', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: postId, imageUrl: newUrls }),
      });

      await fetchData();
    } catch (err) {
      console.error('Upload failed:', err);
    } finally {
      setUploadProgress(false);
      setUploadingPostId(null);
    }
  };

  const markPosted = async (postId: string) => {
    await fetch('/api/admin/social/posts', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: postId, status: 'posted', postedAt: new Date().toISOString() }),
    });
    await fetchData();
  };

  const removeImage = async (postId: string, urlToRemove: string) => {
    const post = days.flatMap(d => d.posts).find(p => p.id === postId);
    if (!post?.imageUrl) return;
    const remaining = post.imageUrl.split('\n').filter(u => u !== urlToRemove).join('\n');
    await fetch('/api/admin/social/posts', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: postId, imageUrl: remaining || null }),
    });
    await fetchData();
  };

  if (status === 'loading' || loading) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-2 border-[#D4AF37] border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      <Header />
      <main className="max-w-5xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <button onClick={() => router.push('/admin/social')} className="text-xs text-platinum-500 hover:text-white flex items-center gap-1 mb-2 transition-colors">
              <ArrowLeft className="w-3 h-3" /> Back to Social Hub
            </button>
            <h1 className="text-2xl sm:text-3xl font-bold text-white font-formal">
              Content <span className="text-[#D4AF37]">Calendar</span>
            </h1>
            <p className="text-sm text-platinum-500 mt-1">Your daily social media content, organized by date</p>
          </div>
          <div className="text-right">
            <div className="text-xs text-platinum-600">{days.length} days of content</div>
            <div className="text-xs text-platinum-600">{days.reduce((s, d) => s + d.posts.length, 0)} posts total</div>
          </div>
        </div>

        {/* Timeline */}
        <div className="space-y-4">
          {days.map((day, i) => {
            const isExpanded = expandedDay === day.date;
            const isToday = day.date === new Date().toISOString().split('T')[0];
            const imageUrls = day.posts.flatMap(p => p.imageUrl ? p.imageUrl.split('\n').filter(Boolean) : []);

            return (
              <motion.div
                key={day.date}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03 }}
              >
                {/* Day Header - Clickable */}
                <button
                  onClick={() => setExpandedDay(isExpanded ? null : day.date)}
                  className={`w-full text-left p-4 rounded-xl border transition-all ${
                    isExpanded
                      ? 'bg-white/[0.04] border-[#D4AF37]/30'
                      : 'bg-white/[0.02] border-white/5 hover:border-white/10 hover:bg-white/[0.03]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                        isToday ? 'bg-[#D4AF37]/20 text-[#D4AF37]' : 'bg-white/5 text-platinum-400'
                      }`}>
                        <Calendar className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-white">{day.dayOfWeek}</span>
                          {isToday && (
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#D4AF37]/20 text-[#D4AF37] font-medium">TODAY</span>
                          )}
                        </div>
                        <span className="text-xs text-platinum-500">{day.dateLabel}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-2 text-xs text-platinum-500">
                        {day.posts.length > 0 && (
                          <span className="flex items-center gap-1 px-2 py-1 rounded-md bg-white/5">
                            <Instagram className="w-3 h-3" /> {day.posts.length} post{day.posts.length !== 1 ? 's' : ''}
                          </span>
                        )}
                        {day.tasks.length > 0 && (
                          <span className="flex items-center gap-1 px-2 py-1 rounded-md bg-white/5">
                            <CheckCircle2 className="w-3 h-3" /> {day.tasks.length} task{day.tasks.length !== 1 ? 's' : ''}
                          </span>
                        )}
                        {imageUrls.length > 0 && (
                          <span className="flex items-center gap-1 px-2 py-1 rounded-md bg-[#D4AF37]/10 text-[#D4AF37]">
                            <ImagePlus className="w-3 h-3" /> {imageUrls.length} image{imageUrls.length !== 1 ? 's' : ''}
                          </span>
                        )}
                      </div>
                      <ChevronRight className={`w-4 h-4 text-platinum-500 transition-transform ${isExpanded ? 'rotate-90' : ''}`} />
                    </div>
                  </div>
                </button>

                {/* Expanded Day Content */}
                <AnimatePresence>
                  {isExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden"
                    >
                      <div className="pt-3 pl-4 border-l-2 border-[#D4AF37]/20 ml-5 space-y-4">
                        {/* Posts Section */}
                        {day.posts.length > 0 && (
                          <div className="space-y-3">
                            <h3 className="text-xs uppercase tracking-wider text-[#D4AF37] font-semibold flex items-center gap-1.5 ml-4">
                              <Instagram className="w-3.5 h-3.5" /> Post Drafts
                            </h3>
                            {day.posts.map(post => {
                              const postImages = post.imageUrl ? post.imageUrl.split('\n').filter(Boolean) : [];
                              return (
                                <div key={post.id} className="ml-4 p-4 rounded-xl bg-white/[0.03] border border-white/5 space-y-3">
                                  {/* Post Header */}
                                  <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                      <span className="flex items-center gap-1 text-xs font-medium text-platinum-300">
                                        {POST_TYPE_ICONS[post.postType] || <LayoutGrid className="w-4 h-4" />}
                                        {post.postType.charAt(0).toUpperCase() + post.postType.slice(1)}
                                      </span>
                                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                                        post.status === 'posted' ? 'bg-emerald-500/15 text-emerald-400' :
                                        post.status === 'draft' ? 'bg-white/10 text-platinum-400' :
                                        'bg-amber-500/15 text-amber-400'
                                      }`}>{post.status}</span>
                                    </div>
                                    {post.status !== 'posted' && (
                                      <button
                                        onClick={() => markPosted(post.id)}
                                        className="text-xs px-3 py-1 rounded-lg bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25 border border-emerald-500/20 transition-all flex items-center gap-1"
                                      >
                                        <CheckCircle2 className="w-3 h-3" /> Mark Posted
                                      </button>
                                    )}
                                  </div>

                                  {/* Caption */}
                                  <div className="space-y-2">
                                    <div className="flex items-center justify-between">
                                      <span className="text-xs text-platinum-500 flex items-center gap-1"><FileText className="w-3 h-3" /> Caption</span>
                                      <CopyButton text={post.caption} label="Copy Caption" />
                                    </div>
                                    <p className="text-sm text-platinum-300 leading-relaxed whitespace-pre-wrap bg-black/30 rounded-lg p-3 border border-white/5">
                                      {post.caption}
                                    </p>
                                  </div>

                                  {/* Hashtags */}
                                  {post.hashtags && (
                                    <div className="space-y-2">
                                      <div className="flex items-center justify-between">
                                        <span className="text-xs text-platinum-500 flex items-center gap-1"><Hash className="w-3 h-3" /> Hashtags</span>
                                        <CopyButton text={post.hashtags} label="Copy Hashtags" />
                                      </div>
                                      <p className="text-xs text-[#D4AF37]/70 bg-[#D4AF37]/5 rounded-lg p-2.5 border border-[#D4AF37]/10 leading-relaxed">
                                        {post.hashtags}
                                      </p>
                                    </div>
                                  )}

                                  {/* Image Prompt / Visual Guide */}
                                  {post.imagePrompt && (
                                    <div className="space-y-2">
                                      <span className="text-xs text-platinum-500 flex items-center gap-1"><Eye className="w-3 h-3" /> Visual Guide</span>
                                      <p className="text-xs text-platinum-400 bg-white/[0.02] rounded-lg p-2.5 border border-white/5 leading-relaxed italic">
                                        {post.imagePrompt}
                                      </p>
                                    </div>
                                  )}

                                  {/* Notes */}
                                  {post.notes && (
                                    <div className="space-y-2">
                                      <span className="text-xs text-platinum-500 flex items-center gap-1"><MessageSquare className="w-3 h-3" /> Posting Strategy</span>
                                      <p className="text-xs text-platinum-400 bg-white/[0.02] rounded-lg p-2.5 border border-white/5 leading-relaxed">
                                        {post.notes}
                                      </p>
                                    </div>
                                  )}

                                  {/* Attached Images */}
                                  {postImages.length > 0 && (
                                    <div className="space-y-2">
                                      <span className="text-xs text-platinum-500 flex items-center gap-1"><ImagePlus className="w-3 h-3" /> Attached Images ({postImages.length})</span>
                                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                                        {postImages.map((url, idx) => {
                                          const isDataUri = url.trim().startsWith('data:');
                                          return (
                                            <div key={idx} className="relative group rounded-lg overflow-hidden border border-white/10 aspect-square bg-white/5">
                                              {isDataUri ? (
                                                // eslint-disable-next-line @next/next/no-img-element
                                                <img src={url} alt={`Slide ${idx + 1}`} className="w-full h-full object-cover" />
                                              ) : (
                                                <Image src={url} alt={`Slide ${idx + 1}`} fill className="object-cover" sizes="200px" />
                                              )}
                                              <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                                                {!isDataUri && (
                                                  <a href={url} target="_blank" rel="noopener noreferrer" className="p-2 rounded-lg bg-white/20 hover:bg-white/30 text-white transition-colors">
                                                    <Download className="w-4 h-4" />
                                                  </a>
                                                )}
                                                <button onClick={() => removeImage(post.id, url)} className="p-2 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-400 transition-colors">
                                                  <Trash2 className="w-4 h-4" />
                                                </button>
                                              </div>
                                              <div className="absolute bottom-1 left-1 text-[10px] bg-black/60 text-white px-1.5 py-0.5 rounded">
                                                {isDataUri ? '⚠️ ' : ''}Slide {idx + 1}
                                              </div>
                                            </div>
                                          );
                                        })}
                                      </div>
                                    </div>
                                  )}

                                  {/* Upload Images Button */}
                                  <button
                                    onClick={() => {
                                      setUploadingPostId(post.id);
                                      fileInputRef.current?.click();
                                    }}
                                    disabled={uploadProgress}
                                    className="w-full py-2.5 rounded-lg border border-dashed border-white/10 hover:border-[#D4AF37]/30 text-xs text-platinum-500 hover:text-[#D4AF37] transition-all flex items-center justify-center gap-1.5"
                                  >
                                    {uploadProgress && uploadingPostId === post.id ? (
                                      <><div className="animate-spin w-3 h-3 border border-[#D4AF37] border-t-transparent rounded-full" /> Uploading...</>
                                    ) : (
                                      <><Upload className="w-3.5 h-3.5" /> Attach Carousel Slide</>
                                    )}
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {/* Tasks Section */}
                        {day.tasks.length > 0 && (
                          <div className="space-y-2">
                            <h3 className="text-xs uppercase tracking-wider text-platinum-500 font-semibold flex items-center gap-1.5 ml-4">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Daily Tasks
                            </h3>
                            <div className="ml-4 space-y-1.5">
                              {day.tasks.map(task => (
                                <div key={task.id} className="flex items-start gap-3 p-3 rounded-lg bg-white/[0.02] border border-white/5">
                                  <div className={`mt-0.5 flex-shrink-0 w-5 h-5 rounded flex items-center justify-center ${PRIORITY_COLORS[task.priority] || 'bg-white/10 text-platinum-400'}`}>
                                    {CATEGORY_ICONS[task.category] || <Target className="w-3 h-3" />}
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2">
                                      <span className="text-sm text-platinum-300 font-medium">{task.title}</span>
                                      {task.isCompleted && <Check className="w-3 h-3 text-emerald-400" />}
                                    </div>
                                    <p className="text-xs text-platinum-500 mt-0.5 leading-relaxed">{task.description}</p>
                                  </div>
                                  <span className={`text-[10px] px-1.5 py-0.5 rounded border flex-shrink-0 ${PRIORITY_COLORS[task.priority] || ''}`}>
                                    {task.priority}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </div>

        {days.length === 0 && !loading && (
          <div className="text-center py-20">
            <Calendar className="w-12 h-12 text-platinum-700 mx-auto mb-4" />
            <p className="text-platinum-500">No content generated yet</p>
            <p className="text-xs text-platinum-600 mt-1">Content will appear here after your first daily generation</p>
          </div>
        )}
      </main>

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file && uploadingPostId) {
            handleImageUpload(uploadingPostId, file);
          }
          e.target.value = '';
        }}
      />
    </div>
  );
}
