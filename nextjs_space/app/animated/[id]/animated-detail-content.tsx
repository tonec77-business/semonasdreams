"use client";
import { useSession } from 'next-auth/react';
import { useRouter, useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Header } from '../../components/header';
import { CloudBackground } from '../../components/cloud-background';
import { HummingbirdBackground } from '../../components/hummingbird-bg';
import Image from 'next/image';
import { motion } from 'framer-motion';
import {
  ArrowLeft, Wand2, User, Loader2, Film, Palette, BookOpen,
  MapPin, Clock, Sparkles, RefreshCw, Trash2, Plus, ChevronDown, ChevronUp, Clapperboard
} from 'lucide-react';

interface Scene { title: string; description: string; narration: string; imageUrl?: string; }
interface AnimChar {
  id: string; name: string; role: string; appearance?: string; outfit?: string;
  age?: string; personality?: string; backstory?: string; portraitUrl?: string;
}
interface AnimProject {
  id: string; title: string; genre: string; status: string; mode: string;
  plotSummary?: string; setting?: string; timePeriod?: string; mood?: string;
  targetAudience?: string; artStyle: string; colorPalette?: string;
  coverImageUrl?: string; storyText?: string; sceneData?: string;
  videoUrl?: string; thumbnailUrl?: string;
  characters: AnimChar[];
  createdAt: string; updatedAt: string;
}

