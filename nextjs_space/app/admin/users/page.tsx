'use client';

import { useState, useEffect, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Header } from '@/app/components/header';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search, Crown, Users, X, Check, Calendar, Infinity,
  Mail, Gift, Shield, ChevronDown, Pencil, Trash2,
  Send, Filter, Eye, CreditCard, Star, Sparkles, Zap,
  UserPlus, Clock, AlertTriangle, RefreshCw, FileText,
  Download, ExternalLink, BarChart3, Map, BookOpen, Palette, Film, Layers,
  Smartphone, MessageSquare, Copy, Phone, Lightbulb, TrendingUp, ListTodo, Settings, DollarSign,
} from 'lucide-react';

// ── Types ────────────────────────────────────────────────
interface UserRecord {
  id: string;
  name: string | null;
  email: string;
  role: string;
  isVIP: boolean;
  vipType: string | null;
  vipExpiresAt: string | null;
  vipReason: string | null;
  subscriptionPlan: string;
  subscriptionStatus: string | null;
  credits: number;
  createdAt: string;
  _count: { books: number; projects: number };
}

interface Invite {
  id: string;
  email: string;
  phone: string | null;
  tier: string;
  discountPercent: number;
  message: string | null;
  code: string;
  status: string;
  deliveryMethod: string;
  expiresAt: string | null;
  createdAt: string;
  redeemedAt: string | null;
}

type Tab = 'users' | 'invites' | 'files' | 'issues' | 'errors' | 'waitlist' | 'settings';

interface WaitlistEntry {
  id: string;
  email: string;
  name: string | null;
  interest: string;
  source: string;
  createdAt: string;
}

interface IssueReport {
  id: string;
  userId: string;
  category: string;
  subject: string;
  description: string;
  pageUrl: string | null;
  screenshotPath: string | null;
  browserInfo: string | null;
  status: string;
  adminNotes: string | null;
  createdAt: string;
  updatedAt: string;
  user: { id: string; name: string | null; email: string; subscriptionPlan: string };
}

interface SiteFile {
  id: string;
  name: string;
  description: string;
  type: string;
  icon: React.ReactNode;
  downloadUrl: string;
  previewUrl?: string;
  category: 'report' | 'marketing' | 'branding';
}

const PLAN_COLORS: Record<string, string> = {
  dreamer: 'bg-white/10 text-white/60',
  storyteller: 'bg-amber-500/20 text-amber-400',
  visionary: 'bg-purple-500/20 text-purple-400',
  studio: 'bg-emerald-500/20 text-emerald-400',
};

const PLAN_ICONS: Record<string, React.ReactNode> = {
  dreamer: <Star className="w-3 h-3" />,
  storyteller: <Sparkles className="w-3 h-3" />,
  visionary: <Crown className="w-3 h-3" />,
  studio: <Zap className="w-3 h-3" />,
};

const TIER_LABELS: Record<string, string> = {
  storyteller: 'Storyteller ($12.99/mo)',
  visionary: 'Visionary ($29.99/mo)',
  studio: 'Studio ($59.99/mo)',
  vip_limited: 'VIP All-Access (Limited)',
  vip_forever: 'VIP All-Access (Lifetime)',
};

