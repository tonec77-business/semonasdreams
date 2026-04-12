'use client';

import { useState, useEffect, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Header } from '@/app/components/header';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus, Check, Trash2, Edit3, X, Save,
  AlertTriangle, ArrowUp, ArrowRight, ArrowDown, Flame,
  Filter, CheckCircle2, Circle, ChevronDown,
  ListTodo, Tag, Calendar, Search,
} from 'lucide-react';

// ── Types ──────────────────────────────────────────
interface Todo {
  id: string;
  title: string;
  description: string | null;
  category: string;
  priority: string;
  completed: boolean;
  completedAt: string | null;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

const CATEGORIES = [
  { value: 'general', label: 'General', color: 'bg-gray-500' },
  { value: 'feature', label: 'Feature', color: 'bg-blue-500' },
  { value: 'bug', label: 'Bug Fix', color: 'bg-red-500' },
  { value: 'marketing', label: 'Marketing', color: 'bg-purple-500' },
  { value: 'legal', label: 'Legal', color: 'bg-yellow-500' },
  { value: 'design', label: 'Design', color: 'bg-pink-500' },
  { value: 'infrastructure', label: 'Infrastructure', color: 'bg-green-500' },
  { value: 'content', label: 'Content', color: 'bg-orange-500' },
  { value: 'launch', label: 'Launch', color: 'bg-indigo-500' },
];

const PRIORITIES = [
  { value: 'low', label: 'Low', icon: ArrowDown, color: 'text-gray-400' },
  { value: 'medium', label: 'Medium', icon: ArrowRight, color: 'text-blue-400' },
  { value: 'high', label: 'High', icon: ArrowUp, color: 'text-orange-400' },
  { value: 'critical', label: 'Critical', icon: Flame, color: 'text-red-400' },
];

export default function AdminTodosPage() {
  const { data: session } = useSession() || {};
  const router = useRouter();
  const [todos, setTodos] = useState<Todo[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [filterPriority, setFilterPriority] = useState<string>('all');
  const [showCompleted, setShowCompleted] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editCategory, setEditCategory] = useState('general');
  const [editPriority, setEditPriority] = useState('medium');
  const [newTitle, setNewTitle] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newCategory, setNewCategory] = useState('general');
  const [newPriority, setNewPriority] = useState('medium');

  const userRole = (session?.user as { role?: string })?.role;

  useEffect(() => {
    if (session && userRole !== 'admin') router.push('/dashboard');
  }, [session, userRole, router]);

