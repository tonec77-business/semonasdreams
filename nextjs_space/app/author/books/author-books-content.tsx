"use client";
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useCallback } from 'react';
import { AuthorHeader } from '../../components/author-header';
import { CloudBackground } from '../../components/cloud-background';
import { HummingbirdBackground } from '../../components/hummingbird-bg';
import { BookOpen, Trash2, Loader2, Edit3, Eye, EyeOff, Film, Search, Plus } from 'lucide-react';
import { motion } from 'framer-motion';
import Link from 'next/link';

interface AuthorBook {
  id: string;
  title: string;
  author: string;
  fileName: string;
  fileType: string;
  genre: string | null;
  description: string | null;
  status: string;
  totalChapters: number;
  downloadCount: number;
  projectCount: number;
  createdAt: string;
}

export function AuthorBooksContent() {
  const { data: session, status } = useSession() || {};
  const router = useRouter();
  const [books, setBooks] = useState<AuthorBook[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ title: '', author: '', genre: '', description: '', status: '' });
  const [saving, setSaving] = useState(false);

  const fetchBooks = useCallback(async () => {
    try {
      const res = await fetch('/api/author/books');
      if (res.ok) {
        const data = await res.json();
        setBooks(data.books || []);
      }
    } catch (e) {
      console.error('Failed to fetch books', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (status === 'unauthenticated') router.replace('/login');
    if (status === 'authenticated') fetchBooks();
  }, [status, router, fetchBooks]);

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this book? This cannot be undone.')) return;
    setDeleting(id);
    try {
      const res = await fetch(`/api/author/books/${id}`, { method: 'DELETE' });
      if (res.ok) setBooks(prev => prev.filter(b => b.id !== id));
    } catch (e) {
      console.error('Delete failed', e);
    } finally {
      setDeleting(null);
    }
  };

  const startEdit = (book: AuthorBook) => {
    setEditingId(book.id);
    setEditForm({
      title: book.title,
      author: book.author,
      genre: book.genre || '',
      description: book.description || '',
      status: book.status,
    });
  };

  const handleSave = async () => {
    if (!editingId) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/author/books/${editingId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editForm),
      });
      if (res.ok) {
        setBooks(prev =>
          prev.map(b =>
            b.id === editingId
              ? { ...b, title: editForm.title, author: editForm.author, genre: editForm.genre || null, description: editForm.description || null, status: editForm.status }
              : b
          )
        );
        setEditingId(null);
      }
    } catch (e) {
      console.error('Save failed', e);
    } finally {
      setSaving(false);
    }
  };

  const filtered = books.filter(b =>
    b.title.toLowerCase().includes(search.toLowerCase()) ||
    b.author.toLowerCase().includes(search.toLowerCase()) ||
    (b.genre || '').toLowerCase().includes(search.toLowerCase())
  );

  if (status === 'loading' || loading) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-gold-400 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] relative overflow-hidden">
      <CloudBackground variant="dark" />
      <HummingbirdBackground variant="dark" />
      <div className="relative z-10">
        <AuthorHeader />
        <main className="max-w-6xl mx-auto px-4 py-10">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
            <div>
              <h1 className="text-3xl font-bold text-white font-formal mb-1">Book Library</h1>
              <p className="text-platinum-500 font-formal">{books.length} book{books.length !== 1 ? 's' : ''} in your catalog</p>
            </div>
            <Link
              href="/author/upload"
              className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-gold-500 to-gold-600 text-black rounded-lg text-sm font-formal font-semibold hover:from-gold-400 hover:to-gold-500 transition-all self-start"
            >
              <Plus className="w-4 h-4" /> Upload Book
            </Link>
          </div>

          {/* Search */}
          <div className="relative mb-6">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-platinum-500" />
            <input
              type="text"
              placeholder="Search books by title, author, or genre..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-[#111111] border border-white/10 rounded-xl text-white text-sm font-formal placeholder:text-platinum-600 focus:outline-none focus:border-gold-500/50"
            />
          </div>

          {/* Edit Modal */}
          {editingId && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm px-4">
              <div className="bg-[#111111] border border-white/10 rounded-2xl p-6 w-full max-w-lg">
                <h3 className="text-xl font-semibold text-white font-formal mb-5">Edit Book Details</h3>
                <div className="space-y-4">
                  <div>
                    <label className="text-xs text-platinum-400 font-formal mb-1 block">Title</label>
                    <input value={editForm.title} onChange={e => setEditForm(f => ({ ...f, title: e.target.value }))} className="w-full px-3 py-2.5 bg-[#0a0a0a] border border-white/10 rounded-lg text-white text-sm font-formal focus:outline-none focus:border-gold-500/50" />
                  </div>
                  <div>
                    <label className="text-xs text-platinum-400 font-formal mb-1 block">Author Name</label>
                    <input value={editForm.author} onChange={e => setEditForm(f => ({ ...f, author: e.target.value }))} className="w-full px-3 py-2.5 bg-[#0a0a0a] border border-white/10 rounded-lg text-white text-sm font-formal focus:outline-none focus:border-gold-500/50" />
                  </div>
                  <div>
                    <label className="text-xs text-platinum-400 font-formal mb-1 block">Genre</label>
                    <input value={editForm.genre} onChange={e => setEditForm(f => ({ ...f, genre: e.target.value }))} placeholder="e.g. Fantasy, Sci-Fi, Romance..." className="w-full px-3 py-2.5 bg-[#0a0a0a] border border-white/10 rounded-lg text-white text-sm font-formal placeholder:text-platinum-600 focus:outline-none focus:border-gold-500/50" />
                  </div>
                  <div>
                    <label className="text-xs text-platinum-400 font-formal mb-1 block">Description</label>
                    <textarea value={editForm.description} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} rows={3} placeholder="A brief description of the book..." className="w-full px-3 py-2.5 bg-[#0a0a0a] border border-white/10 rounded-lg text-white text-sm font-formal placeholder:text-platinum-600 focus:outline-none focus:border-gold-500/50 resize-none" />
                  </div>
                  <div>
                    <label className="text-xs text-platinum-400 font-formal mb-1 block">Status</label>
                    <select value={editForm.status} onChange={e => setEditForm(f => ({ ...f, status: e.target.value }))} className="w-full px-3 py-2.5 bg-[#0a0a0a] border border-white/10 rounded-lg text-white text-sm font-formal focus:outline-none focus:border-gold-500/50">
                      <option value="active">Active</option>
                      <option value="draft">Draft</option>
                      <option value="archived">Archived</option>
                    </select>
                  </div>
                </div>
                <div className="flex justify-end gap-3 mt-6">
                  <button onClick={() => setEditingId(null)} className="px-4 py-2 text-sm font-formal text-platinum-400 hover:text-white transition-colors">Cancel</button>
                  <button onClick={handleSave} disabled={saving} className="px-5 py-2 bg-gradient-to-r from-gold-500 to-gold-600 text-black rounded-lg text-sm font-formal font-semibold hover:from-gold-400 hover:to-gold-500 transition-all disabled:opacity-50">
                    {saving ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Book List */}
          {filtered.length === 0 ? (
            <div className="bg-[#111111] border border-white/10 rounded-xl p-10 text-center">
              <BookOpen className="w-10 h-10 text-platinum-600 mx-auto mb-3" />
              <p className="text-platinum-400 font-formal">{search ? 'No books match your search' : 'No books uploaded yet'}</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filtered.map((book, i) => (
                <motion.div
                  key={book.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.03 }}
                  className="bg-[#111111] border border-white/10 rounded-xl p-5 hover:border-gold-500/30 transition-all"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-4 flex-1 min-w-0">
                      <div className="w-10 h-10 rounded-lg bg-gold-500/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <BookOpen className="w-5 h-5 text-gold-400" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-white font-formal font-medium truncate">{book.title}</h3>
                        <p className="text-xs text-platinum-500 font-formal mt-0.5">by {book.author}</p>
                        {book.description && <p className="text-xs text-platinum-600 font-formal mt-1 line-clamp-2">{book.description}</p>}
                        <div className="flex flex-wrap items-center gap-3 mt-2">
                          <span className="text-[10px] text-platinum-500 font-formal">{book.totalChapters} chapter{book.totalChapters !== 1 ? 's' : ''}</span>
                          {book.genre && <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/5 text-platinum-400 font-formal">{book.genre}</span>}
                          <span className="text-[10px] text-platinum-500 font-formal">{book.fileType.toUpperCase()}</span>
                          <span className="text-[10px] text-platinum-500 font-formal flex items-center gap-1"><Film className="w-3 h-3" /> {book.projectCount} project{book.projectCount !== 1 ? 's' : ''}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className={`px-2 py-1 rounded text-[10px] uppercase tracking-wider font-formal font-semibold ${
                        book.status === 'active' ? 'bg-emerald-500/20 text-emerald-400' : book.status === 'draft' ? 'bg-yellow-500/20 text-yellow-400' : 'bg-platinum-500/20 text-platinum-400'
                      }`}>
                        {book.status}
                      </span>
                      <button onClick={() => startEdit(book)} className="p-2 rounded-lg hover:bg-white/5 text-platinum-400 hover:text-gold-400 transition-all" title="Edit">
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(book.id)}
                        disabled={deleting === book.id}
                        className="p-2 rounded-lg hover:bg-red-500/10 text-platinum-400 hover:text-red-400 transition-all disabled:opacity-50"
                        title="Delete"
                      >
                        {deleting === book.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
