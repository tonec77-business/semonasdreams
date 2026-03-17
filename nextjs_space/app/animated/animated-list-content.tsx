"use client";
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Header } from '../components/header';
import { CloudBackground } from '../components/cloud-background';
import { HummingbirdBackground } from '../components/hummingbird-bg';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { Plus, Sparkles, Film, Clock, CheckCircle, Wand2, Palette, Loader2, Trash2 } from 'lucide-react';

const GENRE_COLORS: Record<string,string> = {
  fantasy: 'from-purple-500/20 to-indigo-500/20 border-purple-500/30',
  'sci-fi': 'from-cyan-500/20 to-blue-500/20 border-cyan-500/30',
  romance: 'from-pink-500/20 to-rose-500/20 border-pink-500/30',
  mystery: 'from-gray-500/20 to-slate-500/20 border-gray-500/30',
  horror: 'from-red-500/20 to-orange-500/20 border-red-500/30',
  comedy: 'from-yellow-500/20 to-amber-500/20 border-yellow-500/30',
  adventure: 'from-green-500/20 to-emerald-500/20 border-green-500/30',
  drama: 'from-amber-500/20 to-orange-500/20 border-amber-500/30',
};

const STATUS_BADGE: Record<string,{label:string;color:string;icon:React.ReactNode}> = {
  draft: { label: 'Draft', color: 'bg-gray-500/20 text-gray-300', icon: <Clock className="w-3 h-3" /> },
  generating: { label: 'Generating...', color: 'bg-gold-500/20 text-gold-400', icon: <Loader2 className="w-3 h-3 animate-spin" /> },
  completed: { label: 'Completed', color: 'bg-green-500/20 text-green-400', icon: <CheckCircle className="w-3 h-3" /> },
};

export function AnimatedListContent() {
  const { data: session, status: authStatus } = useSession() || {};
  const router = useRouter();
  const [projects, setProjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authStatus === 'unauthenticated') router.replace('/login');
  }, [authStatus, router]);

  useEffect(() => {
    fetch('/api/animated').then(r => r.json()).then(d => {
      setProjects(Array.isArray(d) ? d : []);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this animated project?')) return;
    await fetch(`/api/animated/${id}`, { method: 'DELETE' });
    setProjects(prev => prev.filter(p => p.id !== id));
  };

  if (authStatus === 'loading' || loading) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-gold-400 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white relative">
      <CloudBackground />
      <HummingbirdBackground />
      <Header />
      <main className="max-w-6xl mx-auto px-4 pt-24 pb-16 relative z-10">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          {/* Hero header */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-3xl font-formal font-bold flex items-center gap-3">
                <Wand2 className="w-8 h-8 text-gold-400" />
                Animated Studio
              </h1>
              <p className="text-platinum-400 mt-1">Create custom animated stories with your own characters, settings, and plots</p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => router.push('/animated/new?mode=quick')}
                className="btn-outline-gold px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 border border-white/10 hover:border-gold-500/50 transition-all"
              >
                <Sparkles className="w-4 h-4 text-gold-400" /> Quick Generate
              </button>
              <button
                onClick={() => router.push('/animated/new')}
                className="btn-primary-gold px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 bg-gradient-to-r from-gold-600 to-gold-500 text-black hover:shadow-lg hover:shadow-gold-500/20 transition-all"
              >
                <Plus className="w-4 h-4" /> New Project
              </button>
            </div>
          </div>

          {/* Projects grid */}
          {projects.length === 0 ? (
            <div className="text-center py-20">
              <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-gold-500/10 flex items-center justify-center">
                <Film className="w-10 h-10 text-gold-400" />
              </div>
              <h2 className="text-xl font-semibold mb-2">No animated projects yet</h2>
              <p className="text-platinum-400 mb-6 max-w-md mx-auto">
                Create your first animated story! Design characters, build your world, and let AI bring it to life.
              </p>
              <div className="flex gap-3 justify-center">
                <button
                  onClick={() => router.push('/animated/new?mode=quick')}
                  className="btn-outline-gold px-5 py-2.5 rounded-lg text-sm flex items-center gap-2 border border-white/10"
                >
                  <Sparkles className="w-4 h-4 text-gold-400" /> Quick: Pick a Genre
                </button>
                <button
                  onClick={() => router.push('/animated/new')}
                  className="btn-primary-gold px-5 py-2.5 rounded-lg text-sm flex items-center gap-2 bg-gradient-to-r from-gold-600 to-gold-500 text-black"
                >
                  <Palette className="w-4 h-4" /> Custom Build
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {projects.map((p, i) => {
                const genreColor = GENRE_COLORS[p.genre] || 'from-gold-500/20 to-amber-500/20 border-gold-500/30';
                const badge = STATUS_BADGE[p.status] || STATUS_BADGE.draft;
                return (
                  <motion.div
                    key={p.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className={`group bg-gradient-to-br ${genreColor} border rounded-xl overflow-hidden cursor-pointer hover:shadow-lg hover:shadow-gold-500/10 transition-all`}
                    onClick={() => router.push(`/animated/${p.id}`)}
                  >
                    {/* Cover image or placeholder */}
                    <div className="relative aspect-video bg-black/30">
                      {p.coverImageUrl ? (
                        <Image src={p.coverImageUrl} alt={p.title} fill className="object-cover" sizes="400px" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Film className="w-12 h-12 text-white/10" />
                        </div>
                      )}
                      <div className="absolute top-2 right-2 flex items-center gap-1.5 px-2 py-1 rounded-full text-xs font-medium backdrop-blur-sm" style={{ background: 'rgba(0,0,0,0.6)' }}>
                        {badge.icon} {badge.label}
                      </div>
                      <button
                        onClick={e => { e.stopPropagation(); handleDelete(p.id); }}
                        className="absolute top-2 left-2 p-1.5 rounded-full bg-black/60 text-red-400 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-500/20"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="p-4">
                      <h3 className="font-semibold text-white truncate">{p.title}</h3>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs px-2 py-0.5 rounded-full bg-white/5 text-platinum-300 capitalize">{p.genre}</span>
                        <span className="text-xs px-2 py-0.5 rounded-full bg-white/5 text-platinum-300 capitalize">{p.artStyle}</span>
                        {p.mode === 'quick' && <span className="text-xs px-2 py-0.5 rounded-full bg-gold-500/10 text-gold-400">Quick</span>}
                      </div>
                      <p className="text-xs text-platinum-500 mt-2">
                        {p.characters?.length || 0} character{(p.characters?.length || 0) !== 1 ? 's' : ''} &middot; {new Date(p.updatedAt).toLocaleDateString()}
                      </p>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </motion.div>
      </main>
    </div>
  );
}
