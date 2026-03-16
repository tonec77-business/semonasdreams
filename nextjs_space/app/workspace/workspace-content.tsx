"use client";
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useCallback } from 'react';
import { Header } from '../components/header';
import { CloudBackground } from '../components/cloud-background';
import { HummingbirdBackground } from '../components/hummingbird-bg';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users, Plus, Copy, Palette, Music, User, Eye, Crown,
  Image as ImageIcon, Loader2, ChevronRight, Settings, Trash2,
  CheckCircle, Clock, XCircle, Upload, Link as LinkIcon
} from 'lucide-react';
import Image from 'next/image';

interface WorkspaceMember {
  id: string;
  role: string;
  permissions: string[];
  user: {
    id: string;
    name: string | null;
    email: string;
    profileImageUrl: string | null;
  };
}

interface WorkspaceAsset {
  id: string;
  type: string;
  name: string;
  description: string | null;
  fileUrl: string | null;
  status: string;
  currentVersion: number;
  createdBy: { id: string; name: string | null };
  approvedBy: { id: string; name: string | null } | null;
}

interface Workspace {
  id: string;
  name: string;
  description: string | null;
  status: string;
  inviteCode: string | null;
  book: { id: string; title: string; coverImageUrl: string | null };
  owner: { id: string; name: string | null; email: string; profileImageUrl: string | null };
  members: WorkspaceMember[];
  assets?: WorkspaceAsset[];
  userRole: string;
  isOwner: boolean;
  _count?: { assets: number };
}

interface Book {
  id: string;
  title: string;
  coverImageUrl: string | null;
}

const roleIcons: Record<string, React.ReactNode> = {
  owner: <Crown className="w-4 h-4 text-gold-400" />,
  director: <Crown className="w-4 h-4 text-platinum-400" />,
  set_design: <Palette className="w-4 h-4 text-blue-400" />,
  casting: <User className="w-4 h-4 text-pink-400" />,
  score: <Music className="w-4 h-4 text-green-400" />,
  viewer: <Eye className="w-4 h-4 text-platinum-500" />,
};

const roleLabels: Record<string, string> = {
  owner: 'Director (Owner)',
  director: 'Director',
  set_design: 'Set Design',
  casting: 'Casting',
  score: 'Score',
  viewer: 'Viewer',
};

const statusColors: Record<string, string> = {
  draft: 'bg-yellow-500/20 text-yellow-400',
  pending_review: 'bg-blue-500/20 text-blue-400',
  approved: 'bg-green-500/20 text-green-400',
  rejected: 'bg-red-500/20 text-red-400',
};

const statusIcons: Record<string, React.ReactNode> = {
  draft: <Clock className="w-3 h-3" />,
  pending_review: <Clock className="w-3 h-3" />,
  approved: <CheckCircle className="w-3 h-3" />,
  rejected: <XCircle className="w-3 h-3" />,
};

