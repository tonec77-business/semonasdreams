'use client';

import { useState, useEffect, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Header } from '@/app/components/header';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Lightbulb, Plus, Trash2, Pencil, Check, X, Sparkles, Copy, ArrowLeft,
  RefreshCw, Loader2, ChevronDown, ChevronUp, Rocket, Bug, Palette,
  Settings, Zap, Star, AlertCircle,
} from 'lucide-react';

interface Idea {
  id: string;
  title: string;
  description: string | null;
  category: string;
  priority: string;
  status: string;
  aiPrompt: string | null;
  createdAt: string;
}

const CATEGORY_OPTIONS = [
  { value: 'feature', label: '✨ Feature', icon: Rocket },
  { value: 'improvement', label: '🔧 Improvement', icon: Settings },
  { value: 'bugfix', label: '🐛 Bug Fix', icon: Bug },
  { value: 'design', label: '🎨 Design', icon: Palette },
  { value: 'performance', label: '⚡ Performance', icon: Zap },
  { value: 'content', label: '📝 Content', icon: Star },
];

const PRIORITY_COLORS: Record<string, string> = {
  low: 'text-emerald-400 bg-emerald-500/15 border-emerald-500/30',
  medium: 'text-amber-400 bg-amber-500/15 border-amber-500/30',
  high: 'text-orange-400 bg-orange-500/15 border-orange-500/30',
  critical: 'text-red-400 bg-red-500/15 border-red-500/30',
};

const STATUS_COLORS: Record<string, string> = {
  idea: 'text-blue-400 bg-blue-500/15',
  planned: 'text-purple-400 bg-purple-500/15',
  'in-progress': 'text-amber-400 bg-amber-500/15',
  done: 'text-emerald-400 bg-emerald-500/15',
  shelved: 'text-white/40 bg-white/5',
};

