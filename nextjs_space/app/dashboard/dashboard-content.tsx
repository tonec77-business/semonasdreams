"use client";
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useCallback } from 'react';
import { Header } from '../components/header';
import { Film, BookOpen, Plus, Clock, CheckCircle, XCircle, Loader2, Play, Download, Trash2, Crown, Star, Camera, Clapperboard, Wand2, Users, GitBranch, Layers, Trophy, MessageCircle, DollarSign, Heart, HelpCircle, ArrowLeftRight } from 'lucide-react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { CloudBackground } from '../components/cloud-background';
import { HummingbirdBackground } from '../components/hummingbird-bg';

const featureButtons = [
  { href: '/snap', label: 'Snap-a-Page', icon: Camera, color: 'from-amber-500/20 to-yellow-600/10', iconColor: 'text-[#D4AF37]', borderColor: 'hover:border-[#D4AF37]/30', desc: 'Photograph a book page and watch it come to life as a cinematic scene' },
  { href: '/full-movie', label: 'Full Movies', icon: Film, color: 'from-amber-500/20 to-orange-600/10', iconColor: 'text-amber-400', borderColor: 'hover:border-amber-400/30', desc: 'Create a full-length cinematic adaptation of your entire book' },
  { href: '/animated', label: 'Animated Stories', icon: Wand2, color: 'from-pink-500/20 to-purple-600/10', iconColor: 'text-pink-400', borderColor: 'hover:border-pink-400/30', desc: 'Generate original animated short stories with AI characters' },
  { href: '/what-if', label: 'What If', icon: GitBranch, color: 'from-purple-500/20 to-indigo-600/10', iconColor: 'text-purple-400', borderColor: 'hover:border-purple-400/30', desc: 'Explore alternate storylines — what if the hero made a different choice?' },
  { href: '/showcase', label: 'Showcase', icon: Clapperboard, color: 'from-amber-500/20 to-yellow-600/10', iconColor: 'text-[#D4AF37]', borderColor: 'hover:border-[#D4AF37]/30', desc: 'Browse featured cinematic adaptations created by the community' },
  { href: '/book-club', label: 'Book Club', icon: Users, color: 'from-slate-400/20 to-gray-600/10', iconColor: 'text-platinum-400', borderColor: 'hover:border-platinum-400/30', desc: 'Join reading groups and discuss books with fellow dreamers' },
  { href: '/workspace', label: 'Collab Studio', icon: Layers, color: 'from-slate-400/20 to-gray-600/10', iconColor: 'text-platinum-400', borderColor: 'hover:border-platinum-400/30', desc: 'Collaborate with others on cinematic projects in real-time' },
  { href: '/challenges', label: 'Challenges', icon: Trophy, color: 'from-yellow-500/20 to-amber-600/10', iconColor: 'text-yellow-400', borderColor: 'hover:border-yellow-400/30', desc: 'Compete in weekly creative challenges and win recognition' },
  { href: '/friends', label: 'Friends', icon: MessageCircle, color: 'from-slate-400/20 to-gray-600/10', iconColor: 'text-platinum-400', borderColor: 'hover:border-platinum-400/30', desc: 'Connect with friends, share projects, and send messages' },
  { href: '/donate', label: 'Donate', icon: Heart, color: 'from-rose-500/20 to-pink-600/10', iconColor: 'text-[#D4AF37]', borderColor: 'hover:border-[#D4AF37]/30', desc: 'Support Semona\'s Dreams and help keep the platform growing' },
];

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

        {/* Quick Access Tabs */}
        <div className="mb-6 sm:mb-8 flex flex-wrap gap-2">
          {[
            { href: '/animated', label: 'Animated Stories', icon: Wand2, color: 'from-pink-500 to-purple-500' },
            { href: '/full-movie', label: 'Full Movies', icon: Film, color: 'from-amber-500 to-orange-500' },
            { href: '/books', label: 'My Books', icon: BookOpen, color: 'from-gold-400 to-gold-500' },
            { href: '/what-if', label: 'What If', icon: GitBranch, color: 'from-purple-500 to-indigo-500' },
            { href: '/challenges', label: 'Challenges', icon: Trophy, color: 'from-yellow-500 to-amber-500' },
          ].map((tab) => (
            <Link
              key={tab.href}
              href={tab.href}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r bg-white/[0.04] border border-white/10 text-sm font-medium text-platinum-300 hover:border-gold-400/30 hover:text-white hover:bg-white/[0.07] transition-all group"
            >
              <tab.icon className="w-4 h-4 text-gold-400 group-hover:scale-110 transition-transform" />
              <span>{tab.label}</span>
            </Link>
          ))}
        </div>

        {/* Feature Buttons */}
        <div className="mb-8 sm:mb-10">
          <h2 className="text-lg sm:text-xl font-semibold mb-4 text-white">Explore Features</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {featureButtons.map((f, i) => (
              <motion.div
                key={f.href}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 * i }}
              >
                <Link
                  href={f.href}
                  className={`group relative block bg-gradient-to-br ${f.color} border border-white/5 ${f.borderColor} rounded-xl p-4 transition-all duration-300 hover:scale-[1.03] hover:shadow-lg hover:shadow-black/30 h-full`}
                >
                  <div className="flex flex-col items-center text-center gap-2">
                    <div className={`w-10 h-10 rounded-lg bg-black/20 flex items-center justify-center ${f.iconColor} group-hover:scale-110 transition-transform duration-300`}>
                      <f.icon className="w-5 h-5" />
                    </div>
                    <span className="text-white font-semibold text-sm leading-tight">{f.label}</span>
                  </div>
                  {/* Hover tooltip */}
                  <div className="absolute left-1/2 -translate-x-1/2 bottom-full mb-2 w-56 px-3 py-2 bg-[#1a1a1a] border border-white/10 rounded-lg shadow-xl opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity duration-200 z-50">
                    <p className="text-xs text-platinum-300 text-center leading-relaxed">{f.desc}</p>
                    <div className="absolute left-1/2 -translate-x-1/2 top-full w-0 h-0 border-l-[6px] border-r-[6px] border-t-[6px] border-transparent border-t-[#1a1a1a]" />
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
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
