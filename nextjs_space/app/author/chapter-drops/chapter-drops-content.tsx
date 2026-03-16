"use client";
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useCallback } from 'react';
import { AuthorHeader } from '../../components/author-header';
import { CloudBackground } from '../../components/cloud-background';
import { HummingbirdBackground } from '../../components/hummingbird-bg';
import { CalendarClock, Plus, Clock, BookOpen, CheckCircle2, XCircle, Trash2, Send, ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface BookOption {
  id: string;
  title: string;
  totalChapters: number;
}

interface ChapterDropItem {
  id: string;
  bookId: string;
  chapterIndex: number;
  title: string;
  description: string | null;
  scheduledAt: string;
  publishedAt: string | null;
  status: string;
  previewText: string | null;
  exclusiveHours: number;
  book: { id: string; title: string; author: string };
}

export function ChapterDropsContent() {
  const { data: session, status } = useSession() || {};
  const router = useRouter();
  const [books, setBooks] = useState<BookOption[]>([]);
  const [drops, setDrops] = useState<ChapterDropItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Form state
  const [selectedBookId, setSelectedBookId] = useState('');
  const [chapterIndex, setChapterIndex] = useState(0);
  const [dropTitle, setDropTitle] = useState('');
  const [dropDesc, setDropDesc] = useState('');
  const [previewText, setPreviewText] = useState('');
  const [exclusiveHours, setExclusiveHours] = useState(24);
  const [scheduledDate, setScheduledDate] = useState('');
  const [scheduledTime, setScheduledTime] = useState('12:00');

  const fetchData = useCallback(async () => {
    try {
      const [booksRes, dropsRes] = await Promise.all([
        fetch('/api/author/books'),
        fetch('/api/chapter-drops'),
      ]);
      if (booksRes.ok) {
        const bData = await booksRes.json();
        setBooks((bData.books || []).map((b: { id: string; title: string; totalChapters: number }) => ({
          id: b.id, title: b.title, totalChapters: b.totalChapters,
        })));
      }
      if (dropsRes.ok) {
        const dData = await dropsRes.json();
        setDrops(dData.drops || []);
      }
    } catch (e) {
      console.error('Failed to load data', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (status === 'unauthenticated') router.replace('/login');
    if (status === 'authenticated') fetchData();
  }, [status, router, fetchData]);

  const selectedBook = books.find(b => b.id === selectedBookId);

  const handleCreate = async () => {
    if (!selectedBookId || !dropTitle || !scheduledDate) {
      setError('Please fill in all required fields');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const scheduledAt = new Date(`${scheduledDate}T${scheduledTime}:00`).toISOString();
      const res = await fetch('/api/chapter-drops', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookId: selectedBookId,
          chapterIndex,
          title: dropTitle,
          description: dropDesc || null,
          previewText: previewText || null,
          exclusiveHours,
          scheduledAt,
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error || 'Failed to create chapter drop');
        return;
      }
      // Reset and refresh
      setShowForm(false);
      setDropTitle('');
      setDropDesc('');
      setPreviewText('');
      setChapterIndex(0);
      setExclusiveHours(24);
      fetchData();
    } catch (e) {
      setError('Failed to create chapter drop');
      console.error(e);
    } finally {
      setSaving(false);
    }
  };

  const handlePublishNow = async (dropId: string) => {
    try {
      await fetch(`/api/chapter-drops/${dropId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'published' }),
      });
      fetchData();
    } catch (e) {
      console.error('Failed to publish', e);
    }
  };

  const handleCancel = async (dropId: string) => {
    try {
      await fetch(`/api/chapter-drops/${dropId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'cancelled' }),
      });
      fetchData();
    } catch (e) {
      console.error('Failed to cancel', e);
    }
  };

  const handleDelete = async (dropId: string) => {
    if (!confirm('Delete this chapter drop?')) return;
    try {
      await fetch(`/api/chapter-drops/${dropId}`, { method: 'DELETE' });
      fetchData();
    } catch (e) {
      console.error('Failed to delete', e);
    }
  };

  const getTimeUntil = (dateStr: string) => {
    const diff = new Date(dateStr).getTime() - Date.now();
    if (diff <= 0) return 'Overdue';
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    if (days > 0) return `${days}d ${hours}h`;
    const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    return `${hours}h ${mins}m`;
  };

  if (status === 'loading' || loading) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-gold-400 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const scheduled = drops.filter(d => d.status === 'scheduled');
  const published = drops.filter(d => d.status === 'published');
  const cancelled = drops.filter(d => d.status === 'cancelled');

  return (
    <div className="min-h-screen bg-[#0a0a0a] relative overflow-hidden">
      <CloudBackground variant="dark" />
      <HummingbirdBackground variant="dark" />
      <div className="relative z-10">
        <AuthorHeader />
        <main className="max-w-5xl mx-auto px-4 py-10">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-3xl font-bold text-white font-formal mb-1 flex items-center gap-3">
                <CalendarClock className="w-8 h-8 text-gold-400" /> Chapter Drops
              </h1>
              <p className="text-platinum-500 text-sm font-formal">
                Schedule periodic chapter releases to build anticipation with your subscribers.
              </p>
            </div>
            <button
              onClick={() => setShowForm(!showForm)}
              className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-gold-500 to-gold-600 text-black rounded-lg text-sm font-formal font-semibold hover:from-gold-400 hover:to-gold-500 transition-all"
            >
              <Plus className="w-4 h-4" /> Schedule Drop
            </button>
          </div>

          {/* Create Form */}
          <AnimatePresence>
            {showForm && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden mb-8"
              >
                <div className="bg-[#111111] border border-white/10 rounded-xl p-6">
                  <h3 className="text-white font-semibold font-formal mb-4">Schedule a New Chapter Drop</h3>
                  
                  {error && (
                    <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">{error}</div>
                  )}

                  <div className="grid md:grid-cols-2 gap-4 mb-4">
                    {/* Book Selection */}
                    <div>
                      <label className="text-platinum-400 text-xs font-medium mb-1.5 block">Book *</label>
                      <div className="relative">
                        <select
                          value={selectedBookId}
                          onChange={e => { setSelectedBookId(e.target.value); setChapterIndex(0); }}
                          className="w-full bg-[#1a1a1a] border border-white/10 rounded-lg px-4 py-2.5 text-white text-sm appearance-none focus:border-gold-400/50 focus:outline-none"
                        >
                          <option value="">Select a book...</option>
                          {books.map(b => (
                            <option key={b.id} value={b.id}>{b.title} ({b.totalChapters} ch.)</option>
                          ))}
                        </select>
                        <ChevronDown className="w-4 h-4 text-platinum-500 absolute right-3 top-3 pointer-events-none" />
                      </div>
                    </div>

                    {/* Chapter Selection */}
                    <div>
                      <label className="text-platinum-400 text-xs font-medium mb-1.5 block">Chapter *</label>
                      <div className="relative">
                        <select
                          value={chapterIndex}
                          onChange={e => setChapterIndex(Number(e.target.value))}
                          className="w-full bg-[#1a1a1a] border border-white/10 rounded-lg px-4 py-2.5 text-white text-sm appearance-none focus:border-gold-400/50 focus:outline-none"
                          disabled={!selectedBook}
                        >
                          {selectedBook && Array.from({ length: selectedBook.totalChapters }, (_, i) => (
                            <option key={i} value={i}>Chapter {i + 1}</option>
                          ))}
                        </select>
                        <ChevronDown className="w-4 h-4 text-platinum-500 absolute right-3 top-3 pointer-events-none" />
                      </div>
                    </div>
                  </div>

                  <div className="mb-4">
                    <label className="text-platinum-400 text-xs font-medium mb-1.5 block">Drop Title *</label>
                    <input
                      type="text"
                      value={dropTitle}
                      onChange={e => setDropTitle(e.target.value)}
                      placeholder="e.g., 'Chapter 3: The Revelation' or 'Midweek Surprise Drop'"
                      className="w-full bg-[#1a1a1a] border border-white/10 rounded-lg px-4 py-2.5 text-white text-sm focus:border-gold-400/50 focus:outline-none placeholder:text-platinum-600"
                    />
                  </div>

                  <div className="mb-4">
                    <label className="text-platinum-400 text-xs font-medium mb-1.5 block">Announcement / Description</label>
                    <textarea
                      value={dropDesc}
                      onChange={e => setDropDesc(e.target.value)}
                      rows={2}
                      placeholder="What can readers expect from this chapter?"
                      className="w-full bg-[#1a1a1a] border border-white/10 rounded-lg px-4 py-2.5 text-white text-sm focus:border-gold-400/50 focus:outline-none placeholder:text-platinum-600 resize-none"
                    />
                  </div>

                  <div className="mb-4">
                    <label className="text-platinum-400 text-xs font-medium mb-1.5 block">Teaser Preview Text</label>
                    <textarea
                      value={previewText}
                      onChange={e => setPreviewText(e.target.value)}
                      rows={2}
                      placeholder="A short teaser visible before the chapter drops..."
                      className="w-full bg-[#1a1a1a] border border-white/10 rounded-lg px-4 py-2.5 text-white text-sm focus:border-gold-400/50 focus:outline-none placeholder:text-platinum-600 resize-none"
                    />
                  </div>

                  <div className="grid md:grid-cols-3 gap-4 mb-6">
                    <div>
                      <label className="text-platinum-400 text-xs font-medium mb-1.5 block">Drop Date *</label>
                      <input
                        type="date"
                        value={scheduledDate}
                        onChange={e => setScheduledDate(e.target.value)}
                        className="w-full bg-[#1a1a1a] border border-white/10 rounded-lg px-4 py-2.5 text-white text-sm focus:border-gold-400/50 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-platinum-400 text-xs font-medium mb-1.5 block">Drop Time *</label>
                      <input
                        type="time"
                        value={scheduledTime}
                        onChange={e => setScheduledTime(e.target.value)}
                        className="w-full bg-[#1a1a1a] border border-white/10 rounded-lg px-4 py-2.5 text-white text-sm focus:border-gold-400/50 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-platinum-400 text-xs font-medium mb-1.5 block">Subscriber Exclusive (hours)</label>
                      <input
                        type="number"
                        value={exclusiveHours}
                        onChange={e => setExclusiveHours(Number(e.target.value))}
                        min={0}
                        max={168}
                        className="w-full bg-[#1a1a1a] border border-white/10 rounded-lg px-4 py-2.5 text-white text-sm focus:border-gold-400/50 focus:outline-none"
                      />
                      <p className="text-platinum-600 text-[10px] mt-1">Hours subscribers can access before public release (0 = instant public)</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      onClick={handleCreate}
                      disabled={saving}
                      className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-gold-500 to-gold-600 text-black rounded-lg text-sm font-semibold hover:from-gold-400 hover:to-gold-500 transition-all disabled:opacity-50"
                    >
                      <CalendarClock className="w-4 h-4" /> {saving ? 'Scheduling...' : 'Schedule Drop'}
                    </button>
                    <button
                      onClick={() => setShowForm(false)}
                      className="px-5 py-2.5 border border-white/10 text-platinum-400 rounded-lg text-sm hover:bg-white/5 transition-all"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Scheduled Drops */}
          <div className="mb-8">
            <h2 className="text-lg font-semibold text-white font-formal mb-4 flex items-center gap-2">
              <Clock className="w-5 h-5 text-gold-400" /> Upcoming Drops ({scheduled.length})
            </h2>
            {scheduled.length === 0 ? (
              <p className="text-platinum-500 text-sm bg-[#111111] border border-white/10 rounded-xl p-6 text-center">
                No upcoming chapter drops. Schedule one to build anticipation with your subscribers!
              </p>
            ) : (
              <div className="space-y-3">
                {scheduled.map((drop, i) => (
                  <motion.div
                    key={drop.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className="bg-[#111111] border border-gold-400/20 rounded-xl p-5"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-[10px] px-2 py-0.5 rounded bg-gold-400/10 text-gold-400 font-semibold uppercase tracking-wider">Scheduled</span>
                          <span className="text-[10px] text-platinum-500">{drop.book.title} &middot; Ch. {drop.chapterIndex + 1}</span>
                        </div>
                        <h3 className="text-white font-medium font-formal">{drop.title}</h3>
                        {drop.description && <p className="text-platinum-500 text-sm mt-1">{drop.description}</p>}
                        <div className="flex items-center gap-4 mt-2 text-xs text-platinum-400">
                          <span className="flex items-center gap-1">
                            <CalendarClock className="w-3 h-3" />
                            {new Date(drop.scheduledAt).toLocaleString()}
                          </span>
                          <span className="text-gold-400 font-semibold">Drops in {getTimeUntil(drop.scheduledAt)}</span>
                          {drop.exclusiveHours > 0 && (
                            <span className="text-purple-400">🔒 {drop.exclusiveHours}h exclusive</span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 ml-4">
                        <button
                          onClick={() => handlePublishNow(drop.id)}
                          title="Publish now"
                          className="p-2 rounded-lg text-emerald-400 hover:bg-emerald-400/10 transition-all"
                        >
                          <Send className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleCancel(drop.id)}
                          title="Cancel drop"
                          className="p-2 rounded-lg text-orange-400 hover:bg-orange-400/10 transition-all"
                        >
                          <XCircle className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(drop.id)}
                          title="Delete"
                          className="p-2 rounded-lg text-red-400 hover:bg-red-400/10 transition-all"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>

          {/* Published Drops */}
          {published.length > 0 && (
            <div className="mb-8">
              <h2 className="text-lg font-semibold text-white font-formal mb-4 flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-400" /> Published ({published.length})
              </h2>
              <div className="space-y-3">
                {published.map(drop => (
                  <div key={drop.id} className="bg-[#111111] border border-emerald-500/20 rounded-xl p-5">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-semibold uppercase tracking-wider">Published</span>
                          <span className="text-[10px] text-platinum-500">{drop.book.title} &middot; Ch. {drop.chapterIndex + 1}</span>
                        </div>
                        <h3 className="text-white font-medium font-formal">{drop.title}</h3>
                        <p className="text-xs text-platinum-500 mt-1">Published {drop.publishedAt ? new Date(drop.publishedAt).toLocaleString() : ''}</p>
                      </div>
                      <button
                        onClick={() => handleDelete(drop.id)}
                        className="p-2 rounded-lg text-red-400 hover:bg-red-400/10 transition-all"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Cancelled Drops */}
          {cancelled.length > 0 && (
            <div>
              <h2 className="text-lg font-semibold text-white font-formal mb-4 flex items-center gap-2">
                <XCircle className="w-5 h-5 text-red-400" /> Cancelled ({cancelled.length})
              </h2>
              <div className="space-y-3">
                {cancelled.map(drop => (
                  <div key={drop.id} className="bg-[#111111] border border-white/5 rounded-xl p-5 opacity-50">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-[10px] text-platinum-500">{drop.book.title} &middot; Ch. {drop.chapterIndex + 1}</span>
                        <h3 className="text-white font-medium font-formal line-through">{drop.title}</h3>
                      </div>
                      <button
                        onClick={() => handleDelete(drop.id)}
                        className="p-2 rounded-lg text-red-400 hover:bg-red-400/10 transition-all"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