export default function AdminIdeasPage() {
  const { data: session, status } = useSession() || {};
  const router = useRouter();
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [generatingPrompt, setGeneratingPrompt] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [copied, setCopied] = useState<string | null>(null);
  const [newIdea, setNewIdea] = useState({ title: '', description: '', category: 'feature', priority: 'medium' });
  const [filterStatus, setFilterStatus] = useState<string>('all');

  useEffect(() => {
    if (status === 'unauthenticated') router.push('/login');
    if (status === 'authenticated') {
      const role = (session?.user as { role?: string })?.role;
      if (role !== 'admin') router.push('/dashboard');
    }
  }, [status, session, router]);

  const fetchIdeas = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/ideas');
      if (res.ok) {
        const data = await res.json();
        setIdeas(data.ideas || []);
      }
    } catch (e) { console.error('Fetch ideas error:', e); }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (status === 'authenticated') fetchIdeas();
  }, [status, fetchIdeas]);

  const createIdea = async () => {
    if (!newIdea.title.trim()) return;
    setSaving(true);
    try {
      const res = await fetch('/api/admin/ideas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newIdea),
      });
      if (res.ok) {
        const data = await res.json();
        setIdeas(prev => [data.idea, ...prev]);
        setNewIdea({ title: '', description: '', category: 'feature', priority: 'medium' });
        setShowForm(false);
      }
    } catch (e) { console.error('Create idea error:', e); }
    setSaving(false);
  };

  const updateIdea = async (id: string, updates: Record<string, unknown>) => {
    try {
      const res = await fetch(`/api/admin/ideas/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });
      if (res.ok) {
        const data = await res.json();
        setIdeas(prev => prev.map(i => i.id === id ? data.idea : i));
      }
    } catch (e) { console.error('Update idea error:', e); }
  };

  const deleteIdea = async (id: string) => {
    if (!confirm('Delete this idea?')) return;
    try {
      const res = await fetch(`/api/admin/ideas/${id}`, { method: 'DELETE' });
      if (res.ok) setIdeas(prev => prev.filter(i => i.id !== id));
    } catch (e) { console.error('Delete idea error:', e); }
  };

  const generatePrompt = async (id: string) => {
    setGeneratingPrompt(id);
    try {
      const res = await fetch(`/api/admin/ideas/${id}/generate-prompt`, { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        setIdeas(prev => prev.map(i => i.id === id ? { ...i, aiPrompt: data.prompt } : i));
        setExpandedId(id);
      } else {
        alert('Failed to generate prompt. Try again.');
      }
    } catch (e) { console.error('Generate prompt error:', e); }
    setGeneratingPrompt(null);
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopied(id);
    setTimeout(() => setCopied(null), 2000);
  };

  const saveEdit = async (id: string) => {
    await updateIdea(id, { title: editTitle, description: editDescription });
    setEditingId(null);
  };

  const filtered = filterStatus === 'all' ? ideas : ideas.filter(i => i.status === filterStatus);

  if (status === 'loading') {
    return <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center"><RefreshCw className="w-8 h-8 text-gold-400 animate-spin" /></div>;
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      <Header />
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <button onClick={() => router.push('/admin/todos')} className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-white/60 hover:text-white transition-all">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex-1">
            <h1 className="text-2xl sm:text-3xl font-bold text-white font-formal flex items-center gap-3">
              <Lightbulb className="w-7 h-7 text-gold-400" />
              Site Upgrade Ideas
            </h1>
            <p className="text-sm text-white/50 mt-0.5">Capture ideas & generate AI prompts for implementation</p>
          </div>
          <button
            onClick={() => setShowForm(!showForm)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-gold-600 to-amber-600 text-sm font-semibold text-black hover:from-gold-500 hover:to-amber-500 transition-all shadow-lg shadow-gold-500/20"
          >
            <Plus className="w-4 h-4" /> New Idea
          </button>
        </div>

        {/* New Idea Form */}
        <AnimatePresence>
          {showForm && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden mb-6">
              <div className="rounded-xl border border-gold-400/30 bg-obsidian-900/80 backdrop-blur-sm p-6 space-y-4">
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <Lightbulb className="w-5 h-5 text-gold-400" /> New Upgrade Idea
                </h3>
                <div>
                  <label className="text-sm text-platinum-400 mb-1.5 block">Title *</label>
                  <input value={newIdea.title} onChange={e => setNewIdea(p => ({ ...p, title: e.target.value }))} placeholder="e.g., Add voting system for challenge winners" className="w-full bg-black/50 border border-white/20 rounded-lg px-3 py-2.5 text-white text-sm focus:border-gold-400 focus:outline-none placeholder:text-platinum-600" />
                </div>
                <div>
                  <label className="text-sm text-platinum-400 mb-1.5 block">Description</label>
                  <textarea value={newIdea.description} onChange={e => setNewIdea(p => ({ ...p, description: e.target.value }))} placeholder="Describe the idea in detail..." rows={3} className="w-full bg-black/50 border border-white/20 rounded-lg px-3 py-2.5 text-white text-sm resize-none focus:border-gold-400 focus:outline-none placeholder:text-platinum-600" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm text-platinum-400 mb-1.5 block">Category</label>
                    <select value={newIdea.category} onChange={e => setNewIdea(p => ({ ...p, category: e.target.value }))} className="w-full bg-black/50 border border-white/20 rounded-lg px-3 py-2.5 text-white text-sm focus:border-gold-400 focus:outline-none">
                      {CATEGORY_OPTIONS.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-sm text-platinum-400 mb-1.5 block">Priority</label>
                    <select value={newIdea.priority} onChange={e => setNewIdea(p => ({ ...p, priority: e.target.value }))} className="w-full bg-black/50 border border-white/20 rounded-lg px-3 py-2.5 text-white text-sm focus:border-gold-400 focus:outline-none">
                      <option value="low">🟢 Low</option>
                      <option value="medium">🟡 Medium</option>
                      <option value="high">🟠 High</option>
                      <option value="critical">🔴 Critical</option>
                    </select>
                  </div>
                </div>
                <div className="flex gap-3 pt-2">
                  <button onClick={createIdea} disabled={saving || !newIdea.title.trim()} className="px-6 py-2.5 rounded-lg bg-gold-400 text-black font-medium hover:bg-gold-300 transition-all disabled:opacity-50 flex items-center gap-2">
                    {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                    {saving ? 'Saving...' : 'Save Idea'}
                  </button>
                  <button onClick={() => setShowForm(false)} className="px-6 py-2.5 rounded-lg bg-white/10 text-white hover:bg-white/20 transition-all">Cancel</button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Filter Tabs */}
        <div className="flex items-center gap-2 mb-6 overflow-x-auto pb-2">
          {['all', 'idea', 'planned', 'in-progress', 'done', 'shelved'].map(s => (
            <button key={s} onClick={() => setFilterStatus(s)} className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all whitespace-nowrap border ${
              filterStatus === s ? 'bg-gold-400/20 text-gold-400 border-gold-400/30' : 'bg-white/5 text-platinum-400 border-white/10 hover:bg-white/10'
            }`}>
              {s === 'all' ? `All (${ideas.length})` : `${s.charAt(0).toUpperCase() + s.slice(1)} (${ideas.filter(i => i.status === s).length})`}
            </button>
          ))}
        </div>

        {/* Ideas List */}
        {loading ? (
          <div className="flex justify-center py-12"><RefreshCw className="w-6 h-6 text-gold-400 animate-spin" /></div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16">
            <Lightbulb className="w-12 h-12 text-white/20 mx-auto mb-4" />
            <p className="text-white/40 text-lg">No ideas yet</p>
            <p className="text-white/30 text-sm mt-1">Click &quot;New Idea&quot; to add your first upgrade idea</p>
          </div>
        ) : (
          <div className="space-y-3">
            <AnimatePresence mode="popLayout">
              {filtered.map((idea, idx) => (
                <motion.div key={idea.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ delay: idx * 0.03 }} layout
                  className="rounded-xl border border-white/10 bg-white/[0.03] overflow-hidden hover:border-white/20 transition-all"
                >
                  <div className="p-4 sm:p-5">
                    <div className="flex items-start gap-3">
                      <div className="flex-1 min-w-0">
                        {editingId === idea.id ? (
                          <div className="space-y-2">
                            <input value={editTitle} onChange={e => setEditTitle(e.target.value)} className="w-full bg-black/50 border border-white/20 rounded-lg px-3 py-2 text-white text-sm focus:border-gold-400 focus:outline-none" />
                            <textarea value={editDescription} onChange={e => setEditDescription(e.target.value)} rows={2} className="w-full bg-black/50 border border-white/20 rounded-lg px-3 py-2 text-white text-sm resize-none focus:border-gold-400 focus:outline-none" />
                            <div className="flex gap-2">
                              <button onClick={() => saveEdit(idea.id)} className="flex items-center gap-1 px-3 py-1 rounded-lg bg-gold-500/20 text-gold-400 text-xs"><Check className="w-3 h-3" /> Save</button>
                              <button onClick={() => setEditingId(null)} className="flex items-center gap-1 px-3 py-1 rounded-lg bg-white/5 text-white/50 text-xs"><X className="w-3 h-3" /> Cancel</button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <div className="flex items-center gap-2 flex-wrap mb-1">
                              <h3 className="font-semibold text-white">{idea.title}</h3>
                              <span className={`text-[10px] px-2 py-0.5 rounded-full border font-medium ${PRIORITY_COLORS[idea.priority] || PRIORITY_COLORS.medium}`}>{idea.priority}</span>
                              <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[idea.status] || STATUS_COLORS.idea}`}>{idea.status}</span>
                              <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/5 text-white/40">
                                {CATEGORY_OPTIONS.find(c => c.value === idea.category)?.label || idea.category}
                              </span>
                            </div>
                            {idea.description && <p className="text-sm text-white/60 leading-relaxed mt-1">{idea.description}</p>}
                          </>
                        )}
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-1 flex-shrink-0">
                        <button onClick={() => generatePrompt(idea.id)} disabled={generatingPrompt === idea.id} title="Generate AI Prompt"
                          className="p-2 rounded-lg text-purple-400 hover:bg-purple-500/10 transition-all disabled:opacity-50">
                          {generatingPrompt === idea.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                        </button>
                        <button onClick={() => { setEditingId(idea.id); setEditTitle(idea.title); setEditDescription(idea.description || ''); }} title="Edit"
                          className="p-2 rounded-lg text-white/40 hover:text-blue-400 hover:bg-white/5 transition-all">
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button onClick={() => deleteIdea(idea.id)} title="Delete"
                          className="p-2 rounded-lg text-white/40 hover:text-red-400 hover:bg-white/5 transition-all">
                          <Trash2 className="w-4 h-4" />
                        </button>
                        {idea.aiPrompt && (
                          <button onClick={() => setExpandedId(expandedId === idea.id ? null : idea.id)} title="Toggle prompt"
                            className="p-2 rounded-lg text-white/40 hover:text-gold-400 hover:bg-white/5 transition-all">
                            {expandedId === idea.id ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Status selector */}
                    <div className="flex items-center gap-2 mt-3">
                      <span className="text-[10px] text-white/30">Status:</span>
                      {['idea', 'planned', 'in-progress', 'done', 'shelved'].map(s => (
                        <button key={s} onClick={() => updateIdea(idea.id, { status: s })}
                          className={`text-[10px] px-2 py-0.5 rounded-full transition-all ${
                            idea.status === s ? STATUS_COLORS[s] + ' font-medium' : 'text-white/20 hover:text-white/40 bg-white/[0.02] hover:bg-white/5'
                          }`}>
                          {s}
                        </button>
                      ))}
                      <span className="text-[10px] text-white/20 ml-auto">{new Date(idea.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>

                  {/* AI Prompt Expandable */}
                  <AnimatePresence>
                    {expandedId === idea.id && idea.aiPrompt && (
                      <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                        <div className="border-t border-white/10 p-4 sm:p-5 bg-purple-500/[0.03]">
                          <div className="flex items-center justify-between mb-3">
                            <h4 className="text-sm font-medium text-purple-400 flex items-center gap-2">
                              <Sparkles className="w-4 h-4" /> AI-Generated Prompt
                            </h4>
                            <div className="flex items-center gap-2">
                              <button onClick={() => copyToClipboard(idea.aiPrompt!, idea.id)}
                                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gold-500/15 text-gold-400 border border-gold-500/25 text-xs font-medium hover:bg-gold-500/25 transition-all">
                                {copied === idea.id ? <><Check className="w-3 h-3" /> Copied!</> : <><Copy className="w-3 h-3" /> Copy Prompt</>}
                              </button>
                              <button onClick={() => generatePrompt(idea.id)} disabled={generatingPrompt === idea.id}
                                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-purple-500/15 text-purple-400 border border-purple-500/25 text-xs font-medium hover:bg-purple-500/25 transition-all disabled:opacity-50">
                                {generatingPrompt === idea.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />} Regenerate
                              </button>
                            </div>
                          </div>
                          <div className="bg-black/40 border border-white/10 rounded-lg p-4 max-h-[400px] overflow-y-auto">
                            <pre className="text-sm text-white/70 whitespace-pre-wrap leading-relaxed font-mono">{idea.aiPrompt}</pre>
                          </div>
                          <p className="text-[10px] text-white/30 mt-2 flex items-center gap-1">
                            <AlertCircle className="w-3 h-3" /> Copy this prompt and paste it into a new conversation to implement the feature
                          </p>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </main>
    </div>
  );
}