// ── Main Component ───────────────────────────────────────
export default function AdminUsersPage() {
  const { data: session, status } = useSession() || {};
  const router = useRouter();
  const [tab, setTab] = useState<Tab>('users');

  // Users state
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [vipOnly, setVipOnly] = useState(false);
  const [planFilter, setPlanFilter] = useState('all');
  const [roleFilter, setRoleFilter] = useState('all');
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });

  // Edit user modal
  const [editUser, setEditUser] = useState<UserRecord | null>(null);
  const [editForm, setEditForm] = useState({
    subscriptionPlan: '',
    role: '',
    credits: 0,
    isVIP: false,
    vipType: 'limited' as string,
    vipReason: '',
  });
  const [saving, setSaving] = useState(false);

  // Invite state
  const [invites, setInvites] = useState<Invite[]>([]);
  const [inviteLoading, setInviteLoading] = useState(false);
  const [showInviteForm, setShowInviteForm] = useState(false);
  const [inviteForm, setInviteForm] = useState({
    email: '',
    phone: '',
    tier: 'vip_forever',
    discountPercent: 100,
    message: '',
    expiresInDays: 0,
    deliveryMethod: 'text' as 'email' | 'text' | 'both',
  });
  const [sendingInvite, setSendingInvite] = useState(false);
  const [inviteSuccess, setInviteSuccess] = useState('');
  const [inviteError, setInviteError] = useState('');
  const [lastSmsBody, setLastSmsBody] = useState('');
  const [lastRedeemUrl, setLastRedeemUrl] = useState('');
  const [showSmsPreview, setShowSmsPreview] = useState(false);
  const [copiedSms, setCopiedSms] = useState(false);

  // Issues state
  const [issues, setIssues] = useState<IssueReport[]>([]);
  const [issuesLoading, setIssuesLoading] = useState(false);
  const [issueFilter, setIssueFilter] = useState('all');
  const [expandedIssue, setExpandedIssue] = useState<string | null>(null);
  const [editingNotes, setEditingNotes] = useState<string | null>(null);
  const [notesValue, setNotesValue] = useState('');

  // Errors dashboard state
  interface ErrorDashData {
    stats: { totalProjects: number; totalFailed: number; totalCompleted: number; totalGenerating: number; failureRate: string };
    failedProjects: Array<{ id: string; title: string; status: string; errorMessage: string | null; videoUrl: string | null; videoQuality: string; createdAt: string; updatedAt: string; totalCost: number; user: { id: string; name: string | null; email: string; subscriptionPlan: string }; book: { id: string; title: string } }>;
    failedChapters: Array<{ id: string; chapterIndex: number; chapterTitle: string; status: string; errorMessage: string | null; videoUrl: string | null; createdAt: string; fullMovie: { id: string; title: string; status: string; user: { id: string; name: string | null; email: string; subscriptionPlan: string }; book: { id: string; title: string } } }>;
    topErrors: Array<{ message: string; count: number }>;
    recentRefunds: Array<{ id: string; amount: number; description: string; createdAt: string; user: { id: string; name: string | null; email: string } }>;
  }
  const [errorData, setErrorData] = useState<ErrorDashData | null>(null);
  const [errorsLoading, setErrorsLoading] = useState(false);

  // Site settings state
  const [siteSettings, setSiteSettings] = useState<Record<string, string>>({});
  const [settingsLoading, setSettingsLoading] = useState(false);
  const [waitlistEntries, setWaitlistEntries] = useState<WaitlistEntry[]>([]);
  const [waitlistCount, setWaitlistCount] = useState(0);
  const [errorDays, setErrorDays] = useState(7);
  const [expandedError, setExpandedError] = useState<string | null>(null);
  const [refunding, setRefunding] = useState<string | null>(null);
  const [retrying, setRetrying] = useState<string | null>(null);

  useEffect(() => {
    if (status === 'loading') return;
    if (!session || (session.user as { role?: string })?.role !== 'admin') {
      router.push('/dashboard');
      return;
    }
  }, [session, status, router]);

  // Fetch users
  const fetchUsers = useCallback(async (page = 1) => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (vipOnly) params.append('vipOnly', 'true');
      if (planFilter !== 'all') params.append('plan', planFilter);
      if (roleFilter !== 'all') params.append('role', roleFilter);
      params.append('page', String(page));
      params.append('limit', '50');

      const res = await fetch(`/api/admin/users?${params}`);
      if (res.ok) {
        const data = await res.json();
        setUsers(data.users);
        setPagination(data.pagination);
      }
    } catch (error) {
      console.error('Error fetching users:', error);
    } finally {
      setLoading(false);
    }
  }, [search, vipOnly, planFilter, roleFilter]);

  useEffect(() => {
    if (status !== 'loading' && session && (session.user as { role?: string })?.role === 'admin') {
      fetchUsers();
    }
  }, [fetchUsers, status, session]);

  // Fetch invites
  const fetchInvites = useCallback(async () => {
    try {
      setInviteLoading(true);
      const res = await fetch('/api/admin/invites');
      if (res.ok) {
        const data = await res.json();
        setInvites(data.invites);
      }
    } catch (error) {
      console.error('Error fetching invites:', error);
    } finally {
      setInviteLoading(false);
    }
  }, []);

  useEffect(() => {
    if (tab === 'invites' && session) fetchInvites();
  }, [tab, fetchInvites, session]);

  // Fetch issues
  const fetchIssues = useCallback(async () => {
    try {
      setIssuesLoading(true);
      const res = await fetch('/api/admin/issues');
      if (res.ok) {
        const data = await res.json();
        setIssues(data);
      }
    } catch (error) {
      console.error('Error fetching issues:', error);
    } finally {
      setIssuesLoading(false);
    }
  }, []);

  useEffect(() => {
    if (tab === 'issues' && session) fetchIssues();
  }, [tab, fetchIssues, session]);

  const updateIssueStatus = async (id: string, newStatus: string) => {
    try {
      const res = await fetch(`/api/admin/issues/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        setIssues(prev => prev.map(i => i.id === id ? { ...i, status: newStatus } : i));
      }
    } catch (error) {
      console.error('Error updating issue:', error);
    }
  };

  const saveAdminNotes = async (id: string) => {
    try {
      const res = await fetch(`/api/admin/issues/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adminNotes: notesValue }),
      });
      if (res.ok) {
        setIssues(prev => prev.map(i => i.id === id ? { ...i, adminNotes: notesValue } : i));
        setEditingNotes(null);
      }
    } catch (error) {
      console.error('Error saving notes:', error);
    }
  };

  const deleteIssue = async (id: string) => {
    if (!confirm('Delete this report permanently?')) return;
    try {
      const res = await fetch(`/api/admin/issues/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setIssues(prev => prev.filter(i => i.id !== id));
      }
    } catch (error) {
      console.error('Error deleting issue:', error);
    }
  };

  // ── Error Dashboard functions ──
  const fetchErrors = useCallback(async () => {
    try {
      setErrorsLoading(true);
      const res = await fetch(`/api/admin/errors?days=${errorDays}`);
      if (res.ok) {
        const data = await res.json();
        setErrorData(data);
      }
    } catch (error) {
      console.error('Error fetching error dashboard:', error);
    } finally {
      setErrorsLoading(false);
    }
  }, [errorDays]);

  useEffect(() => {
    if (tab === 'errors' && session) fetchErrors();
  }, [tab, fetchErrors, session]);

  // Fetch site settings
  const fetchSiteSettings = useCallback(async () => {
    setSettingsLoading(true);
    try {
      const res = await fetch('/api/admin/site-settings');
      if (res.ok) setSiteSettings(await res.json());
    } catch (e) { console.error('Failed to fetch site settings', e); }
    finally { setSettingsLoading(false); }
  }, []);

  useEffect(() => {
    if (tab === 'settings' && session) fetchSiteSettings();
  }, [tab, fetchSiteSettings, session]);

  const fetchWaitlist = useCallback(async () => {
    try {
      const res = await fetch('/api/waitlist?detail=true');
      const data = await res.json();
      setWaitlistEntries(data.entries || []);
      setWaitlistCount(data.count || 0);
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    if (tab === 'waitlist' && session) fetchWaitlist();
  }, [tab, fetchWaitlist, session]);

  const toggleSiteSetting = async (key: string) => {
    const current = siteSettings[key] === 'true';
    const newValue = (!current).toString();
    setSiteSettings((prev) => ({ ...prev, [key]: newValue }));
    try {
      await fetch('/api/admin/site-settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key, value: newValue }),
      });
    } catch (e) {
      // Revert on error
      setSiteSettings((prev) => ({ ...prev, [key]: current.toString() }));
    }
  };

  const handleRefund = async (id: string, type: 'project' | 'chapter') => {
    if (!confirm(`Refund 50 credits and DELETE the video for this ${type}? This cannot be undone.`)) return;
    setRefunding(id);
    try {
      const res = await fetch(`/api/admin/errors/${id}/refund`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, deleteVideo: true }),
      });
      if (res.ok) {
        const data = await res.json();
        alert(`Refunded ${data.refundAmount} credits. New balance: ${data.newBalance}. Video deleted: ${data.videoDeleted}`);
        fetchErrors();
      } else {
        const err = await res.json();
        alert(`Refund failed: ${err.error}`);
      }
    } catch {
      alert('Refund request failed');
    } finally {
      setRefunding(null);
    }
  };

  const handleRetry = async (id: string, type: 'project' | 'chapter') => {
    if (!confirm(`Reset this ${type} so the user can retry generation?`)) return;
    setRetrying(id);
    try {
      const res = await fetch(`/api/admin/errors/${id}/retry`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type }),
      });
      if (res.ok) {
        fetchErrors();
      } else {
        const err = await res.json();
        alert(`Retry reset failed: ${err.error}`);
      }
    } catch {
      alert('Retry request failed');
    } finally {
      setRetrying(null);
    }
  };

  // Open edit modal
  const openEdit = (user: UserRecord) => {
    setEditUser(user);
    setEditForm({
      subscriptionPlan: user.subscriptionPlan,
      role: user.role,
      credits: user.credits,
      isVIP: user.isVIP,
      vipType: user.vipType || 'limited',
      vipReason: user.vipReason || '',
    });
  };

  // Save edit
  const handleSaveEdit = async () => {
    if (!editUser) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/users/${editUser.id}/tier`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editForm),
      });
      if (res.ok) {
        await fetchUsers(pagination.page);
        setEditUser(null);
      } else {
        const err = await res.json();
        alert(err.error || 'Failed to update');
      }
    } catch (error) {
      console.error('Error saving:', error);
    } finally {
      setSaving(false);
    }
  };

  // Send invite
  const handleSendInvite = async () => {
    setSendingInvite(true);
    setInviteError('');
    setInviteSuccess('');
    setLastSmsBody('');
    setLastRedeemUrl('');
    setShowSmsPreview(false);
    setCopiedSms(false);
    try {
      const res = await fetch('/api/admin/invites', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(inviteForm),
      });
      const data = await res.json();
      if (res.ok) {
        const recipient = inviteForm.phone || inviteForm.email;
        setInviteSuccess(`Invite created for ${recipient}! Code: ${data.invite.code}`);
        if (data.smsBody) {
          setLastSmsBody(data.smsBody);
          setLastRedeemUrl(data.redeemUrl || '');
          setShowSmsPreview(true);
        }
        setInviteForm({ email: '', phone: '', tier: 'vip_forever', discountPercent: 100, message: '', expiresInDays: 0, deliveryMethod: 'text' });
        await fetchInvites();
      } else {
        setInviteError(data.error || 'Failed to send invite');
      }
    } catch (error) {
      console.error('Error sending invite:', error);
      setInviteError('Network error');
    } finally {
      setSendingInvite(false);
    }
  };

  // Copy SMS text to clipboard
  const handleCopySms = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedSms(true);
      setTimeout(() => setCopiedSms(false), 2000);
    } catch {
      // Fallback for older browsers
      const textarea = document.createElement('textarea');
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopiedSms(true);
      setTimeout(() => setCopiedSms(false), 2000);
    }
  };

  // Generate SMS URI for native messaging
  const getSmsUri = (phone: string, body: string) => {
    const cleanPhone = phone.replace(/\D/g, '');
    const encodedBody = encodeURIComponent(body);
    // Use ; for iOS, ? for Android — & is universal fallback
    return `sms:${cleanPhone}?&body=${encodedBody}`;
  };

  // Build SMS body for an existing invite
  const buildSmsForInvite = (inv: Invite) => {
    const appUrl = typeof window !== 'undefined' ? window.location.origin : 'https://semonasdreams.com';
    const redeemUrl = `${appUrl}/signup?invite=${inv.code}`;
    const tierLabels: Record<string, string> = {
      storyteller: 'Storyteller ($12.99/mo)',
      visionary: 'Visionary ($29.99/mo)',
      studio: 'Studio ($59.99/mo)',
      vip_limited: 'VIP All-Access (Limited Time)',
      vip_forever: 'VIP All-Access (Lifetime)',
    };
    const tierLabel = tierLabels[inv.tier] || inv.tier;
    const discountText = inv.discountPercent === 100
      ? '\n🎁 Completely FREE — no payment required!'
      : inv.discountPercent > 0
        ? `\n🎁 ${inv.discountPercent}% OFF — a special discount just for you!`
        : '';
    const personalNote = inv.message ? `\n\n"${inv.message}"` : '';
    return `Hey! ✨ It's Tone!\n\nI'm personally inviting you to join Semona's Dreams 🎬 — an amazing AI platform that turns your favorite books into cinematic movie experiences.\n\nYour exclusive access: ${tierLabel}${discountText}${personalNote}\n\nTap here to join: ${redeemUrl}\n\nYour invite code: ${inv.code}\n\nWelcome to the family! 🤗\n— Tone`;
  };

  // Revoke invite
  const handleRevokeInvite = async (id: string) => {
    if (!confirm('Revoke this invite?')) return;
    try {
      await fetch(`/api/admin/invites/${id}`, { method: 'DELETE' });
      await fetchInvites();
    } catch (error) {
      console.error('Error revoking invite:', error);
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

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-white flex items-center gap-3">
            <Shield className="w-8 h-8 text-amber-400" />
            Admin Command Center
          </h1>
          <p className="text-white/60 mt-1">Manage accounts, invites, and site documents</p>
        </div>

        {/* ═══════════ Section Tabs (page-internal views) ═══════════ */}
        <div className="mb-3">
          <div className="text-[10px] uppercase tracking-[0.18em] text-white/40 font-semibold mb-2 px-1">
            Command Center
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              { key: 'users', label: `Accounts`, count: pagination.total, icon: Users, activeClass: 'from-amber-500 to-amber-600 text-black', hoverClass: 'hover:border-amber-500/30 hover:text-amber-300' },
              { key: 'invites', label: 'Invites', icon: Gift, activeClass: 'from-amber-500 to-amber-600 text-black', hoverClass: 'hover:border-amber-500/30 hover:text-amber-300' },
              { key: 'files', label: 'Site Files', icon: FileText, activeClass: 'from-amber-500 to-amber-600 text-black', hoverClass: 'hover:border-amber-500/30 hover:text-amber-300' },
              { key: 'issues', label: 'Issues', icon: AlertTriangle, badge: issues.filter(i => i.status === 'open').length, badgeClass: 'bg-red-500 text-white', activeClass: 'from-amber-500 to-amber-600 text-black', hoverClass: 'hover:border-amber-500/30 hover:text-amber-300' },
              { key: 'errors', label: 'Errors', icon: BarChart3, badge: errorData && parseInt(errorData.stats.failureRate) > 10 ? '!' : 0, badgeClass: 'bg-red-500 text-white', activeClass: 'from-red-500 to-red-600 text-white', hoverClass: 'hover:border-red-500/30 hover:text-red-300' },
              { key: 'waitlist', label: 'Waitlist', count: waitlistCount, icon: Mail, activeClass: 'from-amber-500 to-amber-600 text-black', hoverClass: 'hover:border-amber-500/30 hover:text-amber-300' },
              { key: 'settings', label: 'Settings', icon: Settings, activeClass: 'from-amber-500 to-amber-600 text-black', hoverClass: 'hover:border-amber-500/30 hover:text-amber-300' },
            ].map((t) => {
              const Icon = t.icon;
              const active = tab === t.key;
              return (
                <button
                  key={t.key}
                  onClick={() => setTab(t.key as any)}
                  className={`h-10 px-4 rounded-lg flex items-center gap-2 text-sm font-medium transition-all whitespace-nowrap ${
                    active
                      ? `bg-gradient-to-r ${t.activeClass} shadow-md shadow-black/30`
                      : `bg-white/[0.04] text-white/70 border border-white/10 ${t.hoverClass}`
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{t.label}</span>
                  {typeof t.count === 'number' && (
                    <span className={`ml-0.5 px-1.5 py-0.5 text-[10px] rounded-md font-semibold ${active ? 'bg-black/20 text-black/80' : 'bg-white/10 text-white/70'}`}>
                      {t.count}
                    </span>
                  )}
                  {!!t.badge && (
                    <span className={`ml-0.5 min-w-[18px] h-[18px] px-1 flex items-center justify-center text-[10px] rounded-full font-bold ${t.badgeClass}`}>
                      {t.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* ═══════════ External Tools (link to other admin pages) ═══════════ */}
        <div className="mb-6">
          <div className="text-[10px] uppercase tracking-[0.18em] text-white/40 font-semibold mb-2 px-1">
            Tools
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              { href: '/admin/social', label: 'Social Hub', icon: Layers, color: 'pink' },
              { href: '/admin/todos', label: 'TODO List', icon: ListTodo, color: 'gold' },
              { href: '/admin/ideas', label: 'Ideas', icon: Lightbulb, color: 'purple' },
              { href: '/admin/financials', label: 'P&L', icon: TrendingUp, color: 'emerald' },
            ].map((link) => {
              const Icon = link.icon;
              const colorMap: Record<string, string> = {
                pink: 'text-pink-400 hover:border-pink-500/40 hover:bg-pink-500/10 hover:text-pink-300',
                gold: 'text-[#D4AF37] hover:border-[#D4AF37]/40 hover:bg-[#D4AF37]/10 hover:text-[#F0C75E]',
                purple: 'text-purple-400 hover:border-purple-500/40 hover:bg-purple-500/10 hover:text-purple-300',
                emerald: 'text-emerald-400 hover:border-emerald-500/40 hover:bg-emerald-500/10 hover:text-emerald-300',
              };
              return (
                <a
                  key={link.href}
                  href={link.href}
                  className={`h-10 px-4 rounded-lg flex items-center gap-2 text-sm font-medium bg-white/[0.04] border border-white/10 transition-all whitespace-nowrap ${colorMap[link.color]}`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{link.label}</span>
                </a>
              );
            })}
          </div>
        </div>

        {/* ═══════════ USERS TAB ═══════════ */}
        {tab === 'users' && (
          <div>
            {/* Filters */}
            <div className="bg-white/5 rounded-xl p-4 mb-5 border border-white/10">
              <div className="flex flex-col sm:flex-row gap-3">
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
                <select
                  value={planFilter}
                  onChange={(e) => setPlanFilter(e.target.value)}
                  className="px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:border-amber-500/50"
                >
                  <option value="all">All Plans</option>
                  <option value="dreamer">Dreamer</option>
                  <option value="storyteller">Storyteller</option>
                  <option value="visionary">Visionary</option>
                  <option value="studio">Studio</option>
                </select>
                <select
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                  className="px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:border-amber-500/50"
                >
                  <option value="all">All Roles</option>
                  <option value="user">User</option>
                  <option value="author">Author</option>
                  <option value="admin">Admin</option>
                </select>
                <button
                  onClick={() => setVipOnly(!vipOnly)}
                  className={`px-4 py-2 rounded-lg flex items-center gap-2 transition-colors whitespace-nowrap ${
                    vipOnly
                      ? 'bg-amber-500 text-black font-medium'
                      : 'bg-white/5 text-white/60 border border-white/10 hover:border-amber-500/50'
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
                      <tr className="border-b border-white/10 text-left">
                        <th className="px-4 py-3 text-sm font-medium text-white/60">User</th>
                        <th className="px-4 py-3 text-sm font-medium text-white/60">Plan</th>
                        <th className="px-4 py-3 text-sm font-medium text-white/60">Role</th>
                        <th className="px-4 py-3 text-sm font-medium text-white/60">VIP</th>
                        <th className="px-4 py-3 text-sm font-medium text-white/60">Credits</th>
                        <th className="px-4 py-3 text-sm font-medium text-white/60">Stats</th>
                        <th className="px-4 py-3 text-sm font-medium text-white/60">Joined</th>
                        <th className="px-4 py-3 text-sm font-medium text-white/60">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {users.map((user) => (
                        <tr key={user.id} className="hover:bg-white/[0.03] transition-colors">
                          <td className="px-4 py-3">
                            <p className="text-white font-medium text-sm">{user.name || 'Unnamed'}</p>
                            <p className="text-white/50 text-xs">{user.email}</p>
                          </td>
                          <td className="px-4 py-3">
                            <span className={`px-2 py-1 rounded text-xs font-medium inline-flex items-center gap-1 ${PLAN_COLORS[user.subscriptionPlan] || 'bg-white/10 text-white/60'}`}>
                              {PLAN_ICONS[user.subscriptionPlan]}
                              {user.subscriptionPlan}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <span className={`px-2 py-1 rounded text-xs font-medium ${
                              user.role === 'admin' ? 'bg-red-500/20 text-red-400'
                              : user.role === 'author' ? 'bg-purple-500/20 text-purple-400'
                              : 'bg-white/10 text-white/60'
                            }`}>{user.role}</span>
                          </td>
                          <td className="px-4 py-3">
                            {user.isVIP ? (
                              <div className="flex items-center gap-1">
                                <Crown className="w-4 h-4 text-amber-400" />
                                <span className="text-amber-400 text-xs font-medium">
                                  {user.vipType === 'forever' ? '∞' : 'Ltd'}
                                </span>
                              </div>
                            ) : (
                              <span className="text-white/30 text-xs">—</span>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <span className="text-white/70 text-sm">{user.credits}</span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="text-xs text-white/50">
                              <span>{user._count.books}B</span>
                              <span className="mx-1">·</span>
                              <span>{user._count.projects}P</span>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <span className="text-white/50 text-xs">
                              {new Date(user.createdAt).toLocaleDateString()}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <button
                              onClick={() => openEdit(user)}
                              className="px-3 py-1.5 bg-amber-500/20 text-amber-400 rounded-lg text-xs hover:bg-amber-500/30 transition-colors flex items-center gap-1"
                            >
                              <Pencil className="w-3 h-3" />
                              Edit
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Pagination */}
              {pagination.totalPages > 1 && (
                <div className="flex items-center justify-between px-4 py-3 border-t border-white/10">
                  <p className="text-sm text-white/50">
                    Showing {users.length} of {pagination.total} users
                  </p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => fetchUsers(pagination.page - 1)}
                      disabled={pagination.page <= 1}
                      className="px-3 py-1 bg-white/5 rounded text-white/60 text-sm disabled:opacity-30 hover:bg-white/10"
                    >
                      Previous
                    </button>
                    <span className="px-3 py-1 text-white/50 text-sm">
                      {pagination.page} / {pagination.totalPages}
                    </span>
                    <button
                      onClick={() => fetchUsers(pagination.page + 1)}
                      disabled={pagination.page >= pagination.totalPages}
                      className="px-3 py-1 bg-white/5 rounded text-white/60 text-sm disabled:opacity-30 hover:bg-white/10"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ═══════════ INVITES TAB ═══════════ */}
        {tab === 'invites' && (
          <div>
            {/* Send New Invite */}
            <div className="mb-6">
              <button
                onClick={() => { setShowInviteForm(!showInviteForm); setInviteSuccess(''); setInviteError(''); }}
                className="px-5 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 text-black font-bold rounded-lg hover:from-amber-400 hover:to-amber-500 transition-all flex items-center gap-2"
              >
                <UserPlus className="w-4 h-4" />
                Send New F&F Invite
              </button>
            </div>

            <AnimatePresence>
              {showInviteForm && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden mb-6"
                >
                  <div className="bg-gradient-to-br from-amber-500/10 to-amber-900/10 rounded-xl p-6 border border-amber-500/20">
                    <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                      <Gift className="w-5 h-5 text-amber-400" />
                      Friends & Family Invite
                    </h3>

                    {/* Delivery Method Toggle */}
                    <div className="mb-5">
                      <label className="block text-sm font-medium text-white/80 mb-2">How do you want to send it?</label>
                      <div className="flex gap-2">
                        {[
                          { value: 'text', label: 'Text Message', icon: Smartphone },
                          { value: 'email', label: 'Email', icon: Mail },
                          { value: 'both', label: 'Both', icon: Send },
                        ].map(({ value, label, icon: Icon }) => (
                          <button
                            key={value}
                            onClick={() => setInviteForm({ ...inviteForm, deliveryMethod: value as 'email' | 'text' | 'both' })}
                            className={`flex-1 px-4 py-2.5 rounded-lg flex items-center justify-center gap-2 text-sm font-medium transition-all ${
                              inviteForm.deliveryMethod === value
                                ? 'bg-amber-500 text-black'
                                : 'bg-white/5 text-white/60 border border-white/10 hover:border-amber-500/30'
                            }`}
                          >
                            <Icon className="w-4 h-4" />
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Phone Number - shown for text and both */}
                      {(inviteForm.deliveryMethod === 'text' || inviteForm.deliveryMethod === 'both') && (
                        <div>
                          <label className="block text-sm font-medium text-white/80 mb-1">
                            <Phone className="w-3.5 h-3.5 inline mr-1" />
                            Phone Number *
                          </label>
                          <input
                            type="tel"
                            value={inviteForm.phone}
                            onChange={(e) => setInviteForm({ ...inviteForm, phone: e.target.value })}
                            placeholder="(555) 123-4567"
                            className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-lg text-white placeholder:text-white/40 focus:outline-none focus:border-amber-500/50"
                          />
                          <p className="text-xs text-white/40 mt-1">Include area code</p>
                        </div>
                      )}

                      {/* Email - shown for email and both */}
                      {(inviteForm.deliveryMethod === 'email' || inviteForm.deliveryMethod === 'both') && (
                        <div>
                          <label className="block text-sm font-medium text-white/80 mb-1">
                            <Mail className="w-3.5 h-3.5 inline mr-1" />
                            Recipient Email *
                          </label>
                          <input
                            type="email"
                            value={inviteForm.email}
                            onChange={(e) => setInviteForm({ ...inviteForm, email: e.target.value })}
                            placeholder="friend@example.com"
                            className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-lg text-white placeholder:text-white/40 focus:outline-none focus:border-amber-500/50"
                          />
                        </div>
                      )}

                      {/* Tier */}
                      <div>
                        <label className="block text-sm font-medium text-white/80 mb-1">Access Tier *</label>
                        <select
                          value={inviteForm.tier}
                          onChange={(e) => setInviteForm({ ...inviteForm, tier: e.target.value })}
                          className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:border-amber-500/50"
                        >
                          <option value="storyteller">Storyteller ($12.99/mo)</option>
                          <option value="visionary">Visionary ($29.99/mo)</option>
                          <option value="studio">Studio ($59.99/mo)</option>
                          <option value="vip_limited">VIP All-Access (Limited Time)</option>
                          <option value="vip_forever">VIP All-Access (Lifetime)</option>
                        </select>
                      </div>

                      {/* Discount */}
                      <div>
                        <label className="block text-sm font-medium text-white/80 mb-1">Discount %</label>
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            value={inviteForm.discountPercent}
                            onChange={(e) => setInviteForm({ ...inviteForm, discountPercent: Math.min(100, Math.max(0, parseInt(e.target.value) || 0)) })}
                            min={0}
                            max={100}
                            className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:border-amber-500/50"
                          />
                          <div className="flex gap-1 shrink-0">
                            {[0, 25, 50, 100].map((d) => (
                              <button
                                key={d}
                                onClick={() => setInviteForm({ ...inviteForm, discountPercent: d })}
                                className={`px-2 py-1 text-xs rounded ${
                                  inviteForm.discountPercent === d
                                    ? 'bg-amber-500 text-black font-bold'
                                    : 'bg-white/5 text-white/60 hover:bg-white/10'
                                }`}
                              >
                                {d === 100 ? 'FREE' : `${d}%`}
                              </button>
                            ))}
                          </div>
                        </div>
                        <p className="text-xs text-white/40 mt-1">
                          {inviteForm.discountPercent === 100
                            ? '🎁 Completely free access!'
                            : inviteForm.discountPercent > 0
                              ? `${inviteForm.discountPercent}% off regular price`
                              : 'Full price (no discount)'}
                        </p>
                      </div>

                      {/* Expiry */}
                      <div>
                        <label className="block text-sm font-medium text-white/80 mb-1">Invite Expires In (days)</label>
                        <input
                          type="number"
                          value={inviteForm.expiresInDays}
                          onChange={(e) => setInviteForm({ ...inviteForm, expiresInDays: parseInt(e.target.value) || 0 })}
                          min={0}
                          placeholder="0 = never"
                          className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-lg text-white placeholder:text-white/40 focus:outline-none focus:border-amber-500/50"
                        />
                        <p className="text-xs text-white/40 mt-1">{inviteForm.expiresInDays > 0 ? `Expires in ${inviteForm.expiresInDays} days` : 'No expiration'}</p>
                      </div>

                      {/* Personal Message */}
                      <div className="md:col-span-2">
                        <label className="block text-sm font-medium text-white/80 mb-1">Personal Message (optional)</label>
                        <textarea
                          value={inviteForm.message}
                          onChange={(e) => setInviteForm({ ...inviteForm, message: e.target.value })}
                          placeholder="Welcome to the family! Enjoy creating your dream movies..."
                          rows={2}
                          className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-lg text-white placeholder:text-white/40 focus:outline-none focus:border-amber-500/50 resize-none"
                        />
                      </div>
                    </div>

                    {/* Signed by Tone note */}
                    <div className="mt-3 flex items-center gap-2 text-xs text-amber-400/70">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>All invites are signed with your name — <strong>Tone</strong></span>
                    </div>

                    {inviteSuccess && (
                      <div className="mt-4 p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-lg text-emerald-400 text-sm flex items-center gap-2">
                        <Check className="w-4 h-4" />
                        {inviteSuccess}
                      </div>
                    )}
                    {inviteError && (
                      <div className="mt-4 p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 text-sm flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4" />
                        {inviteError}
                      </div>
                    )}

                    {/* SMS Preview Panel */}
                    {showSmsPreview && lastSmsBody && (
                      <div className="mt-4 bg-gradient-to-br from-emerald-500/10 to-teal-900/10 rounded-xl p-5 border border-emerald-500/20">
                        <h4 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
                          <MessageSquare className="w-4 h-4 text-emerald-400" />
                          Text Message Ready to Send
                        </h4>
                        <div className="bg-black/40 rounded-lg p-4 mb-3 max-h-48 overflow-y-auto">
                          <p className="text-white/80 text-sm whitespace-pre-line leading-relaxed">{lastSmsBody}</p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <a
                            href={getSmsUri(inviteForm.phone || '', lastSmsBody)}
                            className="px-4 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-bold rounded-lg hover:from-emerald-400 hover:to-teal-500 transition-all flex items-center gap-2 text-sm"
                          >
                            <Smartphone className="w-4 h-4" />
                            Open in Messages App
                          </a>
                          <button
                            onClick={() => handleCopySms(lastSmsBody)}
                            className="px-4 py-2.5 bg-white/10 text-white rounded-lg hover:bg-white/20 transition-all flex items-center gap-2 text-sm"
                          >
                            {copiedSms ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                            {copiedSms ? 'Copied!' : 'Copy Message'}
                          </button>
                          <button
                            onClick={() => { setShowSmsPreview(false); setLastSmsBody(''); }}
                            className="px-3 py-2 text-white/40 hover:text-white/60 text-sm"
                          >
                            Dismiss
                          </button>
                        </div>
                      </div>
                    )}

                    <div className="mt-4 flex gap-3">
                      <button
                        onClick={handleSendInvite}
                        disabled={sendingInvite || !inviteForm.tier || (
                          inviteForm.deliveryMethod === 'email' ? !inviteForm.email
                          : inviteForm.deliveryMethod === 'text' ? !inviteForm.phone
                          : !inviteForm.email || !inviteForm.phone
                        )}
                        className="px-6 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 text-black font-bold rounded-lg hover:from-amber-400 hover:to-amber-500 transition-all disabled:opacity-50 flex items-center gap-2"
                      >
                        {sendingInvite ? <RefreshCw className="w-4 h-4 animate-spin" /> : (
                          inviteForm.deliveryMethod === 'text' ? <Smartphone className="w-4 h-4" /> : <Send className="w-4 h-4" />
                        )}
                        {sendingInvite ? 'Creating...' : (
                          inviteForm.deliveryMethod === 'text' ? 'Create Text Invite'
                          : inviteForm.deliveryMethod === 'both' ? 'Send Email + Create Text'
                          : 'Send Invite Email'
                        )}
                      </button>
                      <button
                        onClick={() => setShowInviteForm(false)}
                        className="px-4 py-2 bg-white/5 text-white/60 rounded-lg hover:bg-white/10 transition-colors"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Invites List */}
            <div className="bg-white/5 rounded-xl border border-white/10 overflow-hidden">
              <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between">
                <h3 className="text-white font-medium flex items-center gap-2">
                  <Mail className="w-4 h-4 text-amber-400" />
                  Sent Invites
                </h3>
                <button onClick={fetchInvites} className="text-white/40 hover:text-white/60">
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>

              {inviteLoading ? (
                <div className="p-8 text-center text-white/60">Loading invites...</div>
              ) : invites.length === 0 ? (
                <div className="p-8 text-center text-white/60">
                  <Gift className="w-8 h-8 mx-auto mb-2 opacity-30" />
                  No invites sent yet
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-white/10 text-left">
                        <th className="px-4 py-3 text-sm font-medium text-white/60">Recipient</th>
                        <th className="px-4 py-3 text-sm font-medium text-white/60">Via</th>
                        <th className="px-4 py-3 text-sm font-medium text-white/60">Tier</th>
                        <th className="px-4 py-3 text-sm font-medium text-white/60">Discount</th>
                        <th className="px-4 py-3 text-sm font-medium text-white/60">Code</th>
                        <th className="px-4 py-3 text-sm font-medium text-white/60">Status</th>
                        <th className="px-4 py-3 text-sm font-medium text-white/60">Sent</th>
                        <th className="px-4 py-3 text-sm font-medium text-white/60">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {invites.map((inv) => (
                        <tr key={inv.id} className="hover:bg-white/[0.03] transition-colors">
                          <td className="px-4 py-3 text-sm">
                            {inv.email && <div className="text-white">{inv.email}</div>}
                            {inv.phone && <div className="text-white/70 text-xs">{inv.phone}</div>}
                            {!inv.email && !inv.phone && <span className="text-white/40">—</span>}
                          </td>
                          <td className="px-4 py-3">
                            <span className={`inline-flex items-center gap-1 text-xs font-medium ${
                              inv.deliveryMethod === 'text' ? 'text-emerald-400' : inv.deliveryMethod === 'both' ? 'text-blue-400' : 'text-white/60'
                            }`}>
                              {inv.deliveryMethod === 'text' ? <Smartphone className="w-3 h-3" /> : inv.deliveryMethod === 'both' ? <Send className="w-3 h-3" /> : <Mail className="w-3 h-3" />}
                              {inv.deliveryMethod || 'email'}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <span className="text-amber-400 text-xs font-medium">{TIER_LABELS[inv.tier] || inv.tier}</span>
                          </td>
                          <td className="px-4 py-3">
                            <span className={`text-xs font-medium ${
                              inv.discountPercent === 100 ? 'text-emerald-400' : inv.discountPercent > 0 ? 'text-amber-400' : 'text-white/50'
                            }`}>
                              {inv.discountPercent === 100 ? 'FREE' : inv.discountPercent > 0 ? `${inv.discountPercent}% off` : 'Full price'}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <code className="text-xs text-amber-300 bg-amber-500/10 px-2 py-1 rounded">{inv.code}</code>
                          </td>
                          <td className="px-4 py-3">
                            <span className={`px-2 py-1 rounded text-xs font-medium ${
                              inv.status === 'redeemed' ? 'bg-emerald-500/20 text-emerald-400'
                              : inv.status === 'pending' ? 'bg-amber-500/20 text-amber-400'
                              : inv.status === 'revoked' ? 'bg-red-500/20 text-red-400'
                              : 'bg-white/10 text-white/50'
                            }`}>
                              {inv.status}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-white/50 text-xs">
                            {new Date(inv.createdAt).toLocaleDateString()}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1">
                              {inv.status === 'pending' && (
                                <>
                                  <button
                                    onClick={() => handleCopySms(buildSmsForInvite(inv))}
                                    className="px-2 py-1 bg-emerald-500/20 text-emerald-400 rounded text-xs hover:bg-emerald-500/30 transition-colors flex items-center gap-1"
                                    title="Copy text message"
                                  >
                                    <Copy className="w-3 h-3" />
                                    Text
                                  </button>
                                  {inv.phone && (
                                    <a
                                      href={getSmsUri(inv.phone, buildSmsForInvite(inv))}
                                      className="px-2 py-1 bg-teal-500/20 text-teal-400 rounded text-xs hover:bg-teal-500/30 transition-colors flex items-center gap-1"
                                      title="Open in Messages"
                                    >
                                      <Smartphone className="w-3 h-3" />
                                    </a>
                                  )}
                                  <button
                                    onClick={() => handleRevokeInvite(inv.id)}
                                    className="px-2 py-1 bg-red-500/20 text-red-400 rounded text-xs hover:bg-red-500/30 transition-colors flex items-center gap-1"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                </>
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
          </div>
        )}

        {/* ═══════════ SITE FILES TAB ═══════════ */}
        {tab === 'files' && (
          <div>
            {/* Category: Market & Competition */}
            <div className="mb-8">
              <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-amber-400" />
                Market &amp; Competition
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Market Analysis 2026 */}
                <div className="bg-white/5 border border-white/10 rounded-xl p-5 hover:border-amber-500/30 transition-all group">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-lg bg-red-500/20 flex items-center justify-center flex-shrink-0">
                      <BarChart3 className="w-6 h-6 text-red-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-white font-semibold text-sm">Market Analysis 2026</h4>
                      <p className="text-white/50 text-xs mt-1">Comprehensive market analysis including competitor landscape, pricing comparisons, positioning strategy, and growth opportunities for 2026.</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-red-500/20 text-red-300 font-medium">PDF · 303 KB</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2 mt-4">
                    <a
                      href="/docs/Semonas_Dreams_Market_Analysis_2026.pdf"
                      download="Semonas_Dreams_Market_Analysis_2026.pdf"
                      className="flex-1 py-2 bg-amber-500/20 text-amber-400 text-xs font-semibold rounded-lg hover:bg-amber-500/30 transition-colors flex items-center justify-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download
                    </a>
                    <a
                      href="/docs/Semonas_Dreams_Market_Analysis_2026.pdf"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="py-2 px-3 bg-white/5 text-white/60 text-xs rounded-lg hover:bg-white/10 transition-colors flex items-center gap-1.5"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              </div>
            </div>

            {/* Category: Legal & IP */}
            <div className="mb-8">
              <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <Shield className="w-5 h-5 text-amber-400" />
                Legal &amp; IP
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Beta NDA */}
                <div className="bg-white/5 border border-white/10 rounded-xl p-5 hover:border-amber-500/30 transition-all group">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-lg bg-blue-500/20 flex items-center justify-center flex-shrink-0">
                      <Shield className="w-6 h-6 text-blue-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-white font-semibold text-sm">Beta NDA</h4>
                      <p className="text-white/50 text-xs mt-1">Non-disclosure agreement for beta testers covering confidential platform features, data, and proprietary technology.</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 font-medium">PDF · 28 KB</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2 mt-4">
                    <a
                      href="/docs/BETA_NDA.pdf"
                      download="Semonas_Dreams_Beta_NDA.pdf"
                      className="flex-1 py-2 bg-amber-500/20 text-amber-400 text-xs font-semibold rounded-lg hover:bg-amber-500/30 transition-colors flex items-center justify-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download
                    </a>
                    <a
                      href="/docs/BETA_NDA.pdf"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="py-2 px-3 bg-white/5 text-white/60 text-xs rounded-lg hover:bg-white/10 transition-colors flex items-center gap-1.5"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>

                {/* Beta Terms of Service */}
                <div className="bg-white/5 border border-white/10 rounded-xl p-5 hover:border-amber-500/30 transition-all group">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-lg bg-purple-500/20 flex items-center justify-center flex-shrink-0">
                      <FileText className="w-6 h-6 text-purple-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-white font-semibold text-sm">Beta Terms of Service</h4>
                      <p className="text-white/50 text-xs mt-1">Terms of service governing beta access, usage rights, content ownership, and platform responsibilities.</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 font-medium">PDF · 38 KB</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2 mt-4">
                    <a
                      href="/docs/BETA_TERMS_OF_SERVICE.pdf"
                      download="Semonas_Dreams_Beta_Terms_of_Service.pdf"
                      className="flex-1 py-2 bg-amber-500/20 text-amber-400 text-xs font-semibold rounded-lg hover:bg-amber-500/30 transition-colors flex items-center justify-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download
                    </a>
                    <a
                      href="/docs/BETA_TERMS_OF_SERVICE.pdf"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="py-2 px-3 bg-white/5 text-white/60 text-xs rounded-lg hover:bg-white/10 transition-colors flex items-center gap-1.5"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>

                {/* Legal Book Sources */}
                <div className="bg-white/5 border border-white/10 rounded-xl p-5 hover:border-amber-500/30 transition-all group">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-lg bg-emerald-500/20 flex items-center justify-center flex-shrink-0">
                      <BookOpen className="w-6 h-6 text-emerald-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-white font-semibold text-sm">Legal Book Sources</h4>
                      <p className="text-white/50 text-xs mt-1">Documentation of legal sources, public domain verification, and copyright compliance for all books available on the platform.</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-medium">PDF · 66 KB</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2 mt-4">
                    <a
                      href="/docs/LEGAL_BOOK_SOURCES.pdf"
                      download="Semonas_Dreams_Legal_Book_Sources.pdf"
                      className="flex-1 py-2 bg-amber-500/20 text-amber-400 text-xs font-semibold rounded-lg hover:bg-amber-500/30 transition-colors flex items-center justify-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download
                    </a>
                    <a
                      href="/docs/LEGAL_BOOK_SOURCES.pdf"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="py-2 px-3 bg-white/5 text-white/60 text-xs rounded-lg hover:bg-white/10 transition-colors flex items-center gap-1.5"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>

                {/* Patent Technical Architecture */}
                <div className="bg-white/5 border border-white/10 rounded-xl p-5 hover:border-amber-500/30 transition-all group">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-lg bg-amber-500/20 flex items-center justify-center flex-shrink-0">
                      <Map className="w-6 h-6 text-amber-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-white font-semibold text-sm">Patent Technical Architecture</h4>
                      <p className="text-white/50 text-xs mt-1">Technical architecture documentation covering the platform&apos;s patent-pending AI pipeline, system design, and proprietary innovations.</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-medium">PDF · 80 KB</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2 mt-4">
                    <a
                      href="/docs/PATENT_TECHNICAL_ARCHITECTURE.pdf"
                      download="Semonas_Dreams_Patent_Technical_Architecture.pdf"
                      className="flex-1 py-2 bg-amber-500/20 text-amber-400 text-xs font-semibold rounded-lg hover:bg-amber-500/30 transition-colors flex items-center justify-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download
                    </a>
                    <a
                      href="/docs/PATENT_TECHNICAL_ARCHITECTURE.pdf"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="py-2 px-3 bg-white/5 text-white/60 text-xs rounded-lg hover:bg-white/10 transition-colors flex items-center gap-1.5"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              </div>
            </div>

            {/* Category: Content Creation */}
            <div className="mb-8">
              <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <Film className="w-5 h-5 text-purple-400" />
                Content Creation
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* YouTube Tutorial Video Kit */}
                <div className="bg-white/5 border border-white/10 rounded-xl p-5 hover:border-purple-500/30 transition-all group">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-lg bg-purple-500/20 flex items-center justify-center flex-shrink-0">
                      <Film className="w-6 h-6 text-purple-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-white font-semibold text-sm">YouTube Tutorial Video Kit</h4>
                      <p className="text-white/50 text-xs mt-1">Complete production kit for launching the Semona's Dreams YouTube tutorial — 9-section script, HeyGen-ready voiceover versions, YouTube upload pack (title, description, tags, hashtags), thumbnail guide, shot list checklist, pinned comment template, and beginner-friendly production plan.</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 font-medium">PDF · 226 KB</span>
                        <span className="text-[10px] text-white/30">Latest</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2 mt-4">
                    <a
                      href="/docs/Semonas_Dreams_Tutorial_Video_Kit.pdf"
                      download="Semonas_Dreams_Tutorial_Video_Kit.pdf"
                      className="flex-1 py-2 bg-purple-500/20 text-purple-300 text-xs font-semibold rounded-lg hover:bg-purple-500/30 transition-colors flex items-center justify-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download
                    </a>
                    <a
                      href="/docs/Semonas_Dreams_Tutorial_Video_Kit.pdf"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="py-2 px-3 bg-white/5 text-white/60 text-xs font-semibold rounded-lg hover:bg-white/10 transition-colors flex items-center justify-center"
                      title="Open in new tab"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              </div>
            </div>

            {/* Category: Branding */}
            <div className="mb-8">
              <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-400" />
                Branding
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Branding Page */}
                <div className="bg-white/5 border border-white/10 rounded-xl p-5 hover:border-amber-500/30 transition-all group">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-lg bg-amber-500/20 flex items-center justify-center flex-shrink-0">
                      <Palette className="w-6 h-6 text-amber-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-white font-semibold text-sm">Brand Guidelines</h4>
                      <p className="text-white/50 text-xs mt-1">Complete brand identity page with logos, color palette, typography, and usage guidelines for the platform.</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-medium">PAGE</span>
                        <span className="text-[10px] text-white/30">Live page</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2 mt-4">
                    <a
                      href="/branding"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 py-2 bg-amber-500/20 text-amber-400 text-xs font-semibold rounded-lg hover:bg-amber-500/30 transition-colors flex items-center justify-center gap-1.5"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      View Page
                    </a>
                  </div>
                </div>
              </div>
            </div>

            {/* Summary Footer */}
            <div className="bg-white/5 border border-white/10 rounded-xl p-4 flex items-center gap-3">
              <FileText className="w-5 h-5 text-amber-400 flex-shrink-0" />
              <p className="text-white/50 text-xs">
                <span className="text-white/80 font-medium">7 documents</span> — Market analysis, legal documents, IP filings, brand assets, and content creation kits. All PDFs are downloadable.
              </p>
            </div>
          </div>
        )}

        {/* ═══════════ ERRORS DASHBOARD TAB ═══════════ */}
        {tab === 'errors' && (
          <div className="space-y-6">
            {/* Time range + refresh */}
            <div className="flex items-center gap-3 flex-wrap">
              {[1, 3, 7, 14, 30].map(d => (
                <button
                  key={d}
                  onClick={() => setErrorDays(d)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    errorDays === d
                      ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                      : 'bg-white/5 text-white/60 border border-white/10 hover:border-white/20'
                  }`}
                >
                  {d === 1 ? '24h' : `${d}d`}
                </button>
              ))}
              <button
                onClick={fetchErrors}
                className="ml-auto px-3 py-1.5 rounded-lg text-xs bg-white/5 text-white/60 border border-white/10 hover:border-red-500/30 transition-all flex items-center gap-1"
              >
                <RefreshCw className={`w-3 h-3 ${errorsLoading ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            </div>

            {errorsLoading && !errorData ? (
              <div className="text-center py-12 text-white/40">Loading error data...</div>
            ) : errorData ? (
              <>
                {/* Stats cards */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {[
                    { label: 'Total Projects', value: errorData.stats.totalProjects, color: 'text-white', bg: 'bg-white/5' },
                    { label: 'Failed', value: errorData.stats.totalFailed, color: 'text-red-400', bg: 'bg-red-500/10' },
                    { label: 'Completed', value: errorData.stats.totalCompleted, color: 'text-green-400', bg: 'bg-green-500/10' },
                    { label: 'Failure Rate', value: `${errorData.stats.failureRate}%`, color: parseFloat(errorData.stats.failureRate) > 15 ? 'text-red-400' : 'text-amber-400', bg: parseFloat(errorData.stats.failureRate) > 15 ? 'bg-red-500/10' : 'bg-amber-500/10' },
                  ].map(s => (
                    <div key={s.label} className={`${s.bg} border border-white/10 rounded-xl p-4 text-center`}>
                      <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
                      <p className="text-white/40 text-xs mt-1">{s.label}</p>
                    </div>
                  ))}
                </div>

                {/* Top Error Patterns */}
                {errorData.topErrors.length > 0 && (
                  <div className="bg-white/5 border border-white/10 rounded-xl p-4">
                    <h3 className="text-white font-semibold text-sm mb-3 flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-red-400" />
                      Top Error Patterns
                    </h3>
                    <div className="space-y-2">
                      {errorData.topErrors.map((e, i) => (
                        <div key={i} className="flex items-center gap-3">
                          <span className="text-red-400 font-bold text-sm w-8">{e.count}×</span>
                          <span className="text-white/60 text-xs font-mono truncate flex-1">{e.message}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Failed Projects */}
                <div>
                  <h3 className="text-white font-semibold text-sm mb-3 flex items-center gap-2">
                    <Film className="w-4 h-4 text-red-400" />
                    Failed Projects ({errorData.failedProjects.length})
                  </h3>
                  {errorData.failedProjects.length === 0 ? (
                    <p className="text-white/30 text-sm py-4 text-center">No failed projects in this period 🎉</p>
                  ) : (
                    <div className="space-y-2">
                      {errorData.failedProjects.map(p => {
                        const isExp = expandedError === p.id;
                        return (
                          <div key={p.id} className="bg-white/5 border border-white/10 rounded-xl overflow-hidden hover:border-red-500/20 transition-all">
                            <button onClick={() => setExpandedError(isExp ? null : p.id)} className="w-full flex items-center gap-3 p-3 text-left">
                              <div className="w-2 h-2 rounded-full bg-red-500 flex-shrink-0" />
                              <div className="flex-1 min-w-0">
                                <p className="text-white text-sm font-medium truncate">{p.title}</p>
                                <p className="text-white/40 text-xs mt-0.5">{p.user?.name || p.user?.email} · {p.book?.title} · {new Date(p.updatedAt).toLocaleString()}</p>
                              </div>
                              <span className="px-2 py-0.5 rounded-full text-[10px] border bg-white/5 text-white/40 border-white/10 flex-shrink-0">{p.videoQuality}</span>
                              {p.videoUrl && <span className="px-2 py-0.5 rounded-full text-[10px] border bg-amber-500/10 text-amber-400 border-amber-500/20 flex-shrink-0">has video</span>}
                              <ChevronDown className={`w-4 h-4 text-white/30 transition-transform flex-shrink-0 ${isExp ? 'rotate-180' : ''}`} />
                            </button>
                            {isExp && (
                              <div className="px-3 pb-3 border-t border-white/5 pt-3 space-y-3">
                                <div className="bg-red-500/5 border border-red-500/10 rounded-lg p-3">
                                  <p className="text-red-300/80 text-xs font-mono whitespace-pre-wrap">{p.errorMessage || 'No error message recorded'}</p>
                                </div>
                                <div className="flex items-center gap-4 text-xs text-white/50">
                                  <span>📧 {p.user?.email}</span>
                                  <span className="px-1.5 py-0.5 rounded bg-white/10 capitalize">{p.user?.subscriptionPlan}</span>
                                  <span>Cost: {p.totalCost}¢</span>
                                </div>
                                <div className="flex items-center gap-2 pt-1">
                                  <button
                                    onClick={() => handleRefund(p.id, 'project')}
                                    disabled={refunding === p.id}
                                    className="px-3 py-1.5 rounded-lg text-xs bg-amber-500/20 text-amber-400 hover:bg-amber-500/30 font-medium disabled:opacity-50 flex items-center gap-1"
                                  >
                                    {refunding === p.id ? <RefreshCw className="w-3 h-3 animate-spin" /> : <CreditCard className="w-3 h-3" />}
                                    Refund + Delete Video
                                  </button>
                                  <button
                                    onClick={() => handleRetry(p.id, 'project')}
                                    disabled={retrying === p.id}
                                    className="px-3 py-1.5 rounded-lg text-xs bg-green-500/20 text-green-400 hover:bg-green-500/30 font-medium disabled:opacity-50 flex items-center gap-1"
                                  >
                                    {retrying === p.id ? <RefreshCw className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />}
                                    Reset for Retry
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Failed Full Movie Chapters */}
                {errorData.failedChapters.length > 0 && (
                  <div>
                    <h3 className="text-white font-semibold text-sm mb-3 flex items-center gap-2">
                      <Layers className="w-4 h-4 text-red-400" />
                      Failed Full Movie Chapters ({errorData.failedChapters.length})
                    </h3>
                    <div className="space-y-2">
                      {errorData.failedChapters.map(c => {
                        const cId = `ch-${c.id}`;
                        const isExp = expandedError === cId;
                        return (
                          <div key={c.id} className="bg-white/5 border border-white/10 rounded-xl overflow-hidden hover:border-red-500/20 transition-all">
                            <button onClick={() => setExpandedError(isExp ? null : cId)} className="w-full flex items-center gap-3 p-3 text-left">
                              <div className="w-2 h-2 rounded-full bg-orange-500 flex-shrink-0" />
                              <div className="flex-1 min-w-0">
                                <p className="text-white text-sm font-medium truncate">Ch.{c.chapterIndex}: {c.chapterTitle}</p>
                                <p className="text-white/40 text-xs mt-0.5">{c.fullMovie?.user?.name || c.fullMovie?.user?.email} · {c.fullMovie?.title} · {new Date(c.createdAt).toLocaleString()}</p>
                              </div>
                              <ChevronDown className={`w-4 h-4 text-white/30 transition-transform flex-shrink-0 ${isExp ? 'rotate-180' : ''}`} />
                            </button>
                            {isExp && (
                              <div className="px-3 pb-3 border-t border-white/5 pt-3 space-y-3">
                                <div className="bg-red-500/5 border border-red-500/10 rounded-lg p-3">
                                  <p className="text-red-300/80 text-xs font-mono whitespace-pre-wrap">{c.errorMessage || 'No error message recorded'}</p>
                                </div>
                                <div className="flex items-center gap-4 text-xs text-white/50">
                                  <span>📧 {c.fullMovie?.user?.email}</span>
                                  <span className="px-1.5 py-0.5 rounded bg-white/10 capitalize">{c.fullMovie?.user?.subscriptionPlan}</span>
                                  <span>Movie: {c.fullMovie?.title}</span>
                                </div>
                                <div className="flex items-center gap-2 pt-1">
                                  <button
                                    onClick={() => handleRefund(c.id, 'chapter')}
                                    disabled={refunding === c.id}
                                    className="px-3 py-1.5 rounded-lg text-xs bg-amber-500/20 text-amber-400 hover:bg-amber-500/30 font-medium disabled:opacity-50 flex items-center gap-1"
                                  >
                                    {refunding === c.id ? <RefreshCw className="w-3 h-3 animate-spin" /> : <CreditCard className="w-3 h-3" />}
                                    Refund + Delete Video
                                  </button>
                                  <button
                                    onClick={() => handleRetry(c.id, 'chapter')}
                                    disabled={retrying === c.id}
                                    className="px-3 py-1.5 rounded-lg text-xs bg-green-500/20 text-green-400 hover:bg-green-500/30 font-medium disabled:opacity-50 flex items-center gap-1"
                                  >
                                    {retrying === c.id ? <RefreshCw className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />}
                                    Reset for Retry
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Recent Refunds */}
                {errorData.recentRefunds.length > 0 && (
                  <div className="bg-white/5 border border-white/10 rounded-xl p-4">
                    <h3 className="text-white font-semibold text-sm mb-3 flex items-center gap-2">
                      <CreditCard className="w-4 h-4 text-green-400" />
                      Recent Refunds
                    </h3>
                    <div className="space-y-2">
                      {errorData.recentRefunds.map(r => (
                        <div key={r.id} className="flex items-center gap-3 text-xs">
                          <span className="text-green-400 font-bold">+{r.amount}</span>
                          <span className="text-white/60 truncate flex-1">{r.description}</span>
                          <span className="text-white/30">{r.user?.name || r.user?.email}</span>
                          <span className="text-white/20">{new Date(r.createdAt).toLocaleDateString()}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-12 text-white/40">Select a time range and hit Refresh</div>
            )}
          </div>
        )}

        {/* ═══════════ ISSUES TAB ═══════════ */}
        {tab === 'issues' && (
          <div>
            {/* Filter bar */}
            <div className="flex items-center gap-3 mb-6 flex-wrap">
              {['all', 'open', 'in-progress', 'resolved', 'closed'].map(f => (
                <button
                  key={f}
                  onClick={() => setIssueFilter(f)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all capitalize ${
                    issueFilter === f
                      ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                      : 'bg-white/5 text-white/60 border border-white/10 hover:border-white/20'
                  }`}
                >
                  {f}
                  {f !== 'all' && (
                    <span className="ml-1 opacity-60">
                      ({issues.filter(i => i.status === f).length})
                    </span>
                  )}
                </button>
              ))}
              <button
                onClick={fetchIssues}
                className="ml-auto px-3 py-1.5 rounded-lg text-xs bg-white/5 text-white/60 border border-white/10 hover:border-amber-500/30 transition-all flex items-center gap-1"
              >
                <RefreshCw className={`w-3 h-3 ${issuesLoading ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            </div>

            {issuesLoading ? (
              <div className="text-center py-12 text-white/40">Loading reports...</div>
            ) : issues.filter(i => issueFilter === 'all' || i.status === issueFilter).length === 0 ? (
              <div className="text-center py-12">
                <AlertTriangle className="w-10 h-10 text-white/20 mx-auto mb-3" />
                <p className="text-white/40 text-sm">No issue reports {issueFilter !== 'all' ? `with status "${issueFilter}"` : 'yet'}</p>
              </div>
            ) : (
              <div className="space-y-3">
                {issues
                  .filter(i => issueFilter === 'all' || i.status === issueFilter)
                  .map(issue => {
                    const statusColors: Record<string, string> = {
                      'open': 'bg-red-500/20 text-red-400 border-red-500/30',
                      'in-progress': 'bg-amber-500/20 text-amber-400 border-amber-500/30',
                      'resolved': 'bg-green-500/20 text-green-400 border-green-500/30',
                      'closed': 'bg-white/10 text-white/40 border-white/10',
                    };
                    const catEmojis: Record<string, string> = {
                      'bug': '🐛', 'feature': '💡', 'content': '📄', 'account': '👤', 'other': '📝',
                    };
                    const isExpanded = expandedIssue === issue.id;

                    return (
                      <div
                        key={issue.id}
                        className="bg-white/5 border border-white/10 rounded-xl overflow-hidden hover:border-amber-500/20 transition-all"
                      >
                        {/* Issue header row */}
                        <button
                          onClick={() => setExpandedIssue(isExpanded ? null : issue.id)}
                          className="w-full flex items-center gap-3 p-4 text-left"
                        >
                          <span className="text-lg flex-shrink-0">{catEmojis[issue.category] || '📝'}</span>
                          <div className="flex-1 min-w-0">
                            <p className="text-white text-sm font-medium truncate">{issue.subject}</p>
                            <p className="text-white/40 text-xs mt-0.5">
                              {issue.user?.name || issue.user?.email} · {new Date(issue.createdAt).toLocaleDateString()}
                            </p>
                          </div>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border uppercase tracking-wider flex-shrink-0 ${statusColors[issue.status] || statusColors['open']}`}>
                            {issue.status}
                          </span>
                          <ChevronDown className={`w-4 h-4 text-white/30 transition-transform flex-shrink-0 ${isExpanded ? 'rotate-180' : ''}`} />
                        </button>

                        {/* Expanded details */}
                        {isExpanded && (
                          <div className="px-4 pb-4 border-t border-white/5 pt-3 space-y-4">
                            {/* User info */}
                            <div className="flex items-center gap-4 text-xs text-white/50">
                              <span>📧 {issue.user?.email}</span>
                              <span className="px-1.5 py-0.5 rounded bg-white/10 capitalize">{issue.user?.subscriptionPlan}</span>
                              {issue.pageUrl && <span className="truncate">🔗 {issue.pageUrl}</span>}
                            </div>

                            {/* Description */}
                            <div className="bg-black/30 rounded-lg p-3">
                              <p className="text-white/70 text-sm whitespace-pre-wrap leading-relaxed">{issue.description}</p>
                            </div>

                            {/* Screenshot */}
                            {issue.screenshotPath && (
                              <div>
                                <p className="text-white/40 text-xs mb-1.5">📎 Screenshot attached</p>
                                <a
                                  href={`/api/issues/screenshot?path=${encodeURIComponent(issue.screenshotPath)}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-amber-400 text-xs hover:underline"
                                >
                                  View Screenshot →
                                </a>
                              </div>
                            )}

                            {/* Browser info */}
                            {issue.browserInfo && (() => {
                              try {
                                const info = JSON.parse(issue.browserInfo);
                                return (
                                  <div className="bg-black/20 rounded-lg p-2 text-[10px] text-white/30 font-mono space-y-0.5">
                                    <p>Screen: {info.screen} · Viewport: {info.viewport}</p>
                                    <p className="truncate">UA: {info.userAgent}</p>
                                  </div>
                                );
                              } catch { return null; }
                            })()}

                            {/* Status actions */}
                            <div className="flex items-center gap-2">
                              <span className="text-white/40 text-xs mr-1">Set status:</span>
                              {['open', 'in-progress', 'resolved', 'closed'].map(s => (
                                <button
                                  key={s}
                                  onClick={() => updateIssueStatus(issue.id, s)}
                                  className={`px-2.5 py-1 rounded-lg text-xs capitalize transition-all ${
                                    issue.status === s
                                      ? statusColors[s]
                                      : 'bg-white/5 text-white/40 hover:bg-white/10'
                                  }`}
                                >
                                  {s}
                                </button>
                              ))}
                            </div>

                            {/* Admin notes */}
                            <div>
                              <div className="flex items-center justify-between mb-1.5">
                                <span className="text-white/50 text-xs font-medium">Admin Notes</span>
                                {editingNotes !== issue.id && (
                                  <button
                                    onClick={() => { setEditingNotes(issue.id); setNotesValue(issue.adminNotes || ''); }}
                                    className="text-amber-400/60 hover:text-amber-400 text-xs flex items-center gap-1"
                                  >
                                    <Pencil className="w-3 h-3" /> Edit
                                  </button>
                                )}
                              </div>
                              {editingNotes === issue.id ? (
                                <div className="space-y-2">
                                  <textarea
                                    value={notesValue}
                                    onChange={e => setNotesValue(e.target.value)}
                                    placeholder="Add internal notes about this issue..."
                                    rows={3}
                                    className="w-full px-3 py-2 rounded-lg bg-black/30 border border-white/10 text-white text-sm placeholder:text-white/20 focus:outline-none focus:border-amber-500/40 resize-none"
                                  />
                                  <div className="flex gap-2 justify-end">
                                    <button
                                      onClick={() => setEditingNotes(null)}
                                      className="px-3 py-1.5 rounded-lg text-xs bg-white/5 text-white/50 hover:text-white"
                                    >
                                      Cancel
                                    </button>
                                    <button
                                      onClick={() => saveAdminNotes(issue.id)}
                                      className="px-3 py-1.5 rounded-lg text-xs bg-amber-500/20 text-amber-400 hover:bg-amber-500/30 font-medium"
                                    >
                                      Save Notes
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <p className="text-white/30 text-xs italic">{issue.adminNotes || 'No notes yet'}</p>
                              )}
                            </div>

                            {/* Delete */}
                            <div className="flex justify-end pt-2 border-t border-white/5">
                              <button
                                onClick={() => deleteIssue(issue.id)}
                                className="text-red-400/50 hover:text-red-400 text-xs flex items-center gap-1"
                              >
                                <Trash2 className="w-3 h-3" /> Delete Report
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
              </div>
            )}
          </div>
        )}
        {/* ═══════════ WAITLIST TAB ═══════════ */}
        {tab === 'waitlist' && (
          <div className="space-y-6">
            {/* Summary cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="bg-white/[0.03] border border-white/10 rounded-xl p-4 text-center">
                <div className="text-2xl font-bold text-white">{waitlistCount}</div>
                <div className="text-xs text-platinum-500 mt-1">Total Signups</div>
              </div>
              {(() => {
                const sources: Record<string, number> = {};
                waitlistEntries.forEach(e => { sources[e.source] = (sources[e.source] || 0) + 1; });
                return Object.entries(sources).map(([src, cnt]) => (
                  <div key={src} className="bg-white/[0.03] border border-white/10 rounded-xl p-4 text-center">
                    <div className="text-2xl font-bold text-[#D4AF37]">{cnt}</div>
                    <div className="text-xs text-platinum-500 mt-1 capitalize">{src.replace(/-/g, ' ')}</div>
                  </div>
                ));
              })()}
            </div>

            {/* Table */}
            <div className="bg-white/[0.03] border border-white/10 rounded-xl overflow-hidden">
              <div className="p-4 border-b border-white/10 flex items-center justify-between">
                <h3 className="text-white font-semibold">All Waitlist Entries</h3>
                <button onClick={fetchWaitlist} className="text-xs text-platinum-500 hover:text-white transition-colors flex items-center gap-1">
                  <RefreshCw className="w-3 h-3" /> Refresh
                </button>
              </div>
              {waitlistEntries.length === 0 ? (
                <div className="p-8 text-center text-platinum-500">No waitlist signups yet.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-white/10 text-platinum-500">
                        <th className="text-left p-3 font-medium">Email</th>
                        <th className="text-left p-3 font-medium">Name</th>
                        <th className="text-left p-3 font-medium">Interest</th>
                        <th className="text-left p-3 font-medium">Source</th>
                        <th className="text-left p-3 font-medium">Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {waitlistEntries.map((entry) => (
                        <tr key={entry.id} className="border-b border-white/5 hover:bg-white/[0.02]">
                          <td className="p-3 text-white">{entry.email}</td>
                          <td className="p-3 text-platinum-400">{entry.name || '—'}</td>
                          <td className="p-3">
                            <span className="text-xs bg-amber-500/10 text-amber-300 px-2 py-0.5 rounded-full capitalize">{entry.interest}</span>
                          </td>
                          <td className="p-3">
                            <span className={`text-xs px-2 py-0.5 rounded-full capitalize ${entry.source === 'founding-member' ? 'bg-[#D4AF37]/10 text-[#D4AF37]' : 'bg-white/5 text-platinum-400'}`}>
                              {entry.source.replace(/-/g, ' ')}
                            </span>
                          </td>
                          <td className="p-3 text-platinum-500 text-xs">{new Date(entry.createdAt).toLocaleDateString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
        {/* ═══════════ SETTINGS TAB ═══════════ */}
        {tab === 'settings' && (
          <div className="space-y-6">
            <div className="bg-white/[0.03] border border-white/10 rounded-xl p-6">
              <h3 className="text-lg font-semibold text-white mb-1">Feature Visibility</h3>
              <p className="text-sm text-platinum-500 mb-6">Toggle which features appear in navigation. Hidden features remain accessible via direct URL.</p>

              <div className="space-y-6">
                {/* Group: Pages */}
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-platinum-600 mb-3">Pages</p>
                  <div className="space-y-2">
                    {[
                      { key: 'pricing_page_enabled', label: 'Pricing Page', desc: 'Show /pricing in navigation', defaultOff: true },
                    ].map((item) => (
                      <div key={item.key} className="flex items-center justify-between p-3 rounded-lg border border-white/10 bg-white/[0.02]">
                        <div>
                          <p className="text-sm font-medium text-white">{item.label}</p>
                          <p className="text-xs text-platinum-500">{item.desc}</p>
                        </div>
                        <button
                          onClick={() => toggleSiteSetting(item.key)}
                          className={`relative w-12 h-6 rounded-full transition-colors flex-shrink-0 ${
                            siteSettings[item.key] === 'true' ? 'bg-green-500' : 'bg-white/20'
                          }`}
                        >
                          <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                            siteSettings[item.key] === 'true' ? 'translate-x-6' : 'translate-x-0'
                          }`} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Group: Create Features */}
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-platinum-600 mb-3">Create Features</p>
                  <div className="space-y-2">
                    {[
                      { key: 'feature_snap', label: 'Snap-a-Page', desc: 'Photograph a page → cinematic scene' },
                      { key: 'feature_full_movie', label: 'Full Movies', desc: 'Full-length book adaptations' },
                      { key: 'feature_animated', label: 'Animated Stories', desc: 'AI-generated animated shorts' },
                    ].map((item) => (
                      <div key={item.key} className="flex items-center justify-between p-3 rounded-lg border border-white/10 bg-white/[0.02]">
                        <div>
                          <p className="text-sm font-medium text-white">{item.label}</p>
                          <p className="text-xs text-platinum-500">{item.desc}</p>
                        </div>
                        <button
                          onClick={() => toggleSiteSetting(item.key)}
                          className={`relative w-12 h-6 rounded-full transition-colors flex-shrink-0 ${
                            siteSettings[item.key] === 'true' || (!siteSettings[item.key] && siteSettings[item.key] !== 'false') ? 'bg-green-500' : 'bg-white/20'
                          }`}
                        >
                          <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                            siteSettings[item.key] === 'true' || (!siteSettings[item.key] && siteSettings[item.key] !== 'false') ? 'translate-x-6' : 'translate-x-0'
                          }`} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Group: Discover */}
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-platinum-600 mb-3">Discover</p>
                  <div className="space-y-2">
                    {[
                      { key: 'feature_showcase', label: 'Showcase', desc: 'Community showcase gallery' },
                      { key: 'feature_what_if', label: 'What If', desc: 'Alternate storylines explorer' },
                      { key: 'feature_challenges', label: 'Challenges', desc: 'Weekly creative challenges' },
                    ].map((item) => (
                      <div key={item.key} className="flex items-center justify-between p-3 rounded-lg border border-white/10 bg-white/[0.02]">
                        <div>
                          <p className="text-sm font-medium text-white">{item.label}</p>
                          <p className="text-xs text-platinum-500">{item.desc}</p>
                        </div>
                        <button
                          onClick={() => toggleSiteSetting(item.key)}
                          className={`relative w-12 h-6 rounded-full transition-colors flex-shrink-0 ${
                            siteSettings[item.key] === 'true' || (!siteSettings[item.key] && siteSettings[item.key] !== 'false') ? 'bg-green-500' : 'bg-white/20'
                          }`}
                        >
                          <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                            siteSettings[item.key] === 'true' || (!siteSettings[item.key] && siteSettings[item.key] !== 'false') ? 'translate-x-6' : 'translate-x-0'
                          }`} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Group: Community */}
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-platinum-600 mb-3">Community</p>
                  <div className="space-y-2">
                    {[
                      { key: 'feature_book_club', label: 'Book Club', desc: 'Reading groups and discussions' },
                      { key: 'feature_collab', label: 'Collab Studio', desc: 'Real-time collaboration workspace' },
                      { key: 'feature_friends', label: 'Friends', desc: 'Social connections and messaging' },
                    ].map((item) => (
                      <div key={item.key} className="flex items-center justify-between p-3 rounded-lg border border-white/10 bg-white/[0.02]">
                        <div>
                          <p className="text-sm font-medium text-white">{item.label}</p>
                          <p className="text-xs text-platinum-500">{item.desc}</p>
                        </div>
                        <button
                          onClick={() => toggleSiteSetting(item.key)}
                          className={`relative w-12 h-6 rounded-full transition-colors flex-shrink-0 ${
                            siteSettings[item.key] === 'true' || (!siteSettings[item.key] && siteSettings[item.key] !== 'false') ? 'bg-green-500' : 'bg-white/20'
                          }`}
                        >
                          <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                            siteSettings[item.key] === 'true' || (!siteSettings[item.key] && siteSettings[item.key] !== 'false') ? 'translate-x-6' : 'translate-x-0'
                          }`} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Group: Info */}
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-platinum-600 mb-3">Info Pages</p>
                  <div className="space-y-2">
                    {[
                      { key: 'feature_blog', label: 'Blog', desc: 'Blog posts and articles' },
                      { key: 'feature_faq', label: 'FAQ', desc: 'Frequently asked questions' },
                      { key: 'feature_compare', label: 'Compare', desc: 'Feature comparison page' },
                    ].map((item) => (
                      <div key={item.key} className="flex items-center justify-between p-3 rounded-lg border border-white/10 bg-white/[0.02]">
                        <div>
                          <p className="text-sm font-medium text-white">{item.label}</p>
                          <p className="text-xs text-platinum-500">{item.desc}</p>
                        </div>
                        <button
                          onClick={() => toggleSiteSetting(item.key)}
                          className={`relative w-12 h-6 rounded-full transition-colors flex-shrink-0 ${
                            siteSettings[item.key] === 'true' || (!siteSettings[item.key] && siteSettings[item.key] !== 'false') ? 'bg-green-500' : 'bg-white/20'
                          }`}
                        >
                          <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                            siteSettings[item.key] === 'true' || (!siteSettings[item.key] && siteSettings[item.key] !== 'false') ? 'translate-x-6' : 'translate-x-0'
                          }`} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {settingsLoading && (
                <div className="flex items-center gap-2 mt-4 text-platinum-500 text-sm">
                  <RefreshCw className="w-4 h-4 animate-spin" /> Loading settings...
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* ═══════════ EDIT USER MODAL ═══════════ */}
      <AnimatePresence>
        {editUser && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4"
            onClick={() => setEditUser(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-[#1a1a1a] rounded-2xl p-6 max-w-lg w-full border border-white/10 max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-xl font-bold text-white flex items-center gap-2">
                    <Pencil className="w-5 h-5 text-amber-400" />
                    Edit User
                  </h2>
                  <p className="text-white/50 text-sm mt-1">{editUser.email}</p>
                </div>
                <button onClick={() => setEditUser(null)} className="text-white/60 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-5">
                {/* Subscription Plan */}
                <div>
                  <label className="block text-sm font-medium text-white/80 mb-2">Subscription Plan</label>
                  <div className="grid grid-cols-2 gap-2">
                    {['dreamer', 'storyteller', 'visionary', 'studio'].map((plan) => (
                      <button
                        key={plan}
                        onClick={() => setEditForm({ ...editForm, subscriptionPlan: plan })}
                        className={`p-3 rounded-lg border flex items-center gap-2 transition-colors capitalize ${
                          editForm.subscriptionPlan === plan
                            ? 'border-amber-500 bg-amber-500/10 text-amber-400'
                            : 'border-white/10 text-white/60 hover:border-white/20'
                        }`}
                      >
                        {PLAN_ICONS[plan]}
                        {plan}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Role */}
                <div>
                  <label className="block text-sm font-medium text-white/80 mb-2">Role</label>
                  <div className="grid grid-cols-3 gap-2">
                    {['user', 'author', 'admin'].map((r) => (
                      <button
                        key={r}
                        onClick={() => setEditForm({ ...editForm, role: r })}
                        className={`p-2.5 rounded-lg border flex items-center justify-center gap-1 transition-colors capitalize text-sm ${
                          editForm.role === r
                            ? 'border-amber-500 bg-amber-500/10 text-amber-400'
                            : 'border-white/10 text-white/60 hover:border-white/20'
                        }`}
                      >
                        {r === 'admin' && <Shield className="w-3 h-3" />}
                        {r === 'author' && <Sparkles className="w-3 h-3" />}
                        {r === 'user' && <Users className="w-3 h-3" />}
                        {r}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Credits */}
                <div>
                  <label className="block text-sm font-medium text-white/80 mb-2">Credits</label>
                  <input
                    type="number"
                    value={editForm.credits}
                    onChange={(e) => setEditForm({ ...editForm, credits: parseInt(e.target.value) || 0 })}
                    min={0}
                    className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:border-amber-500/50"
                  />
                </div>

                {/* VIP Toggle */}
                <div>
                  <label className="block text-sm font-medium text-white/80 mb-2">VIP Access</label>
                  <button
                    onClick={() => {
                      const newVIP = !editForm.isVIP;
                      const updates: Partial<typeof editForm> = { isVIP: newVIP };
                      // Auto-upgrade subscription plan to visionary when enabling VIP
                      if (newVIP) {
                        const planHierarchy = ['dreamer', 'storyteller', 'visionary', 'studio'];
                        const currentIdx = planHierarchy.indexOf(editForm.subscriptionPlan);
                        if (currentIdx < planHierarchy.indexOf('visionary')) {
                          updates.subscriptionPlan = 'visionary';
                        }
                      }
                      setEditForm({ ...editForm, ...updates });
                    }}
                    className={`w-full p-3 rounded-lg border flex items-center justify-center gap-2 transition-colors ${
                      editForm.isVIP
                        ? 'border-amber-500 bg-amber-500/10 text-amber-400'
                        : 'border-white/10 text-white/60 hover:border-white/20'
                    }`}
                  >
                    <Crown className="w-4 h-4" />
                    {editForm.isVIP ? 'VIP Enabled' : 'No VIP'}
                  </button>

                  {editForm.isVIP && (
                    <div className="mt-3 space-y-3">
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          onClick={() => setEditForm({ ...editForm, vipType: 'limited' })}
                          className={`p-2.5 rounded-lg border flex items-center justify-center gap-1 text-sm transition-colors ${
                            editForm.vipType === 'limited'
                              ? 'border-amber-500 bg-amber-500/10 text-amber-400'
                              : 'border-white/10 text-white/60 hover:border-white/20'
                          }`}
                        >
                          <Calendar className="w-3 h-3" />
                          Limited
                        </button>
                        <button
                          onClick={() => setEditForm({ ...editForm, vipType: 'forever' })}
                          className={`p-2.5 rounded-lg border flex items-center justify-center gap-1 text-sm transition-colors ${
                            editForm.vipType === 'forever'
                              ? 'border-amber-500 bg-amber-500/10 text-amber-400'
                              : 'border-white/10 text-white/60 hover:border-white/20'
                          }`}
                        >
                          <Infinity className="w-3 h-3" />
                          Forever
                        </button>
                      </div>
                      <input
                        type="text"
                        value={editForm.vipReason}
                        onChange={(e) => setEditForm({ ...editForm, vipReason: e.target.value })}
                        placeholder="Reason for VIP..."
                        className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white placeholder:text-white/40 focus:outline-none focus:border-amber-500/50 text-sm"
                      />
                    </div>
                  )}
                </div>

                <button
                  onClick={handleSaveEdit}
                  disabled={saving}
                  className="w-full py-3 bg-gradient-to-r from-amber-500 to-amber-600 text-black font-bold rounded-lg hover:from-amber-400 hover:to-amber-500 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {saving ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <Check className="w-4 h-4" />
                  )}
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}