export function WorkspaceContent() {
  const { data: session, status } = useSession() || {};
  const router = useRouter();
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedWorkspace, setSelectedWorkspace] = useState<Workspace | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [joining, setJoining] = useState(false);
  const [inviteCode, setInviteCode] = useState('');
  const [joinRole, setJoinRole] = useState('set_design');
  const [newWorkspace, setNewWorkspace] = useState({ name: '', description: '', bookId: '' });
  const [copiedCode, setCopiedCode] = useState(false);

  useEffect(() => {
    if (status === 'unauthenticated') router.replace('/login');
  }, [status, router]);

  const fetchWorkspaces = useCallback(async () => {
    try {
      const res = await fetch('/api/workspaces');
      if (res.ok) {
        const data = await res.json();
        setWorkspaces(data.workspaces || []);
      }
    } catch (err) { console.error(err); }
  }, []);

  const fetchBooks = useCallback(async () => {
    try {
      const res = await fetch('/api/books');
      if (res.ok) {
        const data = await res.json();
        setBooks(data.books || []);
      }
    } catch (err) { console.error(err); }
  }, []);

  const fetchWorkspaceDetails = useCallback(async (id: string) => {
    try {
      const res = await fetch(`/api/workspaces/${id}`);
      if (res.ok) {
        const data = await res.json();
        setSelectedWorkspace(data.workspace);
      }
    } catch (err) { console.error(err); }
  }, []);

  useEffect(() => {
    if (status === 'authenticated') {
      Promise.all([fetchWorkspaces(), fetchBooks()]).then(() => setLoading(false));
    }
  }, [status, fetchWorkspaces, fetchBooks]);

  const handleCreateWorkspace = async () => {
    if (!newWorkspace.name || !newWorkspace.bookId) return;
    setCreating(true);
    try {
      const res = await fetch('/api/workspaces', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newWorkspace),
      });
      if (res.ok) {
        setShowCreateModal(false);
        setNewWorkspace({ name: '', description: '', bookId: '' });
        fetchWorkspaces();
      }
    } catch (err) { console.error(err); }
    setCreating(false);
  };

  const handleJoinWorkspace = async () => {
    if (!inviteCode) return;
    setJoining(true);
    try {
      const res = await fetch('/api/workspaces/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ inviteCode, preferredRole: joinRole }),
      });
      if (res.ok) {
        setShowJoinModal(false);
        setInviteCode('');
        fetchWorkspaces();
      }
    } catch (err) { console.error(err); }
    setJoining(false);
  };

  const copyInviteCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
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
        <main className="max-w-7xl mx-auto px-4 py-8">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-3xl font-bold text-white flex items-center gap-3">
                <Users className="w-8 h-8 text-gold-400" />
                Collaborative Workspaces
              </h1>
              <p className="text-platinum-500 mt-1">Work together on book-to-movie projects</p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setShowJoinModal(true)}
                className="px-4 py-2 rounded-xl border border-gold-400/30 text-gold-400 hover:bg-gold-400/10 transition-all flex items-center gap-2 text-sm font-medium"
              >
                <LinkIcon className="w-4 h-4" /> Join Workspace
              </button>
              <button
                onClick={() => setShowCreateModal(true)}
                className="px-4 py-2 rounded-xl bg-gold-400 text-black hover:bg-gold-500 transition-all flex items-center gap-2 text-sm font-semibold"
              >
                <Plus className="w-4 h-4" /> Create Workspace
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Workspace List */}
            <div className="lg:col-span-1 space-y-4">
              {loading ? (
                <div className="text-center py-12"><Loader2 className="w-6 h-6 animate-spin text-gold-400 mx-auto" /></div>
              ) : workspaces.length === 0 ? (
                <div className="bg-[#111111] border border-white/5 rounded-2xl p-8 text-center">
                  <Users className="w-12 h-12 text-platinum-700 mx-auto mb-4" />
                  <p className="text-platinum-500 mb-4">No workspaces yet</p>
                  <button
                    onClick={() => setShowCreateModal(true)}
                    className="px-4 py-2 rounded-lg bg-gold-400/10 text-gold-400 hover:bg-gold-400/20 transition-all text-sm"
                  >
                    Create Your First Workspace
                  </button>
                </div>
              ) : (
                workspaces.map(ws => (
                  <motion.button
                    key={ws.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    onClick={() => fetchWorkspaceDetails(ws.id)}
                    className={`w-full p-4 rounded-xl text-left transition-all border-2 ${
                      selectedWorkspace?.id === ws.id
                        ? 'border-gold-400 bg-gold-400/10'
                        : 'border-white/5 hover:border-white/10 bg-[#111111]'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-gold-400/20 to-gold-600/20 flex items-center justify-center flex-shrink-0">
                        <Users className="w-6 h-6 text-gold-400" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-white truncate">{ws.name}</p>
                        <p className="text-xs text-platinum-500 truncate">{ws.book?.title}</p>
                        <div className="flex items-center gap-2 mt-2">
                          <span className="flex items-center gap-1 text-xs text-platinum-400">
                            {roleIcons[ws.userRole]}
                            {roleLabels[ws.userRole]}
                          </span>
                          <span className="text-platinum-600">•</span>
                          <span className="text-xs text-platinum-500">
                            {ws.members?.length || 0} members
                          </span>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-platinum-600 flex-shrink-0" />
                    </div>
                  </motion.button>
                ))
              )}
            </div>

            {/* Workspace Details */}
            <div className="lg:col-span-2">
              {selectedWorkspace ? (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-6"
                >
                  {/* Header */}
                  <div className="bg-[#111111] border border-white/5 rounded-2xl p-6">
                    <div className="flex items-start justify-between">
                      <div>
                        <h2 className="text-2xl font-bold text-white">{selectedWorkspace.name}</h2>
                        {selectedWorkspace.description && (
                          <p className="text-platinum-500 mt-1">{selectedWorkspace.description}</p>
                        )}
                        <p className="text-sm text-platinum-600 mt-2">Book: {selectedWorkspace.book?.title}</p>
                      </div>
                      {selectedWorkspace.isOwner && selectedWorkspace.inviteCode && (
                        <button
                          onClick={() => copyInviteCode(selectedWorkspace.inviteCode!)}
                          className="px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 transition-all flex items-center gap-2 text-sm"
                        >
                          <Copy className="w-4 h-4 text-platinum-400" />
                          <span className="text-platinum-400 font-mono">
                            {copiedCode ? 'Copied!' : selectedWorkspace.inviteCode}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Team Members */}
                  <div className="bg-[#111111] border border-white/5 rounded-2xl p-6">
                    <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                      <Users className="w-5 h-5 text-gold-400" /> Team ({(selectedWorkspace.members?.length || 0) + 1})
                    </h3>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      {/* Owner */}
                      <div className="p-3 rounded-xl bg-gold-400/10 border border-gold-400/20">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-gold-400 to-gold-600 flex items-center justify-center mb-2">
                          <span className="text-black font-bold">
                            {selectedWorkspace.owner?.name?.[0] || selectedWorkspace.owner?.email?.[0] || '?'}
                          </span>
                        </div>
                        <p className="font-medium text-sm text-white truncate">{selectedWorkspace.owner?.name || 'Owner'}</p>
                        <div className="flex items-center gap-1 text-xs text-gold-400 mt-1">
                          <Crown className="w-3 h-3" /> Owner
                        </div>
                      </div>
                      {/* Members */}
                      {selectedWorkspace.members?.map(m => (
                        <div key={m.id} className="p-3 rounded-xl bg-white/[0.03] border border-white/5">
                          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-platinum-600 to-platinum-700 flex items-center justify-center mb-2">
                            <span className="text-white font-bold text-sm">
                              {m.user?.name?.[0] || m.user?.email?.[0] || '?'}
                            </span>
                          </div>
                          <p className="font-medium text-sm text-white truncate">{m.user?.name || 'Member'}</p>
                          <div className="flex items-center gap-1 text-xs text-platinum-400 mt-1">
                            {roleIcons[m.role]} {roleLabels[m.role]}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Assets by Type */}
                  <div className="bg-[#111111] border border-white/5 rounded-2xl p-6">
                    <h3 className="text-lg font-semibold text-white mb-4">Shared Assets</h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {/* Backgrounds */}
                      <div className="p-4 rounded-xl bg-blue-500/5 border border-blue-500/10">
                        <div className="flex items-center gap-2 mb-3">
                          <ImageIcon className="w-5 h-5 text-blue-400" />
                          <span className="font-medium text-white">Backgrounds</span>
                        </div>
                        <p className="text-xs text-platinum-500 mb-3">Set designs & environments</p>
                        <button className="w-full px-3 py-2 rounded-lg bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 transition-all text-sm flex items-center justify-center gap-2">
                          <Upload className="w-4 h-4" /> Upload
                        </button>
                      </div>
                      {/* Characters */}
                      <div className="p-4 rounded-xl bg-pink-500/5 border border-pink-500/10">
                        <div className="flex items-center gap-2 mb-3">
                          <User className="w-5 h-5 text-pink-400" />
                          <span className="font-medium text-white">Characters</span>
                        </div>
                        <p className="text-xs text-platinum-500 mb-3">Character models & references</p>
                        <button className="w-full px-3 py-2 rounded-lg bg-pink-500/10 text-pink-400 hover:bg-pink-500/20 transition-all text-sm flex items-center justify-center gap-2">
                          <Upload className="w-4 h-4" /> Upload
                        </button>
                      </div>
                      {/* Audio */}
                      <div className="p-4 rounded-xl bg-green-500/5 border border-green-500/10">
                        <div className="flex items-center gap-2 mb-3">
                          <Music className="w-5 h-5 text-green-400" />
                          <span className="font-medium text-white">Score</span>
                        </div>
                        <p className="text-xs text-platinum-500 mb-3">Music & sound effects</p>
                        <button className="w-full px-3 py-2 rounded-lg bg-green-500/10 text-green-400 hover:bg-green-500/20 transition-all text-sm flex items-center justify-center gap-2">
                          <Upload className="w-4 h-4" /> Upload
                        </button>
                      </div>
                    </div>

                    {/* Asset List */}
                    {selectedWorkspace.assets && selectedWorkspace.assets.length > 0 && (
                      <div className="mt-6 space-y-2">
                        {selectedWorkspace.assets.map(asset => (
                          <div key={asset.id} className="flex items-center gap-3 p-3 rounded-lg bg-white/[0.02] border border-white/5">
                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                              asset.type === 'background' ? 'bg-blue-500/20' :
                              asset.type === 'character' ? 'bg-pink-500/20' : 'bg-green-500/20'
                            }`}>
                              {asset.type === 'background' ? <ImageIcon className="w-4 h-4 text-blue-400" /> :
                               asset.type === 'character' ? <User className="w-4 h-4 text-pink-400" /> :
                               <Music className="w-4 h-4 text-green-400" />}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-medium text-sm text-white truncate">{asset.name}</p>
                              <p className="text-xs text-platinum-600">v{asset.currentVersion} by {asset.createdBy?.name || 'Unknown'}</p>
                            </div>
                            <span className={`px-2 py-1 rounded-full text-xs flex items-center gap-1 ${statusColors[asset.status]}`}>
                              {statusIcons[asset.status]}
                              {asset.status.replace('_', ' ')}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </motion.div>
              ) : (
                <div className="bg-[#111111] border border-white/5 rounded-2xl p-12 text-center">
                  <Users className="w-16 h-16 text-platinum-700 mx-auto mb-4" />
                  <p className="text-platinum-500 text-lg">Select a workspace to view details</p>
                  <p className="text-platinum-600 text-sm mt-2">Or create a new one to start collaborating</p>
                </div>
              )}
            </div>
          </div>
        </main>
      </div>

      {/* Create Modal */}
      <AnimatePresence>
        {showCreateModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4"
            onClick={() => setShowCreateModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={e => e.stopPropagation()}
              className="bg-[#111111] border border-white/10 rounded-2xl p-6 w-full max-w-md"
            >
              <h3 className="text-xl font-bold text-white mb-4">Create Workspace</h3>
              <div className="space-y-4">
                <div>
                  <label className="text-sm text-platinum-400 mb-1 block">Workspace Name</label>
                  <input
                    type="text"
                    value={newWorkspace.name}
                    onChange={e => setNewWorkspace({ ...newWorkspace, name: e.target.value })}
                    placeholder="My Movie Project"
                    className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-platinum-600 focus:border-gold-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-sm text-platinum-400 mb-1 block">Description (optional)</label>
                  <textarea
                    value={newWorkspace.description}
                    onChange={e => setNewWorkspace({ ...newWorkspace, description: e.target.value })}
                    placeholder="Collaborating on..."
                    rows={2}
                    className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-platinum-600 focus:border-gold-400 focus:outline-none resize-none"
                  />
                </div>
                <div>
                  <label className="text-sm text-platinum-400 mb-1 block">Select Book</label>
                  <select
                    value={newWorkspace.bookId}
                    onChange={e => setNewWorkspace({ ...newWorkspace, bookId: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white focus:border-gold-400 focus:outline-none"
                  >
                    <option value="">Choose a book...</option>
                    {books.map(b => (
                      <option key={b.id} value={b.id}>{b.title}</option>
                    ))}
                  </select>
                </div>
                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => setShowCreateModal(false)}
                    className="flex-1 px-4 py-3 rounded-xl border border-white/10 text-platinum-400 hover:bg-white/5 transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleCreateWorkspace}
                    disabled={creating || !newWorkspace.name || !newWorkspace.bookId}
                    className="flex-1 px-4 py-3 rounded-xl bg-gold-400 text-black font-semibold hover:bg-gold-500 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                    Create
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Join Modal */}
      <AnimatePresence>
        {showJoinModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4"
            onClick={() => setShowJoinModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={e => e.stopPropagation()}
              className="bg-[#111111] border border-white/10 rounded-2xl p-6 w-full max-w-md"
            >
              <h3 className="text-xl font-bold text-white mb-4">Join Workspace</h3>
              <div className="space-y-4">
                <div>
                  <label className="text-sm text-platinum-400 mb-1 block">Invite Code</label>
                  <input
                    type="text"
                    value={inviteCode}
                    onChange={e => setInviteCode(e.target.value.toUpperCase())}
                    placeholder="ABC123"
                    maxLength={12}
                    className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-platinum-600 focus:border-gold-400 focus:outline-none font-mono text-center text-lg tracking-widest"
                  />
                </div>
                <div>
                  <label className="text-sm text-platinum-400 mb-1 block">Your Role</label>
                  <div className="grid grid-cols-2 gap-2">
                    {(['set_design', 'casting', 'score', 'viewer'] as const).map(role => (
                      <button
                        key={role}
                        onClick={() => setJoinRole(role)}
                        className={`p-3 rounded-xl text-left transition-all border ${
                          joinRole === role
                            ? 'border-gold-400 bg-gold-400/10'
                            : 'border-white/5 hover:border-white/10 bg-white/[0.02]'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          {roleIcons[role]}
                          <span className="text-sm font-medium text-white">{roleLabels[role]}</span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => setShowJoinModal(false)}
                    className="flex-1 px-4 py-3 rounded-xl border border-white/10 text-platinum-400 hover:bg-white/5 transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleJoinWorkspace}
                    disabled={joining || !inviteCode}
                    className="flex-1 px-4 py-3 rounded-xl bg-gold-400 text-black font-semibold hover:bg-gold-500 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {joining ? <Loader2 className="w-4 h-4 animate-spin" /> : <LinkIcon className="w-4 h-4" />}
                    Join
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