  const fetchTodos = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/todos');
      if (res.ok) {
        const data = await res.json();
        setTodos(data);
      }
    } catch (error) {
      console.error('Failed to fetch todos:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchTodos(); }, [fetchTodos]);

  const handleAdd = async () => {
    if (!newTitle.trim()) return;
    try {
      const res = await fetch('/api/admin/todos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newTitle.trim(),
          description: newDescription.trim() || null,
          category: newCategory,
          priority: newPriority,
        }),
      });
      if (res.ok) {
        setNewTitle('');
        setNewDescription('');
        setNewCategory('general');
        setNewPriority('medium');
        setShowAddForm(false);
        fetchTodos();
      }
    } catch (error) {
      console.error('Failed to add todo:', error);
    }
  };

  const handleToggle = async (todo: Todo) => {
    try {
      await fetch(`/api/admin/todos/${todo.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ completed: !todo.completed }),
      });
      fetchTodos();
    } catch (error) {
      console.error('Failed to toggle todo:', error);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this task?')) return;
    try {
      await fetch(`/api/admin/todos/${id}`, { method: 'DELETE' });
      fetchTodos();
    } catch (error) {
      console.error('Failed to delete todo:', error);
    }
  };

  const handleSaveEdit = async (id: string) => {
    try {
      await fetch(`/api/admin/todos/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: editTitle.trim(),
          description: editDescription.trim() || null,
          category: editCategory,
          priority: editPriority,
        }),
      });
      setEditingId(null);
      fetchTodos();
    } catch (error) {
      console.error('Failed to update todo:', error);
    }
  };

  const startEdit = (todo: Todo) => {
    setEditingId(todo.id);
    setEditTitle(todo.title);
    setEditDescription(todo.description || '');
    setEditCategory(todo.category);
    setEditPriority(todo.priority);
  };

  // ── Filtering ──
  const filtered = todos.filter(t => {
    if (!showCompleted && t.completed) return false;
    if (filterCategory !== 'all' && t.category !== filterCategory) return false;
    if (filterPriority !== 'all' && t.priority !== filterPriority) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      if (!t.title.toLowerCase().includes(q) && !(t.description || '').toLowerCase().includes(q)) return false;
    }
    return true;
  });

  const completedCount = todos.filter(t => t.completed).length;
  const pendingCount = todos.filter(t => !t.completed).length;
  const criticalCount = todos.filter(t => !t.completed && t.priority === 'critical').length;

  const getCategoryMeta = (cat: string) => CATEGORIES.find(c => c.value === cat) || CATEGORIES[0];
  const getPriorityMeta = (pri: string) => PRIORITIES.find(p => p.value === pri) || PRIORITIES[1];

  if (!session || userRole !== 'admin') return null;

  return (
    <div className="min-h-screen bg-[#0a0a0f]">
      <Header />
      <div className="max-w-5xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-white flex items-center gap-3">
              <ListTodo className="w-8 h-8 text-[#D4AF37]" />
              Project TODO List
            </h1>
            <p className="text-gray-400 mt-1">
              {pendingCount} pending{criticalCount > 0 && <span className="text-red-400 ml-2">• {criticalCount} critical</span>}
              {completedCount > 0 && <span className="text-green-400 ml-2">• {completedCount} done</span>}
            </p>
          </div>
          <button
            onClick={() => setShowAddForm(true)}
            className="flex items-center gap-2 px-4 py-2 bg-[#D4AF37] text-black rounded-lg font-semibold hover:bg-[#E5C349] transition"
          >
            <Plus className="w-5 h-5" />
            Add Task
          </button>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3 mb-6">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
            <input
              type="text"
              placeholder="Search tasks..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-[#1a1a2e] border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-[#D4AF37]"
            />
          </div>

          <div className="relative">
            <select
              value={filterCategory}
              onChange={e => setFilterCategory(e.target.value)}
              className="appearance-none pl-3 pr-8 py-2 bg-[#1a1a2e] border border-gray-700 rounded-lg text-white text-sm focus:outline-none focus:border-[#D4AF37]"
            >
              <option value="all">All Categories</option>
              {CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
            <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none" />
          </div>

          <div className="relative">
            <select
              value={filterPriority}
              onChange={e => setFilterPriority(e.target.value)}
              className="appearance-none pl-3 pr-8 py-2 bg-[#1a1a2e] border border-gray-700 rounded-lg text-white text-sm focus:outline-none focus:border-[#D4AF37]"
            >
              <option value="all">All Priorities</option>
              {PRIORITIES.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
            </select>
            <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none" />
          </div>

          <button
            onClick={() => setShowCompleted(!showCompleted)}
            className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition ${
              showCompleted ? 'bg-green-900/30 border border-green-700 text-green-400' : 'bg-[#1a1a2e] border border-gray-700 text-gray-400'
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            {showCompleted ? 'Showing Done' : 'Show Done'}
          </button>
        </div>

        {/* Add Form */}
        <AnimatePresence>
          {showAddForm && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mb-6 overflow-hidden"
            >
              <div className="bg-[#1a1a2e] border border-[#D4AF37]/30 rounded-xl p-5 space-y-4">
                <input
                  type="text"
                  placeholder="Task title..."
                  value={newTitle}
                  onChange={e => setNewTitle(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleAdd()}
                  autoFocus
                  className="w-full px-4 py-3 bg-[#0a0a0f] border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-[#D4AF37] text-lg"
                />
                <textarea
                  placeholder="Description (optional)..."
                  value={newDescription}
                  onChange={e => setNewDescription(e.target.value)}
                  rows={2}
                  className="w-full px-4 py-2 bg-[#0a0a0f] border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-[#D4AF37] text-sm resize-none"
                />
                <div className="flex flex-wrap gap-3">
                  <div className="flex-1 min-w-[150px]">
                    <label className="text-xs text-gray-500 mb-1 block">Category</label>
                    <select
                      value={newCategory}
                      onChange={e => setNewCategory(e.target.value)}
                      className="w-full px-3 py-2 bg-[#0a0a0f] border border-gray-700 rounded-lg text-white text-sm focus:outline-none focus:border-[#D4AF37]"
                    >
                      {CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
                    </select>
                  </div>
                  <div className="flex-1 min-w-[150px]">
                    <label className="text-xs text-gray-500 mb-1 block">Priority</label>
                    <select
                      value={newPriority}
                      onChange={e => setNewPriority(e.target.value)}
                      className="w-full px-3 py-2 bg-[#0a0a0f] border border-gray-700 rounded-lg text-white text-sm focus:outline-none focus:border-[#D4AF37]"
                    >
                      {PRIORITIES.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
                    </select>
                  </div>
                </div>
                <div className="flex justify-end gap-3">
                  <button
                    onClick={() => { setShowAddForm(false); setNewTitle(''); setNewDescription(''); }}
                    className="px-4 py-2 text-gray-400 hover:text-white transition"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleAdd}
                    disabled={!newTitle.trim()}
                    className="flex items-center gap-2 px-4 py-2 bg-[#D4AF37] text-black rounded-lg font-semibold hover:bg-[#E5C349] transition disabled:opacity-50"
                  >
                    <Plus className="w-4 h-4" />
                    Add Task
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Todo List */}
        {loading ? (
          <div className="text-center py-20 text-gray-500">Loading...</div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20">
            <ListTodo className="w-16 h-16 text-gray-600 mx-auto mb-4" />
            <p className="text-gray-400 text-lg">
              {todos.length === 0 ? 'No tasks yet — add your first one!' : 'No tasks match your filters'}
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            <AnimatePresence>
              {filtered.map(todo => (
                <motion.div
                  key={todo.id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -100 }}
                  className={`group flex items-start gap-3 p-4 rounded-xl border transition-all ${
                    todo.completed
                      ? 'bg-[#0f0f1a] border-gray-800 opacity-60'
                      : todo.priority === 'critical'
                        ? 'bg-[#1a1a2e] border-red-900/50 hover:border-red-700/50'
                        : 'bg-[#1a1a2e] border-gray-800 hover:border-gray-700'
                  }`}
                >
                  {/* Checkbox */}
                  <button
                    onClick={() => handleToggle(todo)}
                    className={`mt-0.5 flex-shrink-0 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${
                      todo.completed
                        ? 'border-green-500 bg-green-500/20 text-green-400'
                        : 'border-gray-600 hover:border-[#D4AF37] text-transparent hover:text-[#D4AF37]/50'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>

                  {/* Content */}
                  {editingId === todo.id ? (
                    <div className="flex-1 space-y-3">
                      <input
                        type="text"
                        value={editTitle}
                        onChange={e => setEditTitle(e.target.value)}
                        className="w-full px-3 py-2 bg-[#0a0a0f] border border-gray-700 rounded-lg text-white focus:outline-none focus:border-[#D4AF37]"
                      />
                      <textarea
                        value={editDescription}
                        onChange={e => setEditDescription(e.target.value)}
                        rows={2}
                        className="w-full px-3 py-2 bg-[#0a0a0f] border border-gray-700 rounded-lg text-white text-sm focus:outline-none focus:border-[#D4AF37] resize-none"
                        placeholder="Description..."
                      />
                      <div className="flex gap-3">
                        <select
                          value={editCategory}
                          onChange={e => setEditCategory(e.target.value)}
                          className="px-2 py-1 bg-[#0a0a0f] border border-gray-700 rounded text-white text-sm"
                        >
                          {CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
                        </select>
                        <select
                          value={editPriority}
                          onChange={e => setEditPriority(e.target.value)}
                          className="px-2 py-1 bg-[#0a0a0f] border border-gray-700 rounded text-white text-sm"
                        >
                          {PRIORITIES.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
                        </select>
                      </div>
                      <div className="flex gap-2">
                        <button onClick={() => handleSaveEdit(todo.id)} className="flex items-center gap-1 px-3 py-1 bg-[#D4AF37] text-black rounded text-sm font-medium">
                          <Save className="w-3.5 h-3.5" /> Save
                        </button>
                        <button onClick={() => setEditingId(null)} className="px-3 py-1 text-gray-400 hover:text-white text-sm">
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`font-medium ${todo.completed ? 'line-through text-gray-500' : 'text-white'}`}>
                          {todo.title}
                        </span>
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium text-white/90 ${getCategoryMeta(todo.category).color}`}>
                          {getCategoryMeta(todo.category).label}
                        </span>
                        {(() => {
                          const pm = getPriorityMeta(todo.priority);
                          const Icon = pm.icon;
                          return (
                            <span className={`inline-flex items-center gap-1 text-xs ${pm.color}`}>
                              <Icon className="w-3 h-3" />
                              {pm.label}
                            </span>
                          );
                        })()}
                      </div>
                      {todo.description && (
                        <p className="text-sm text-gray-400 mt-1 whitespace-pre-wrap">{todo.description}</p>
                      )}
                      {todo.completedAt && (
                        <p className="text-xs text-green-600 mt-1">Completed {new Date(todo.completedAt).toLocaleDateString()}</p>
                      )}
                    </div>
                  )}

                  {/* Actions */}
                  {editingId !== todo.id && (
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => startEdit(todo)}
                        className="p-1.5 text-gray-500 hover:text-[#D4AF37] transition"
                        title="Edit"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(todo.id)}
                        className="p-1.5 text-gray-500 hover:text-red-400 transition"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}

        {/* Progress bar */}
        {todos.length > 0 && (
          <div className="mt-8 bg-[#1a1a2e] rounded-xl p-5 border border-gray-800">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm text-gray-400">Overall Progress</span>
              <span className="text-sm font-medium text-[#D4AF37]">
                {completedCount}/{todos.length} tasks ({todos.length > 0 ? Math.round((completedCount / todos.length) * 100) : 0}%)
              </span>
            </div>
            <div className="h-3 bg-[#0a0a0f] rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-gradient-to-r from-[#D4AF37] to-[#E5C349] rounded-full"
                initial={{ width: 0 }}
                animate={{ width: `${todos.length > 0 ? (completedCount / todos.length) * 100 : 0}%` }}
                transition={{ duration: 0.8, ease: 'easeOut' }}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
