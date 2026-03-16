'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Header } from '@/app/components/header';
import { Search, Crown, Users, X, Check, Calendar, Infinity } from 'lucide-react';

interface User {
  id: string;
  name: string | null;
  email: string;
  role: string;
  isVIP: boolean;
  vipType: string | null;
  vipExpiresAt: string | null;
  vipReason: string | null;
  subscriptionPlan: string;
  createdAt: string;
  _count: {
    books: number;
    projects: number;
  };
}

export default function AdminUsersPage() {
  const { data: session, status } = useSession() || {};
  const router = useRouter();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [vipOnly, setVipOnly] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [showVipModal, setShowVipModal] = useState(false);
  const [vipForm, setVipForm] = useState({
    vipType: 'limited' as 'limited' | 'forever',
    durationDays: 30,
    reason: '',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (status === 'loading') return;
    if (!session || (session.user as { role?: string })?.role !== 'admin') {
      router.push('/dashboard');
      return;
    }
    fetchUsers();
  }, [session, status, router, search, vipOnly]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (vipOnly) params.append('vipOnly', 'true');

      const res = await fetch(`/api/admin/users?${params}`);
      if (res.ok) {
        const data = await res.json();
        setUsers(data.users);
      }
    } catch (error) {
      console.error('Error fetching users:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleGrantVip = async () => {
    if (!selectedUser) return;
    setSaving(true);

    try {
      const res = await fetch(`/api/admin/users/${selectedUser.id}/vip`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(vipForm),
      });

      if (res.ok) {
        await fetchUsers();
        setShowVipModal(false);
        setSelectedUser(null);
        setVipForm({ vipType: 'limited', durationDays: 30, reason: '' });
      }
    } catch (error) {
      console.error('Error granting VIP:', error);
    } finally {
      setSaving(false);
    }
  };

  const handleRevokeVip = async (userId: string) => {
    if (!confirm('Are you sure you want to revoke VIP status?')) return;

    try {
      const res = await fetch(`/api/admin/users/${userId}/vip`, {
        method: 'DELETE',
      });

      if (res.ok) {
        await fetchUsers();
      }
    } catch (error) {
      console.error('Error revoking VIP:', error);
    }
  };

  if (status === 'loading') {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <div className="animate-pulse text-white/60">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      <Header />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white flex items-center gap-3">
            <Users className="w-8 h-8 text-amber-400" />
            User Management
          </h1>
          <p className="text-white/60 mt-2">Manage users and VIP access</p>
        </div>

        {/* Filters */}
        <div className="bg-white/5 rounded-xl p-4 mb-6 border border-white/10">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-white/40" />
              <input
                type="text"
                placeholder="Search by email or name..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white placeholder:text-white/40 focus:outline-none focus:border-amber-500/50"
              />
            </div>
            <button
              onClick={() => setVipOnly(!vipOnly)}
              className={`px-4 py-2 rounded-lg flex items-center gap-2 transition-colors ${
                vipOnly
                  ? 'bg-amber-500 text-black'
                  : 'bg-white/5 text-white border border-white/10 hover:border-amber-500/50'
              }`}
            >
              <Crown className="w-4 h-4" />
              VIP Only
            </button>
          </div>
        </div>

        {/* Users Table */}
        <div className="bg-white/5 rounded-xl border border-white/10 overflow-hidden">
          {loading ? (
            <div className="p-8 text-center text-white/60">Loading users...</div>
          ) : users.length === 0 ? (
            <div className="p-8 text-center text-white/60">No users found</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-white/10">
                    <th className="px-4 py-3 text-left text-sm font-medium text-white/60">User</th>
                    <th className="px-4 py-3 text-left text-sm font-medium text-white/60">Role</th>
                    <th className="px-4 py-3 text-left text-sm font-medium text-white/60">VIP Status</th>
                    <th className="px-4 py-3 text-left text-sm font-medium text-white/60">Stats</th>
                    <th className="px-4 py-3 text-left text-sm font-medium text-white/60">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {users.map((user) => (
                    <tr key={user.id} className="hover:bg-white/5 transition-colors">
                      <td className="px-4 py-4">
                        <div>
                          <p className="text-white font-medium">{user.name || 'Unnamed'}</p>
                          <p className="text-white/60 text-sm">{user.email}</p>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <span className={`px-2 py-1 rounded text-xs font-medium ${
                          user.role === 'admin'
                            ? 'bg-red-500/20 text-red-400'
                            : user.role === 'author'
                            ? 'bg-purple-500/20 text-purple-400'
                            : 'bg-white/10 text-white/60'
                        }`}>
                          {user.role}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        {user.isVIP ? (
                          <div className="flex items-center gap-2">
                            <Crown className="w-4 h-4 text-amber-400" />
                            <div>
                              <span className="text-amber-400 font-medium">
                                {user.vipType === 'forever' ? 'Forever' : 'Limited'}
                              </span>
                              {user.vipType === 'limited' && user.vipExpiresAt && (
                                <p className="text-xs text-white/40">
                                  Until {new Date(user.vipExpiresAt).toLocaleDateString()}
                                </p>
                              )}
                              {user.vipReason && (
                                <p className="text-xs text-white/40 truncate max-w-[150px]">
                                  {user.vipReason}
                                </p>
                              )}
                            </div>
                          </div>
                        ) : (
                          <span className="text-white/40">—</span>
                        )}
                      </td>
                      <td className="px-4 py-4">
                        <div className="text-sm text-white/60">
                          <p>{user._count.books} books</p>
                          <p>{user._count.projects} projects</p>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex gap-2">
                          {user.isVIP ? (
                            <button
                              onClick={() => handleRevokeVip(user.id)}
                              className="px-3 py-1.5 bg-red-500/20 text-red-400 rounded-lg text-sm hover:bg-red-500/30 transition-colors"
                            >
                              Revoke VIP
                            </button>
                          ) : (
                            <button
                              onClick={() => {
                                setSelectedUser(user);
                                setShowVipModal(true);
                              }}
                              className="px-3 py-1.5 bg-amber-500/20 text-amber-400 rounded-lg text-sm hover:bg-amber-500/30 transition-colors flex items-center gap-1"
                            >
                              <Crown className="w-3 h-3" />
                              Grant VIP
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      {/* VIP Modal */}
      {showVipModal && selectedUser && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
          <div className="bg-[#1a1a1a] rounded-2xl p-6 max-w-md w-full border border-white/10">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <Crown className="w-5 h-5 text-amber-400" />
                Grant VIP Access
              </h2>
              <button
                onClick={() => setShowVipModal(false)}
                className="text-white/60 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <p className="text-white/60 text-sm">Granting VIP to:</p>
                <p className="text-white font-medium">{selectedUser.email}</p>
              </div>

              {/* VIP Type */}
              <div>
                <label className="block text-sm font-medium text-white/80 mb-2">
                  VIP Type
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => setVipForm({ ...vipForm, vipType: 'limited' })}
                    className={`p-3 rounded-lg border flex items-center justify-center gap-2 transition-colors ${
                      vipForm.vipType === 'limited'
                        ? 'border-amber-500 bg-amber-500/10 text-amber-400'
                        : 'border-white/10 text-white/60 hover:border-white/20'
                    }`}
                  >
                    <Calendar className="w-4 h-4" />
                    Limited Time
                  </button>
                  <button
                    onClick={() => setVipForm({ ...vipForm, vipType: 'forever' })}
                    className={`p-3 rounded-lg border flex items-center justify-center gap-2 transition-colors ${
                      vipForm.vipType === 'forever'
                        ? 'border-amber-500 bg-amber-500/10 text-amber-400'
                        : 'border-white/10 text-white/60 hover:border-white/20'
                    }`}
                  >
                    <Infinity className="w-4 h-4" />
                    Forever
                  </button>
                </div>
              </div>

              {/* Duration (if limited) */}
              {vipForm.vipType === 'limited' && (
                <div>
                  <label className="block text-sm font-medium text-white/80 mb-2">
                    Duration (days)
                  </label>
                  <input
                    type="number"
                    value={vipForm.durationDays}
                    onChange={(e) => setVipForm({ ...vipForm, durationDays: parseInt(e.target.value) || 1 })}
                    min={1}
                    className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:border-amber-500/50"
                  />
                  <div className="flex gap-2 mt-2">
                    {[7, 30, 90, 365].map((days) => (
                      <button
                        key={days}
                        onClick={() => setVipForm({ ...vipForm, durationDays: days })}
                        className="px-2 py-1 text-xs bg-white/5 rounded text-white/60 hover:bg-white/10"
                      >
                        {days} days
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Reason */}
              <div>
                <label className="block text-sm font-medium text-white/80 mb-2">
                  Reason (optional)
                </label>
                <input
                  type="text"
                  value={vipForm.reason}
                  onChange={(e) => setVipForm({ ...vipForm, reason: e.target.value })}
                  placeholder="e.g., Beta tester, Early supporter, Contest winner"
                  className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white placeholder:text-white/40 focus:outline-none focus:border-amber-500/50"
                />
              </div>

              <button
                onClick={handleGrantVip}
                disabled={saving}
                className="w-full py-3 bg-gradient-to-r from-amber-500 to-amber-600 text-black font-bold rounded-lg hover:from-amber-400 hover:to-amber-500 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {saving ? (
                  'Saving...'
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    Grant VIP Access
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
