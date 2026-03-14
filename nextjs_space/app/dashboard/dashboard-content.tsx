"use client";
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useCallback } from 'react';
import { Header } from '../components/header';
import { Film, BookOpen, Plus, Clock, CheckCircle, XCircle, Loader2, Play, Download, Trash2, AlertCircle } from 'lucide-react';
import { motion } from 'framer-motion';
import Link from 'next/link';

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
          processing: list?.filter?.((p: ProjectItem) => ['analyzing', 'generating_images', 'generating_audio', 'assembling'].includes(p?.status ?? ''))?.length ?? 0,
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
      case 'draft': return <Clock className="w-4 h-4 text-gray-400" />;
      default: return <Loader2 className="w-4 h-4 text-yellow-400 animate-spin" />;
    }
  };

  const statusLabel = (s: string) => {
    const map: Record<string, string> = { draft: 'Draft', analyzing: 'Analyzing', generating_images: 'Generating Images', generating_audio: 'Generating Audio', assembling: 'Assembling Video', completed: 'Completed', failed: 'Failed' };
    return map[s] ?? s;
  };

  if (status === 'loading' || status === 'unauthenticated') {
    return <div className="flex items-center justify-center min-h-screen"><Loader2 className="w-8 h-8 animate-spin text-purple-400" /></div>;
  }

  return (
    <div className="min-h-screen">
      <Header />
      <main className="max-w-6xl mx-auto px-4 py-8">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-bold">Dashboard</h1>
            <p className="text-gray-400 mt-1">Manage your video projects and track progress</p>
          </div>
          <Link href="/books" className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-medium transition-all shadow-lg shadow-purple-600/20">
            <Plus className="w-4 h-4" /> New Project
          </Link>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-10">
          {[
            { label: 'Total Projects', value: stats.total, icon: Film, color: 'purple' },
            { label: 'Completed', value: stats.completed, icon: CheckCircle, color: 'green' },
            { label: 'Processing', value: stats.processing, icon: Loader2, color: 'yellow' },
          ].map((s, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}
              className="glass-card rounded-xl p-5 flex items-center gap-4">
              <div className={`w-12 h-12 rounded-xl bg-${s.color}-500/10 flex items-center justify-center`}>
                <s.icon className={`w-6 h-6 text-${s.color}-400`} />
              </div>
              <div>
                <p className="text-sm text-gray-400">{s.label}</p>
                <p className="text-2xl font-bold">{s.value}</p>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Projects */}
        <h2 className="text-xl font-semibold mb-4">Your Projects</h2>
        {loading ? (
          <div className="flex items-center justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-purple-400" /></div>
        ) : (projects?.length ?? 0) === 0 ? (
          <div className="glass-card rounded-2xl p-12 text-center">
            <BookOpen className="w-12 h-12 text-gray-600 mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">No projects yet</h3>
            <p className="text-gray-400 mb-6">Upload a book and create your first animated video project.</p>
            <Link href="/books" className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-medium transition-all">
              <Plus className="w-4 h-4" /> Upload a Book
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {projects?.map?.((p, i) => (
              <motion.div key={p?.id ?? i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
                className="glass-card rounded-xl overflow-hidden hover:shadow-xl hover:shadow-purple-500/5 transition-all group">
                <div className="aspect-video bg-gray-800/50 relative flex items-center justify-center">
                  {p?.thumbnailUrl ? (
                    <img src={p.thumbnailUrl} alt={p?.title ?? 'Project'} className="w-full h-full object-cover" />
                  ) : (
                    <Film className="w-12 h-12 text-gray-700" />
                  )}
                  {p?.status === 'completed' && (
                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all">
                      <Play className="w-12 h-12 text-white" />
                    </div>
                  )}
                </div>
                <div className="p-4">
                  <h3 className="font-semibold truncate">{p?.title ?? 'Untitled'}</h3>
                  <p className="text-sm text-gray-400 truncate">{p?.book?.title ?? 'Unknown book'} • {p?.chapterTitle ?? ''}</p>
                  <div className="flex items-center justify-between mt-3">
                    <div className="flex items-center gap-1.5 text-sm">
                      {statusIcon(p?.status ?? 'draft')}
                      <span className="text-gray-400">{statusLabel(p?.status ?? 'draft')}</span>
                    </div>
                    <div className="flex gap-1">
                      {p?.status === 'completed' && p?.videoUrl && (
                        <a href={p.videoUrl} target="_blank" rel="noopener noreferrer" className="p-2 rounded-lg hover:bg-white/5 text-gray-400 hover:text-green-400 transition-all" title="Download">
                          <Download className="w-4 h-4" />
                        </a>
                      )}
                      <Link href={`/projects/${p?.id}`} className="p-2 rounded-lg hover:bg-white/5 text-gray-400 hover:text-purple-400 transition-all" title="View">
                        <Play className="w-4 h-4" />
                      </Link>
                      <button onClick={() => handleDelete(p?.id ?? '')} className="p-2 rounded-lg hover:bg-white/5 text-gray-400 hover:text-red-400 transition-all" title="Delete">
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
  );
}