export function AnimatedDetailContent() {
  const { data: session, status: authStatus } = useSession() || {};
  const router = useRouter();
  const params = useParams();
  const projectId = params.id as string;

  const [project, setProject] = useState<AnimProject | null>(null);
  const [loading, setLoading] = useState(true);
  const [regenerating, setRegenerating] = useState(false);
  const [storyExpanded, setStoryExpanded] = useState(false);
  const [charExpanded, setCharExpanded] = useState(true);

  // New character form
  const [showCharForm, setShowCharForm] = useState(false);
  const [newChar, setNewChar] = useState({ name: '', role: 'main', appearance: '', personality: '' });
  const [addingChar, setAddingChar] = useState(false);
  const [converting, setConverting] = useState(false);

  useEffect(() => {
    if (authStatus === 'unauthenticated') router.replace('/login');
  }, [authStatus, router]);

  const fetchProject = () => {
    fetch(`/api/animated/${projectId}`).then(r => r.json()).then(d => {
      if (d.error) { router.replace('/animated'); return; }
      setProject(d);
      setLoading(false);
    }).catch(() => { setLoading(false); router.replace('/animated'); });
  };

  useEffect(() => { if (projectId) fetchProject(); }, [projectId]); // eslint-disable-line

  const handleRegenerate = async () => {
    if (!confirm('Regenerate this story? This will overwrite the current content.')) return;
    setRegenerating(true);
    try {
      const res = await fetch(`/api/animated/${projectId}/generate`, { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        setProject(data);
      } else {
        const errData = await res.json().catch(() => ({}));
        alert(errData?.error || 'Regeneration failed. Please try again.');
      }
    } catch (e) { alert('Error: ' + (e instanceof Error ? e.message : 'Please try again.')); }
    setRegenerating(false);
  };

  const handleConvertToMovie = async () => {
    if (!confirm('Convert this animated story into a cinematic movie project? This will create a new movie project you can customize and generate.')) return;
    setConverting(true);
    try {
      const res = await fetch(`/api/animated/${projectId}/convert-to-movie`, { method: 'POST' });
      const data = await res.json();
      if (res.ok && data.projectId) {
        router.push(`/projects/${data.projectId}`);
      } else {
        alert(data?.error || 'Failed to convert. Please try again.');
      }
    } catch (e) { alert('Error: ' + (e instanceof Error ? e.message : 'Please try again.')); }
    setConverting(false);
  };

  const handleAddCharacter = async () => {
    if (!newChar.name.trim()) return;
    setAddingChar(true);
    try {
      const res = await fetch(`/api/animated/${projectId}/characters`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newChar),
      });
      if (res.ok) {
        setNewChar({ name: '', role: 'main', appearance: '', personality: '' });
        setShowCharForm(false);
        fetchProject();
      }
    } catch { /* ignore */ }
    setAddingChar(false);
  };

  const handleDeleteChar = async (charId: string) => {
    if (!confirm('Remove this character?')) return;
    await fetch(`/api/animated/${projectId}/characters?charId=${charId}`, { method: 'DELETE' });
    fetchProject();
  };

  if (authStatus === 'loading' || loading) {
    return <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center"><Loader2 className="w-8 h-8 text-gold-400 animate-spin" /></div>;
  }

  if (regenerating) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <motion.div className="text-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <Wand2 className="w-16 h-16 text-gold-400 mx-auto mb-4 animate-pulse" />
          <h2 className="text-2xl font-formal font-bold text-white mb-2">Regenerating Story</h2>
          <p className="text-platinum-400">Creating new content with AI...</p>
        </motion.div>
      </div>
    );
  }

  if (!project) return null;

  let scenes: Scene[] = [];
  try { scenes = project.sceneData ? JSON.parse(project.sceneData) : []; } catch { scenes = []; }

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white relative">
      <CloudBackground />
      <HummingbirdBackground />
      <Header />
      <main className="max-w-5xl mx-auto px-4 pt-24 pb-16 relative z-10">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <button onClick={() => router.push('/animated')} className="flex items-center gap-2 text-sm text-platinum-400 hover:text-white mb-6 transition-colors">
            <ArrowLeft className="w-4 h-4" /> All Animated Projects
          </button>

          {/* Hero / Cover */}
          <div className="relative rounded-2xl overflow-hidden mb-8">
            <div className="relative aspect-[21/9] bg-gradient-to-br from-[#1a1a2e] to-[#0a0a0a]">
              {project.coverImageUrl ? (
                <Image src={project.coverImageUrl} alt={project.title} fill className="object-cover opacity-80" sizes="1000px" />
              ) : (
                <div className="w-full h-full flex items-center justify-center"><Film className="w-20 h-20 text-white/5" /></div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0a] via-transparent to-transparent" />
              <div className="absolute bottom-6 left-6 right-6">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xs px-2 py-0.5 rounded-full bg-gold-500/20 text-gold-400 capitalize">{project.genre}</span>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-white/10 text-platinum-300 capitalize">{project.artStyle}</span>
                  {project.mode === 'quick' && <span className="text-xs px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300">Quick Generated</span>}
                  <span className={`text-xs px-2 py-0.5 rounded-full ${
                    project.status === 'completed' ? 'bg-green-500/20 text-green-400' :
                    project.status === 'generating' ? 'bg-gold-500/20 text-gold-400' :
                    'bg-gray-500/20 text-gray-400'
                  } capitalize`}>{project.status}</span>
                </div>
                <h1 className="text-3xl md:text-4xl font-formal font-bold text-white drop-shadow-lg">{project.title}</h1>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-3 mb-8 flex-wrap">
            {project.status === 'completed' && (
              <button
                onClick={handleConvertToMovie}
                disabled={converting}
                className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-gradient-to-r from-gold-600 to-amber-600 text-sm font-semibold text-black hover:from-gold-500 hover:to-amber-500 transition-all shadow-lg shadow-gold-500/20 disabled:opacity-50"
              >
                {converting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Clapperboard className="w-4 h-4" />}
                {converting ? 'Converting...' : 'Convert to Movie'}
              </button>
            )}
            <button
              onClick={handleRegenerate}
              className="flex items-center gap-2 px-4 py-2 rounded-lg border border-white/10 text-sm text-platinum-300 hover:text-white hover:border-gold-500/50 transition-all"
            >
              <RefreshCw className="w-4 h-4" /> Regenerate
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Main content */}
            <div className="lg:col-span-2 space-y-6">
              {/* Story */}
              {project.storyText && (
                <div className="bg-[#111] border border-white/5 rounded-xl p-6">
                  <button onClick={() => setStoryExpanded(!storyExpanded)} className="w-full flex items-center justify-between">
                    <h3 className="text-lg font-semibold flex items-center gap-2"><BookOpen className="w-5 h-5 text-gold-400" /> Story</h3>
                    {storyExpanded ? <ChevronUp className="w-4 h-4 text-platinum-400" /> : <ChevronDown className="w-4 h-4 text-platinum-400" />}
                  </button>
                  {storyExpanded && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} className="mt-4">
                      <div className="prose prose-invert prose-sm max-w-none text-platinum-300 whitespace-pre-wrap">
                        {project.storyText}
                      </div>
                    </motion.div>
                  )}
                </div>
              )}

              {/* Scenes */}
              {scenes.length > 0 && (
                <div>
                  <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                    <Film className="w-5 h-5 text-gold-400" /> Scenes ({scenes.length})
                  </h3>
                  <div className="space-y-4">
                    {scenes.map((scene, idx) => (
                      <motion.div
                        key={idx}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.1 }}
                        className="bg-[#111] border border-white/5 rounded-xl overflow-hidden"
                      >
                        <div className="flex flex-col md:flex-row">
                          {scene.imageUrl && (
                            <div className="relative w-full md:w-64 aspect-video md:aspect-square flex-shrink-0">
                              <Image src={scene.imageUrl} alt={scene.title} fill className="object-cover" sizes="300px" />
                            </div>
                          )}
                          <div className="p-5 flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <span className="text-xs font-medium text-gold-400">Scene {idx + 1}</span>
                              <span className="text-xs text-platinum-500">—</span>
                              <span className="text-sm font-medium text-white">{scene.title}</span>
                            </div>
                            <p className="text-sm text-platinum-300 mb-3">{scene.description}</p>
                            {scene.narration && (
                              <div className="bg-black/20 rounded-lg p-3">
                                <p className="text-xs text-platinum-500 mb-1">Narration</p>
                                <p className="text-sm text-platinum-400 italic">&ldquo;{scene.narration}&rdquo;</p>
                              </div>
                            )}
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Project info */}
              <div className="bg-[#111] border border-white/5 rounded-xl p-5">
                <h4 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-gold-400" /> Project Details
                </h4>
                <div className="space-y-2 text-sm">
                  {project.setting && <div className="flex items-center gap-2"><MapPin className="w-3.5 h-3.5 text-platinum-500" /><span className="text-platinum-300">{project.setting}</span></div>}
                  {project.timePeriod && <div className="flex items-center gap-2"><Clock className="w-3.5 h-3.5 text-platinum-500" /><span className="text-platinum-300">{project.timePeriod}</span></div>}
                  {project.mood && <div className="flex items-center gap-2"><Palette className="w-3.5 h-3.5 text-platinum-500" /><span className="text-platinum-300 capitalize">{project.mood}</span></div>}
                  {project.targetAudience && <div className="flex items-center gap-2"><User className="w-3.5 h-3.5 text-platinum-500" /><span className="text-platinum-300 capitalize">{project.targetAudience}</span></div>}
                  {project.colorPalette && <div className="flex items-center gap-2"><Palette className="w-3.5 h-3.5 text-platinum-500" /><span className="text-platinum-300 capitalize">{project.colorPalette} palette</span></div>}
                  <div className="pt-2 border-t border-white/5 text-xs text-platinum-500">
                    Created {new Date(project.createdAt).toLocaleDateString()}
                  </div>
                </div>
              </div>

              {/* Characters */}
              <div className="bg-[#111] border border-white/5 rounded-xl p-5">
                <button onClick={() => setCharExpanded(!charExpanded)} className="w-full flex items-center justify-between">
                  <h4 className="text-sm font-semibold text-white flex items-center gap-2">
                    <User className="w-4 h-4 text-gold-400" /> Characters ({project.characters.length})
                  </h4>
                  {charExpanded ? <ChevronUp className="w-4 h-4 text-platinum-400" /> : <ChevronDown className="w-4 h-4 text-platinum-400" />}
                </button>
                {charExpanded && (
                  <div className="mt-3 space-y-3">
                    {project.characters.map(c => (
                      <div key={c.id} className="bg-black/20 rounded-lg p-3 group">
                        <div className="flex items-center justify-between">
                          <div>
                            <span className="text-sm font-medium text-white">{c.name}</span>
                            <span className="text-xs text-platinum-500 ml-2 capitalize">({c.role})</span>
                          </div>
                          <button onClick={() => handleDeleteChar(c.id)} className="opacity-0 group-hover:opacity-100 text-red-400 hover:text-red-300 transition-all">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        {c.appearance && <p className="text-xs text-platinum-400 mt-1">{c.appearance}</p>}
                        {c.personality && <p className="text-xs text-platinum-500 mt-0.5 italic">{c.personality}</p>}
                      </div>
                    ))}

                    {/* Add character form */}
                    {showCharForm ? (
                      <div className="bg-black/30 rounded-lg p-3 space-y-2">
                        <input value={newChar.name} onChange={e => setNewChar({ ...newChar, name: e.target.value })} placeholder="Character name" className="w-full bg-black/30 border border-white/5 rounded px-3 py-1.5 text-sm text-white placeholder-platinum-600 focus:outline-none focus:border-gold-500/50" />
                        <select value={newChar.role} onChange={e => setNewChar({ ...newChar, role: e.target.value })} className="w-full bg-black/30 border border-white/5 rounded px-3 py-1.5 text-sm text-white focus:outline-none">
                          <option value="main">Main Character</option>
                          <option value="supporting">Supporting</option>
                          <option value="antagonist">Antagonist</option>
                        </select>
                        <input value={newChar.appearance} onChange={e => setNewChar({ ...newChar, appearance: e.target.value })} placeholder="Appearance" className="w-full bg-black/30 border border-white/5 rounded px-3 py-1.5 text-sm text-white placeholder-platinum-600 focus:outline-none focus:border-gold-500/50" />
                        <input value={newChar.personality} onChange={e => setNewChar({ ...newChar, personality: e.target.value })} placeholder="Personality" className="w-full bg-black/30 border border-white/5 rounded px-3 py-1.5 text-sm text-white placeholder-platinum-600 focus:outline-none focus:border-gold-500/50" />
                        <div className="flex gap-2">
                          <button onClick={handleAddCharacter} disabled={addingChar} className="px-3 py-1 rounded bg-gold-500/20 text-gold-400 text-xs hover:bg-gold-500/30">
                            {addingChar ? 'Adding...' : 'Add'}
                          </button>
                          <button onClick={() => setShowCharForm(false)} className="px-3 py-1 rounded text-platinum-500 text-xs hover:text-white">Cancel</button>
                        </div>
                      </div>
                    ) : (
                      <button onClick={() => setShowCharForm(true)} className="flex items-center gap-1 text-xs text-gold-400 hover:text-gold-300">
                        <Plus className="w-3.5 h-3.5" /> Add Character
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

        </motion.div>
      </main>
    </div>
  );
}
