"use client";
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useCallback } from 'react';
import { Header } from '../components/header';
import { Film, BookOpen, Plus, Clock, CheckCircle, XCircle, Loader2, Play, Download, Trash2, Crown, Star } from 'lucide-react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { CloudBackground } from '../components/cloud-background';
import { HummingbirdBackground } from '../components/hummingbird-bg';

interface ProjectItem {
  id: string;
  title: string;
  status: string;
  chapterTitle: string;
  voiceStyle: string;
  videoUrl?: string;
  thumbnailUrl?: string;
  createdAt: string;
  book?: { title: string };
}

export function DashboardContent() {
  const { data: session, status } = useSession() || {};
  const router = useRouter();
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ total: 0, completed: 0, processing: 0 });

  useEffect(() => {
    if (status === 'unauthenticated') router.replace('/login');
  }, [status, router]);

  const fetchProjects = useCallback(async () => {
    try {
      const res = await fetch('/api/projects');
      if (res.ok) {
        const data = await res.json();
        const list = data?.projects ?? [];
        setProjects(list);
        setStats({
          total: list?.length ?? 0,
          completed: list?.filter?.((p: ProjectItem) => p?.status === 'completed')?.length ?? 0,
          processing: list?.filter?.((p: ProjectItem) => ['analyzing', 'generating', 'generating_images', 'generating_audio', 'assembling'].includes(p?.status ?? ''))?.length ?? 0,
        });
      }
    } catch (err) { console.error(err); }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (status === 'authenticated') fetchProjects();
  }, [status, fetchProjects]);

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this project?')) return;
    await fetch(`/api/projects/${id}`, { method: 'DELETE' });
    fetchProjects();
  };

  const statusIcon = (s: string) => {
    switch (s) {
      case 'completed': return <CheckCircle className="w-4 h-4 text-green-400" />;
      case 'failed': return <XCircle className="w-4 h-4 text-red-400" />;
      case 'draft': return <Clock className="w-4 h-4 text-platinum-400" />;
      default: return <Loader2 className="w-4 h-4 text-gold-400 animate-spin" />;
    }
  };

  const statusLabel = (s: string) => {
    const map: Record<string, string> = { draft: 'Draft', analyzing: 'Analyzing', generating: 'Generating...', generating_images: 'Generating Images', generating_audio: 'Generating Audio', assembling: 'Assembling Video', completed: 'Completed', failed: 'Failed' };
    return map[s] ?? s;
  };

  if (status === 'loading' || status === 'unauthenticated') {
    return <div className="flex items-center justify-center min-h-screen bg-[#0a0a0a]"><Loader2 className="w-8 h-8 animate-spin text-gold-400" /></div>;
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] relative overflow-hidden">
      <CloudBackground variant="dark" />
      <HummingbirdBackground variant="dark" />
      <div className="relative z-10">
      <Header />
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-6 sm:mb-8 gap-4">
          <div>
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-2xl sm:text-3xl font-bold text-white">Dashboard</h1>
              {(session?.user as { isVIP?: boolean })?.isVIP && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-gold-400/20 to-amber-500/20 border border-gold-400/40"
                >
                  <Crown className="w-4 h-4 text-gold-400" />
                  <span className="text-xs font-bold uppercase tracking-wider text-gold-400">
                    VIP {(session?.user as { vipType?: string | null })?.vipType === 'forever' ? '∞' : ''}
                  </span>
                  <Star className="w-3 h-3 text-gold-400 fill-gold-400" />
                </motion.div>
              )}
            </div>
            <p className="text-platinum-500 mt-1">
              {(session?.user as { isVIP?: boolean })?.isVIP
                ? `Welcome back, ${session?.user?.name ?? 'VIP'}! Enjoy your exclusive access.`
                : 'Manage your video projects and track progress'}
            </p>
          </div>
          <Link href="/books" className="inline-flex items-center justify-center gap-2 px-5 py-3.5 sm:py-3 rounded-lg bg-gradient-to-r from-gold-400 to-gold-500 text-black font-medium text-base sm:text-sm btn-primary-gold w-full sm:w-auto">
            <Plus className="w-5 h-5 sm:w-4 sm:h-4" /> New Project
            <img src="/hummingbird-logo.png" alt="" className="hummingbird-icon" />
          </Link>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3 sm:gap-4 mb-8 sm:mb-10">
          {[
            { label: 'Total Projects', value: stats.total, icon: Film, accent: 'gold' },
            { label: 'Completed', value: stats.completed, icon: CheckCircle, accent: 'green' },
            { label: 'Processing', value: stats.processing, icon: Loader2, accent: 'yellow' },
          ].map((s, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}
              className="bg-[#111111] border border-white/5 rounded-xl p-3 sm:p-5 flex flex-col sm:flex-row items-center sm:items-center gap-2 sm:gap-4">
              <div className={`w-10 h-10 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${
                s.accent === 'gold' ? 'bg-gold-400/10' : s.accent === 'green' ? 'bg-green-500/10' : 'bg-yellow-500/10'
              }`}>
                <s.icon className={`w-5 h-5 sm:w-6 sm:h-6 ${
                  s.accent === 'gold' ? 'text-gold-400' : s.accent === 'green' ? 'text-green-400' : 'text-yellow-400'
                }`} />
              </div>
              <div className="text-center sm:text-left">
                <p className="text-[11px] sm:text-sm text-platinum-500 leading-tight">{s.label}</p>
                <p className="text-xl sm:text-2xl font-bold text-white">{s.value}</p>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Projects */}
        <h2 className="text-lg sm:text-xl font-semibold mb-4 text-white">Your Projects</h2>
        {loading ? (
          <div className="flex items-center justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-gold-400" /></div>
        ) : (projects?.length ?? 0) === 0 ? (
          <div className="space-y-6">
            {/* Welcome hero */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-gradient-to-br from-[#111111] to-[#0d0d0d] border border-gold-400/10 rounded-2xl p-8 sm:p-10 text-center relative overflow-hidden"
            >
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(212,175,55,0.06),transparent_60%)]" />
              <div className="relative z-10">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
                  className="w-20 h-20 mx-auto mb-5 rounded-full bg-gold-400/10 border border-gold-400/20 flex items-center justify-center"
                >
                  <Film className="w-10 h-10 text-gold-400" />
                </motion.div>
                <h3 className="text-2xl font-bold mb-3 text-white">Welcome to your cinema studio</h3>
                <p className="text-platinum-400 max-w-md mx-auto mb-2 text-base">
                  Create your first AI-powered cinematic movie in three simple steps.
                </p>
              </div>
            </motion.div>

            {/* Steps */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                {
                  step: 1,
                  icon: BookOpen,
                  title: 'Pick a Book',
                  desc: 'Browse free classics in the Site Library or upload your own story.',
                  cta: 'Browse Library',
                  href: '/site-library',
                  delay: 0.1,
                },
                {
                  step: 2,
                  icon: Film,
                  title: 'Customize',
                  desc: 'Choose a chapter, voice style, and visual aesthetic for your movie.',
                  cta: 'See How It Works',
                  href: '/#how-it-works',
                  delay: 0.2,
                },
                {
                  step: 3,
                  icon: Play,
                  title: 'Watch',
                  desc: 'AI generates illustrations, narration, and motion — your book becomes cinema.',
                  cta: 'View Showcase',
                  href: '/showcase',
                  delay: 0.3,
                },
              ].map((s) => (
                <motion.div
                  key={s.step}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: s.delay }}
                >
                  <Link href={s.href} className="block bg-[#111111] border border-white/5 rounded-xl p-6 hover:border-gold-400/20 transition-all group h-full">
                    <div className="flex items-center gap-3 mb-3">
                      <span className="w-8 h-8 rounded-full bg-gold-400/10 border border-gold-400/20 flex items-center justify-center text-gold-400 font-bold text-sm">{s.step}</span>
                      <s.icon className="w-5 h-5 text-gold-400/60" />
                    </div>
                    <h4 className="text-white font-semibold mb-1.5">{s.title}</h4>
                    <p className="text-platinum-500 text-sm leading-relaxed mb-4">{s.desc}</p>
                    <span className="text-gold-400 text-sm font-medium group-hover:underline">{s.cta} →</span>
                  </Link>
                </motion.div>
              ))}
            </div>

            {/* Quick start CTA */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="text-center pt-2"
            >
              <Link href="/books" className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-r from-gold-400 to-gold-500 text-black font-semibold text-base btn-primary-gold shadow-lg shadow-gold-400/20">
                <Plus className="w-5 h-5" /> Create Your First Movie
                <img src="/hummingbird-logo.png" alt="" className="hummingbird-icon" />
              </Link>
            </motion.div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {projects?.map?.((p, i) => (
              <motion.div key={p?.id ?? i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
                className="bg-[#111111] border border-white/5 rounded-xl overflow-hidden hover:border-gold-400/20 transition-all group">
                <div className="aspect-video bg-[#0a0a0a] relative flex items-center justify-center">
                  {p?.thumbnailUrl ? (
                    <img src={p.thumbnailUrl} alt={p?.title ?? 'Project'} className="w-full h-full object-cover" />
                  ) : (
                    <Film className="w-12 h-12 text-platinum-800" />
                  )}
                  {p?.status === 'completed' && (
                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all">
                      <Play className="w-12 h-12 text-white" />
                    </div>
                  )}
                </div>
                <div className="p-4">
                  <h3 className="font-semibold truncate text-white">{p?.title ?? 'Untitled'}</h3>
                  <p className="text-sm text-platinum-500 truncate">{p?.book?.title ?? 'Unknown book'} • {p?.chapterTitle ?? ''}</p>
                  <div className="flex items-center justify-between mt-3">
                    <div className="flex items-center gap-1.5 text-sm">
                      {statusIcon(p?.status ?? 'draft')}
                      <span className="text-platinum-500">{statusLabel(p?.status ?? 'draft')}</span>
                    </div>
                    <div className="flex gap-1">
                      {p?.status === 'completed' && p?.videoUrl && (
                        <a href={p.videoUrl} target="_blank" rel="noopener noreferrer" className="p-2 rounded-lg hover:bg-white/5 text-platinum-500 hover:text-green-400 transition-all" title="Download">
                          <Download className="w-4 h-4" />
                        </a>
                      )}
                      <Link href={`/projects/${p?.id}`} className="p-2 rounded-lg hover:bg-white/5 text-platinum-500 hover:text-gold-400 transition-all" title="View">
                        <Play className="w-4 h-4" />
                      </Link>
                      <button onClick={() => handleDelete(p?.id ?? '')} className="p-2 rounded-lg hover:bg-white/5 text-platinum-500 hover:text-red-400 transition-all" title="Delete">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            )) ?? []}
          </div>
        )}
      </main>
      </div>
    </div>
  );
}
