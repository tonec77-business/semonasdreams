"use client";

import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useCallback } from 'react';
import { Header } from '../../components/header';
import { ArrowLeft, Plus, Search, Send, MessageCircle, UserCheck, X, ChevronDown, Users, Target, TrendingUp, Clock, Filter, Edit2, Trash2, ExternalLink, Copy, Instagram, Linkedin, Sparkles, Wand2, Loader2, CheckCircle, PlusCircle } from 'lucide-react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';

interface Contact {
  id: string;
  name: string;
  handle: string;
  platform: string;
  audienceType: string;
  followerCount: number | null;
  status: string;
  messageType: string | null;
  messageSent: string | null;
  notes: string | null;
  sentAt: string | null;
  followUpAt: string | null;
  repliedAt: string | null;
  convertedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

interface Stats {
  total: number;
  sent: number;
  replied: number;
  converted: number;
  followUp: number;
  noResponse: number;
}

const STATUS_OPTIONS = [
  { value: 'identified', label: 'Identified', color: 'bg-gray-500/20 text-gray-400', icon: '🔍' },
  { value: 'sent', label: 'Message Sent', color: 'bg-blue-500/20 text-blue-400', icon: '📨' },
  { value: 'follow_up', label: 'Follow Up', color: 'bg-amber-500/20 text-amber-400', icon: '⏰' },
  { value: 'replied', label: 'Replied', color: 'bg-green-500/20 text-green-400', icon: '💬' },
  { value: 'converted', label: 'Converted', color: 'bg-purple-500/20 text-purple-400', icon: '🎉' },
  { value: 'no_response', label: 'No Response', color: 'bg-red-500/20 text-red-400', icon: '😶' },
  { value: 'declined', label: 'Declined', color: 'bg-red-500/20 text-red-300', icon: '❌' },
];

const PLATFORM_OPTIONS = [
  { value: 'instagram', label: 'Instagram', icon: <Instagram className="w-3.5 h-3.5" /> },
  { value: 'threads', label: 'Threads', icon: <span className="text-xs font-bold">@</span> },
  { value: 'linkedin', label: 'LinkedIn', icon: <Linkedin className="w-3.5 h-3.5" /> },
  { value: 'twitter', label: 'X/Twitter', icon: <span className="text-xs font-bold">𝕏</span> },
  { value: 'email', label: 'Email', icon: <Send className="w-3.5 h-3.5" /> },
];

const AUDIENCE_OPTIONS = [
  { value: 'author', label: '✍️ Author' },
  { value: 'book_lover', label: '📚 Book Lover' },
  { value: 'bookstagrammer', label: '📸 Bookstagrammer' },
  { value: 'publisher', label: '🏢 Publisher' },
  { value: 'influencer', label: '⭐ Influencer' },
  { value: 'educator', label: '🎓 Educator' },
  { value: 'other', label: '👤 Other' },
];

const MESSAGE_TEMPLATES = [
  { value: 'author_pitch', label: 'Author Pitch' },
  { value: 'book_lover_dm', label: 'Book Lover DM' },
  { value: 'classic_lit_fan', label: 'Classic Lit Fan' },
  { value: 'fantasy_reader', label: 'Fantasy/Sci-Fi Reader' },
  { value: 'romance_reader', label: 'Romance Reader' },
  { value: 'custom', label: 'Custom Message' },
];

export default function OutreachPage() {
  const { data: session, status } = useSession() || {};
  const router = useRouter();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [stats, setStats] = useState<Stats>({ total: 0, sent: 0, replied: 0, converted: 0, followUp: 0, noResponse: 0 });
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterPlatform, setFilterPlatform] = useState('all');
  const [filterAudience, setFilterAudience] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  // AI Suggest state
  const [showSuggest, setShowSuggest] = useState(false);
  const [suggestAudience, setSuggestAudience] = useState('bookstagrammer');
  const [suggestPlatform, setSuggestPlatform] = useState('instagram');
  const [suggestLoading, setSuggestLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<Array<{ name: string; handle: string; followerCount: number; notes: string; audienceType: string; added?: boolean }>>([]);

  // Draft message state
  const [draftingId, setDraftingId] = useState<string | null>(null);
  const [draftMessage, setDraftMessage] = useState('');
  const [draftLoading, setDraftLoading] = useState(false);

  // Form state
  const [formName, setFormName] = useState('');
  const [formHandle, setFormHandle] = useState('');
  const [formPlatform, setFormPlatform] = useState('instagram');
  const [formAudience, setFormAudience] = useState('book_lover');
  const [formFollowers, setFormFollowers] = useState('');
  const [formNotes, setFormNotes] = useState('');
  const [formMessageType, setFormMessageType] = useState('');
  const [formMessageSent, setFormMessageSent] = useState('');
  const [formStatus, setFormStatus] = useState('identified');

  const fetchContacts = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (filterStatus !== 'all') params.set('status', filterStatus);
      if (filterPlatform !== 'all') params.set('platform', filterPlatform);
      if (filterAudience !== 'all') params.set('audienceType', filterAudience);
      const res = await fetch(`/api/admin/outreach?${params}`);
      if (res.ok) {
        const data = await res.json();
        setContacts(data.contacts);
        setStats(data.stats);
      }
    } catch (e) { console.error(e); }
    setLoading(false);
  }, [filterStatus, filterPlatform, filterAudience]);

  useEffect(() => {
    if (status === 'authenticated') fetchContacts();
  }, [status, fetchContacts]);

  const resetForm = () => {
    setFormName(''); setFormHandle(''); setFormPlatform('instagram'); setFormAudience('book_lover');
    setFormFollowers(''); setFormNotes(''); setFormMessageType(''); setFormMessageSent(''); setFormStatus('identified');
    setEditingId(null);
  };

  const handleSubmit = async () => {
    if (!formName.trim() || !formHandle.trim()) return;
    const payload: Record<string, unknown> = {
      name: formName, handle: formHandle, platform: formPlatform, audienceType: formAudience,
      followerCount: formFollowers || null, notes: formNotes || null,
      messageType: formMessageType || null, messageSent: formMessageSent || null,
    };

    if (editingId) {
      payload.id = editingId;
      payload.status = formStatus;
      await fetch('/api/admin/outreach', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    } else {
      await fetch('/api/admin/outreach', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    }
    resetForm();
    setShowAddForm(false);
    fetchContacts();
  };

  const updateStatus = async (id: string, newStatus: string) => {
    await fetch('/api/admin/outreach', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, status: newStatus }) });
    fetchContacts();
  };

  const deleteContact = async (id: string) => {
    if (!confirm('Delete this contact?')) return;
    await fetch(`/api/admin/outreach?id=${id}`, { method: 'DELETE' });
    fetchContacts();
  };

  const startEdit = (c: Contact) => {
    setFormName(c.name); setFormHandle(c.handle); setFormPlatform(c.platform); setFormAudience(c.audienceType);
    setFormFollowers(c.followerCount?.toString() || ''); setFormNotes(c.notes || '');
    setFormMessageType(c.messageType || ''); setFormMessageSent(c.messageSent || ''); setFormStatus(c.status);
    setEditingId(c.id); setShowAddForm(true);
  };

  // AI: Suggest targets
  const handleSuggestTargets = async () => {
    setSuggestLoading(true);
    setSuggestions([]);
    try {
      const res = await fetch('/api/admin/outreach/suggest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ audienceType: suggestAudience, platform: suggestPlatform, count: 5 }),
      });
      if (res.ok) {
        const data = await res.json();
        setSuggestions(data.suggestions || []);
      }
    } catch (e) { console.error(e); }
    setSuggestLoading(false);
  };

  // AI: Add suggested target to contacts
  const addSuggestion = async (suggestion: typeof suggestions[0], index: number) => {
    await fetch('/api/admin/outreach', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: suggestion.name,
        handle: suggestion.handle,
        platform: suggestPlatform,
        audienceType: suggestion.audienceType,
        followerCount: suggestion.followerCount,
        notes: suggestion.notes,
      }),
    });
    setSuggestions(prev => prev.map((s, i) => i === index ? { ...s, added: true } : s));
    fetchContacts();
  };

  // AI: Draft message for a contact
  const handleDraftMessage = async (contact: Contact) => {
    setDraftingId(contact.id);
    setDraftMessage('');
    setDraftLoading(true);
    try {
      const res = await fetch('/api/admin/outreach/draft-message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: contact.name,
          handle: contact.handle,
          platform: contact.platform,
          audienceType: contact.audienceType,
          notes: contact.notes,
          messageType: contact.messageType || 'custom',
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setDraftMessage(data.message || '');
      }
    } catch (e) { console.error(e); }
    setDraftLoading(false);
  };

  // Save drafted message to contact
  const saveDraftToContact = async (contactId: string) => {
    await fetch('/api/admin/outreach', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: contactId, messageSent: draftMessage, status: 'sent' }),
    });
    setDraftingId(null);
    setDraftMessage('');
    fetchContacts();
  };

  const getStatusInfo = (s: string) => STATUS_OPTIONS.find(o => o.value === s) || STATUS_OPTIONS[0];
  const getPlatformInfo = (p: string) => PLATFORM_OPTIONS.find(o => o.value === p) || PLATFORM_OPTIONS[0];

  const filtered = contacts.filter(c => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return c.name.toLowerCase().includes(q) || c.handle.toLowerCase().includes(q) || (c.notes?.toLowerCase().includes(q));
  });

  const conversionRate = stats.total > 0 ? ((stats.converted / stats.total) * 100).toFixed(1) : '0';
  const replyRate = stats.sent > 0 ? (((stats.replied + stats.converted) / stats.sent) * 100).toFixed(1) : '0';

  if (status === 'loading') return <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center"><div className="w-8 h-8 border-2 border-gold-400 border-t-transparent rounded-full animate-spin" /></div>;

  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      <Header />
      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <Link href="/admin/social" className="text-platinum-500 hover:text-gold-400 transition-colors">
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <h1 className="text-2xl font-bold text-white flex items-center gap-2">🎯 Outreach Tracker</h1>
              <p className="text-sm text-platinum-500 mt-1">Track DMs, follow-ups & conversions</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowSuggest(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-purple-600/20 border border-purple-500/30 text-purple-300 font-semibold text-sm hover:bg-purple-600/30 transition-all"
            >
              <Sparkles className="w-4 h-4" /> AI Suggest
            </button>
            <button
              onClick={() => { resetForm(); setShowAddForm(true); }}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-gold-500 to-amber-500 text-black font-semibold text-sm hover:from-gold-400 hover:to-amber-400 transition-all"
            >
              <Plus className="w-4 h-4" /> Add Contact
            </button>
          </div>
        </div>

        {/* Pipeline Funnel */}
        <div className="bg-[#111] border border-white/5 rounded-2xl p-5 mb-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-platinum-400 uppercase tracking-wider">Pipeline Funnel</h2>
            <div className="flex items-center gap-4 text-xs text-platinum-500">
              <span>Reply Rate: <span className="text-gold-400 font-bold">{replyRate}%</span></span>
              <span>Conversion: <span className="text-purple-400 font-bold">{conversionRate}%</span></span>
            </div>
          </div>
          <div className="flex items-end gap-1.5 h-24">
            {[
              { label: 'Identified', value: stats.total - stats.sent - stats.followUp - stats.replied - stats.converted - stats.noResponse, color: 'bg-gray-500' },
              { label: 'Sent', value: stats.sent, color: 'bg-blue-500' },
              { label: 'Follow Up', value: stats.followUp, color: 'bg-amber-500' },
              { label: 'Replied', value: stats.replied, color: 'bg-green-500' },
              { label: 'Converted', value: stats.converted, color: 'bg-purple-500' },
              { label: 'No Response', value: stats.noResponse, color: 'bg-red-500/60' },
            ].map((stage, i) => {
              const maxVal = Math.max(stats.total, 1);
              const height = Math.max(((typeof stage.value === 'number' ? stage.value : 0) / maxVal) * 100, 4);
              return (
                <div key={i} className="flex-1 flex flex-col items-center gap-1">
                  <span className="text-xs font-bold text-white">{typeof stage.value === 'number' ? stage.value : 0}</span>
                  <div className={`w-full rounded-t-lg ${stage.color} transition-all duration-500`} style={{ height: `${height}%`, minHeight: '4px' }} />
                  <span className="text-[10px] text-platinum-600 truncate max-w-full">{stage.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mb-8">
          {[
            { label: 'Total', value: stats.total, icon: <Users className="w-4 h-4" />, color: 'text-white' },
            { label: 'Sent', value: stats.sent, icon: <Send className="w-4 h-4" />, color: 'text-blue-400' },
            { label: 'Follow Up', value: stats.followUp, icon: <Clock className="w-4 h-4" />, color: 'text-amber-400' },
            { label: 'Replied', value: stats.replied, icon: <MessageCircle className="w-4 h-4" />, color: 'text-green-400' },
            { label: 'Converted', value: stats.converted, icon: <UserCheck className="w-4 h-4" />, color: 'text-purple-400' },
            { label: 'Reply Rate', value: `${replyRate}%`, icon: <TrendingUp className="w-4 h-4" />, color: 'text-gold-400' },
          ].map((stat, i) => (
            <div key={i} className="bg-[#111] border border-white/5 rounded-xl p-4">
              <div className={`flex items-center gap-2 text-xs ${stat.color} mb-1`}>{stat.icon} {stat.label}</div>
              <div className="text-2xl font-bold text-white">{stat.value}</div>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3 mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-platinum-600" />
            <input
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search name or handle..."
              className="pl-9 pr-4 py-2 bg-[#111] border border-white/10 rounded-xl text-sm text-white placeholder:text-platinum-600 focus:outline-none focus:border-gold-500/50 w-64"
            />
          </div>
          <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="px-3 py-2 bg-[#111] border border-white/10 rounded-xl text-sm text-platinum-400 focus:outline-none focus:border-gold-500/50">
            <option value="all">All Status</option>
            {STATUS_OPTIONS.map(s => <option key={s.value} value={s.value}>{s.icon} {s.label}</option>)}
          </select>
          <select value={filterPlatform} onChange={e => setFilterPlatform(e.target.value)} className="px-3 py-2 bg-[#111] border border-white/10 rounded-xl text-sm text-platinum-400 focus:outline-none focus:border-gold-500/50">
            <option value="all">All Platforms</option>
            {PLATFORM_OPTIONS.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
          </select>
          <select value={filterAudience} onChange={e => setFilterAudience(e.target.value)} className="px-3 py-2 bg-[#111] border border-white/10 rounded-xl text-sm text-platinum-400 focus:outline-none focus:border-gold-500/50">
            <option value="all">All Types</option>
            {AUDIENCE_OPTIONS.map(a => <option key={a.value} value={a.value}>{a.label}</option>)}
          </select>
        </div>

        {/* Add/Edit Form Modal */}
        <AnimatePresence>
          {showAddForm && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4" onClick={() => { setShowAddForm(false); resetForm(); }}>
              <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} onClick={e => e.stopPropagation()} className="bg-[#111] border border-white/10 rounded-2xl p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-lg font-bold text-white">{editingId ? '✏️ Edit Contact' : '➕ New Contact'}</h2>
                  <button onClick={() => { setShowAddForm(false); resetForm(); }} className="text-platinum-500 hover:text-white"><X className="w-5 h-5" /></button>
                </div>

                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs text-platinum-500 mb-1 block">Name *</label>
                      <input value={formName} onChange={e => setFormName(e.target.value)} placeholder="Sarah Armstrong" className="w-full px-3 py-2 bg-[#0a0a0a] border border-white/10 rounded-lg text-sm text-white placeholder:text-platinum-600 focus:outline-none focus:border-gold-500/50" />
                    </div>
                    <div>
                      <label className="text-xs text-platinum-500 mb-1 block">Handle *</label>
                      <input value={formHandle} onChange={e => setFormHandle(e.target.value)} placeholder="@saraharmstrongwriter" className="w-full px-3 py-2 bg-[#0a0a0a] border border-white/10 rounded-lg text-sm text-white placeholder:text-platinum-600 focus:outline-none focus:border-gold-500/50" />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="text-xs text-platinum-500 mb-1 block">Platform</label>
                      <select value={formPlatform} onChange={e => setFormPlatform(e.target.value)} className="w-full px-3 py-2 bg-[#0a0a0a] border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:border-gold-500/50">
                        {PLATFORM_OPTIONS.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs text-platinum-500 mb-1 block">Audience Type</label>
                      <select value={formAudience} onChange={e => setFormAudience(e.target.value)} className="w-full px-3 py-2 bg-[#0a0a0a] border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:border-gold-500/50">
                        {AUDIENCE_OPTIONS.map(a => <option key={a.value} value={a.value}>{a.label}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs text-platinum-500 mb-1 block">Followers</label>
                      <input value={formFollowers} onChange={e => setFormFollowers(e.target.value)} placeholder="656" type="number" className="w-full px-3 py-2 bg-[#0a0a0a] border border-white/10 rounded-lg text-sm text-white placeholder:text-platinum-600 focus:outline-none focus:border-gold-500/50" />
                    </div>
                  </div>

                  {editingId && (
                    <div>
                      <label className="text-xs text-platinum-500 mb-1 block">Status</label>
                      <select value={formStatus} onChange={e => setFormStatus(e.target.value)} className="w-full px-3 py-2 bg-[#0a0a0a] border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:border-gold-500/50">
                        {STATUS_OPTIONS.map(s => <option key={s.value} value={s.value}>{s.icon} {s.label}</option>)}
                      </select>
                    </div>
                  )}

                  <div>
                    <label className="text-xs text-platinum-500 mb-1 block">Message Template</label>
                    <select value={formMessageType} onChange={e => setFormMessageType(e.target.value)} className="w-full px-3 py-2 bg-[#0a0a0a] border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:border-gold-500/50">
                      <option value="">None — just tracking</option>
                      {MESSAGE_TEMPLATES.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
                    </select>
                  </div>

                  <div>
                    <label className="text-xs text-platinum-500 mb-1 block">Message Sent</label>
                    <textarea value={formMessageSent} onChange={e => setFormMessageSent(e.target.value)} placeholder="Paste the actual message you sent..." rows={3} className="w-full px-3 py-2 bg-[#0a0a0a] border border-white/10 rounded-lg text-sm text-white placeholder:text-platinum-600 focus:outline-none focus:border-gold-500/50 resize-none" />
                  </div>

                  <div>
                    <label className="text-xs text-platinum-500 mb-1 block">Notes</label>
                    <textarea value={formNotes} onChange={e => setFormNotes(e.target.value)} placeholder="Kids author, Bundjalung country, uses Pomodoro..." rows={2} className="w-full px-3 py-2 bg-[#0a0a0a] border border-white/10 rounded-lg text-sm text-white placeholder:text-platinum-600 focus:outline-none focus:border-gold-500/50 resize-none" />
                  </div>

                  <button onClick={handleSubmit} disabled={!formName.trim() || !formHandle.trim()} className="w-full py-3 rounded-xl bg-gradient-to-r from-gold-500 to-amber-500 text-black font-semibold text-sm hover:from-gold-400 hover:to-amber-400 transition-all disabled:opacity-50 disabled:cursor-not-allowed">
                    {editingId ? 'Update Contact' : 'Add Contact'}
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* AI Suggest Targets Modal */}
        <AnimatePresence>
          {showSuggest && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4" onClick={() => setShowSuggest(false)}>
              <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} onClick={e => e.stopPropagation()} className="bg-[#111] border border-purple-500/20 rounded-2xl p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-lg font-bold text-white flex items-center gap-2"><Sparkles className="w-5 h-5 text-purple-400" /> AI Suggest Targets</h2>
                  <button onClick={() => setShowSuggest(false)} className="text-platinum-500 hover:text-white"><X className="w-5 h-5" /></button>
                </div>

                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs text-platinum-500 mb-1 block">Audience Type</label>
                      <select value={suggestAudience} onChange={e => setSuggestAudience(e.target.value)} className="w-full px-3 py-2 bg-[#0a0a0a] border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:border-purple-500/50">
                        {AUDIENCE_OPTIONS.map(a => <option key={a.value} value={a.value}>{a.label}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs text-platinum-500 mb-1 block">Platform</label>
                      <select value={suggestPlatform} onChange={e => setSuggestPlatform(e.target.value)} className="w-full px-3 py-2 bg-[#0a0a0a] border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:border-purple-500/50">
                        {PLATFORM_OPTIONS.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
                      </select>
                    </div>
                  </div>

                  <button onClick={handleSuggestTargets} disabled={suggestLoading} className="w-full py-3 rounded-xl bg-gradient-to-r from-purple-600 to-violet-600 text-white font-semibold text-sm hover:from-purple-500 hover:to-violet-500 transition-all disabled:opacity-50 flex items-center justify-center gap-2">
                    {suggestLoading ? <><Loader2 className="w-4 h-4 animate-spin" /> Finding targets...</> : <><Sparkles className="w-4 h-4" /> Generate 5 Suggestions</>}
                  </button>

                  {suggestions.length > 0 && (
                    <div className="space-y-2 mt-4">
                      <h3 className="text-xs font-semibold text-platinum-400 uppercase tracking-wider">Suggestions</h3>
                      {suggestions.map((s, i) => (
                        <div key={i} className="bg-[#0a0a0a] border border-white/5 rounded-xl p-3 flex items-start justify-between gap-3">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-0.5">
                              <span className="font-semibold text-white text-sm">{s.name}</span>
                              <span className="text-xs text-platinum-500">{s.handle}</span>
                            </div>
                            <p className="text-xs text-platinum-600 line-clamp-2">{s.notes}</p>
                            <span className="text-[10px] text-platinum-600 mt-1 inline-block">{s.followerCount?.toLocaleString()} followers</span>
                          </div>
                          {s.added ? (
                            <span className="flex items-center gap-1 text-xs text-green-400 shrink-0"><CheckCircle className="w-3.5 h-3.5" /> Added</span>
                          ) : (
                            <button onClick={() => addSuggestion(s, i)} className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-purple-600/20 text-purple-300 text-xs font-medium hover:bg-purple-600/30 transition-colors shrink-0">
                              <PlusCircle className="w-3.5 h-3.5" /> Add
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Contact List */}
        {loading ? (
          <div className="flex items-center justify-center py-20"><div className="w-8 h-8 border-2 border-gold-400 border-t-transparent rounded-full animate-spin" /></div>
        ) : filtered.length === 0 ? (
          <div className="bg-[#111] border border-white/5 rounded-2xl p-12 text-center">
            <Target className="w-12 h-12 text-platinum-700 mx-auto mb-4" />
            <p className="text-platinum-500 mb-2">No contacts yet</p>
            <p className="text-sm text-platinum-600">Start adding people you want to reach out to</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map(contact => {
              const statusInfo = getStatusInfo(contact.status);
              const platformInfo = getPlatformInfo(contact.platform);
              const audienceInfo = AUDIENCE_OPTIONS.find(a => a.value === contact.audienceType);

              return (
                <motion.div key={contact.id} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="bg-[#111] border border-white/5 rounded-xl p-4 hover:border-white/10 transition-colors">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <span className="font-semibold text-white">{contact.name}</span>
                        <span className="flex items-center gap-1 text-xs text-platinum-500 bg-white/5 px-2 py-0.5 rounded-full">
                          {platformInfo.icon} {contact.handle}
                        </span>
                        <span className={`text-xs px-2 py-0.5 rounded-full ${statusInfo.color}`}>
                          {statusInfo.icon} {statusInfo.label}
                        </span>
                        <span className="text-xs text-platinum-600 bg-white/5 px-2 py-0.5 rounded-full">
                          {audienceInfo?.label || contact.audienceType}
                        </span>
                        {contact.followerCount && (
                          <span className="text-xs text-platinum-600">{contact.followerCount.toLocaleString()} followers</span>
                        )}
                      </div>

                      {contact.notes && (
                        <p className="text-xs text-platinum-500 mt-1 line-clamp-1">{contact.notes}</p>
                      )}

                      {contact.messageSent && (
                        <p className="text-xs text-platinum-600 mt-1 line-clamp-1 italic">&quot;{contact.messageSent.slice(0, 120)}...&quot;</p>
                      )}

                      <div className="flex items-center gap-3 mt-2 text-[10px] text-platinum-600">
                        {contact.sentAt && <span>Sent: {new Date(contact.sentAt).toLocaleDateString()}</span>}
                        {contact.repliedAt && <span className="text-green-500">Replied: {new Date(contact.repliedAt).toLocaleDateString()}</span>}
                        {contact.convertedAt && <span className="text-purple-400">Converted: {new Date(contact.convertedAt).toLocaleDateString()}</span>}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {/* Quick status buttons */}
                      <select
                        value={contact.status}
                        onChange={e => updateStatus(contact.id, e.target.value)}
                        className="px-2 py-1 bg-[#0a0a0a] border border-white/10 rounded-lg text-[11px] text-platinum-400 focus:outline-none focus:border-gold-500/50"
                      >
                        {STATUS_OPTIONS.map(s => <option key={s.value} value={s.value}>{s.icon} {s.label}</option>)}
                      </select>
                      <button onClick={() => handleDraftMessage(contact)} className="p-1.5 rounded-lg hover:bg-purple-500/10 text-platinum-500 hover:text-purple-400 transition-colors" title="AI Draft Message">
                        <Wand2 className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => startEdit(contact)} className="p-1.5 rounded-lg hover:bg-white/5 text-platinum-500 hover:text-gold-400 transition-colors" title="Edit">
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => deleteContact(contact.id)} className="p-1.5 rounded-lg hover:bg-red-500/10 text-platinum-600 hover:text-red-400 transition-colors" title="Delete">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* AI Draft Message Panel */}
                  <AnimatePresence>
                    {draftingId === contact.id && (
                      <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                        <div className="mt-3 pt-3 border-t border-purple-500/20">
                          <div className="flex items-center gap-2 mb-2">
                            <Wand2 className="w-3.5 h-3.5 text-purple-400" />
                            <span className="text-xs font-semibold text-purple-300">AI-Drafted Message</span>
                          </div>
                          {draftLoading ? (
                            <div className="flex items-center gap-2 py-4 text-sm text-platinum-500"><Loader2 className="w-4 h-4 animate-spin" /> Crafting personalized message...</div>
                          ) : (
                            <div className="space-y-2">
                              <textarea
                                value={draftMessage}
                                onChange={e => setDraftMessage(e.target.value)}
                                rows={4}
                                className="w-full px-3 py-2 bg-[#0a0a0a] border border-purple-500/20 rounded-lg text-sm text-white placeholder:text-platinum-600 focus:outline-none focus:border-purple-500/40 resize-none"
                              />
                              <div className="flex items-center gap-2">
                                <button
                                  onClick={() => { navigator.clipboard.writeText(draftMessage); }}
                                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 text-platinum-400 text-xs font-medium hover:bg-white/10 transition-colors"
                                >
                                  <Copy className="w-3 h-3" /> Copy
                                </button>
                                <button
                                  onClick={() => saveDraftToContact(contact.id)}
                                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-purple-600/20 text-purple-300 text-xs font-medium hover:bg-purple-600/30 transition-colors"
                                >
                                  <CheckCircle className="w-3 h-3" /> Save &amp; Mark Sent
                                </button>
                                <button
                                  onClick={() => { setDraftingId(null); setDraftMessage(''); }}
                                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-platinum-600 text-xs hover:text-platinum-400 transition-colors"
                                >
                                  <X className="w-3 h-3" /> Dismiss
                                </button>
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
        )}
      </main>
    </div>
  );
}
