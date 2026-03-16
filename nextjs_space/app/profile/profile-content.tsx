"use client";
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useCallback } from 'react';
import { Header } from '../components/header';
import { CloudBackground } from '../components/cloud-background';
import { HummingbirdBackground } from '../components/hummingbird-bg';
import Image from 'next/image';
import { motion } from 'framer-motion';
import {
  Loader2, User, Camera, Save, Users, BookOpen, Video,
  Gift, Copy, Check, Crown, Shield, Eye, EyeOff, Star, RefreshCw, Clock,
  Award, Zap, Sparkles
} from 'lucide-react';

const BADGE_ICONS: Record<string, { icon: React.ReactNode; color: string; label: string }> = {
  bronze: { icon: <Award className="w-5 h-5" />, color: 'text-orange-400', label: 'Bronze Ambassador' },
  silver: { icon: <Star className="w-5 h-5" />, color: 'text-gray-300', label: 'Silver Ambassador' },
  gold: { icon: <Crown className="w-5 h-5" />, color: 'text-yellow-400', label: 'Gold Ambassador' },
};

export function ProfileContent() {
  const { data: session, status: authStatus } = useSession() || {};
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profile, setProfile] = useState<any>(null);
  const [name, setName] = useState('');
  const [bio, setBio] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const [imageUrl, setImageUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [referralStats, setReferralStats] = useState<any>(null);
  const [regenerating, setRegenerating] = useState(false);

  useEffect(() => {
    if (authStatus === 'unauthenticated') router.replace('/login');
  }, [authStatus, router]);

  const fetchProfile = useCallback(async () => {
    try {
      const res = await fetch('/api/profile');
      if (res.ok) {
        const data = await res.json();
        setProfile(data);
        setName(data.name || '');
        setBio(data.bio || '');
        setIsPublic(data.isPublicProfile);
        setImageUrl(data.profileImageUrl || '');
      }
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  }, []);

  const fetchReferralStats = useCallback(async () => {
    try {
      const res = await fetch('/api/referral');
      if (res.ok) {
        const data = await res.json();
        setReferralStats(data);
      }
    } catch (err) {
      console.error(err);
    }
  }, []);

  useEffect(() => {
    if (authStatus === 'authenticated') {
      fetchProfile();
      fetchReferralStats();
    }
  }, [authStatus, fetchProfile, fetchReferralStats]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, bio, isPublicProfile: isPublic }),
      });
      if (res.ok) {
        fetchProfile();
      }
    } catch (err) {
      console.error(err);
    }
    setSaving(false);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Please select an image file');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert('Image must be under 5MB');
      return;
    }

    setUploading(true);
    try {
      const presignedRes = await fetch('/api/upload/presigned', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: `profile-${Date.now()}-${file.name}`,
          contentType: file.type,
          isPublic: true,
        }),
      });

      if (!presignedRes.ok) throw new Error('Failed to get upload URL');
      const { uploadUrl, cloud_storage_path } = await presignedRes.json();

      const headers: HeadersInit = { 'Content-Type': file.type };
      if (uploadUrl.includes('content-disposition')) {
        headers['Content-Disposition'] = 'attachment';
      }

      await fetch(uploadUrl, {
        method: 'PUT',
        headers,
        body: file,
      });

      const bucketName = process.env.NEXT_PUBLIC_AWS_BUCKET_NAME || 'abacus-app-uploads';
      const region = 'us-east-1';
      const publicUrl = `https://${bucketName}.s3.${region}.amazonaws.com/${cloud_storage_path}`;

      await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profileImageUrl: publicUrl, profileImagePath: cloud_storage_path }),
      });

      setImageUrl(publicUrl);
      fetchProfile();
    } catch (err) {
      console.error(err);
      alert('Failed to upload image');
    }
    setUploading(false);
  };

  const copyReferralCode = () => {
    if (referralStats?.referralCode) {
      navigator.clipboard.writeText(referralStats.referralCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const regenerateCode = async () => {
    setRegenerating(true);
    try {
      const res = await fetch('/api/referral', { method: 'PATCH' });
      if (res.ok) {
        fetchReferralStats();
      }
    } catch (err) {
      console.error(err);
    }
    setRegenerating(false);
  };

  const formatDate = (dateStr: string) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  if (authStatus === 'loading' || loading) {
    return <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-gold-400" /></div>;
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] relative overflow-hidden">
      <CloudBackground variant="dark" />
      <HummingbirdBackground variant="dark" />
      <div className="relative z-10">
        <Header />
        <main className="max-w-4xl mx-auto px-4 py-8">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <h1 className="text-3xl font-bold text-white mb-8 font-formal">Your <span className="text-gold-400">Profile</span></h1>

            <div className="grid md:grid-cols-[280px_1fr] gap-8">
              {/* Left Column - Photo & Stats */}
              <div className="space-y-6">
                {/* Profile Photo */}
                <div className="bg-[#111111] border border-white/5 rounded-xl p-6 text-center">
                  <div className="relative w-32 h-32 mx-auto mb-4">
                    <div className="w-full h-full rounded-full bg-gradient-to-br from-gold-500/20 to-gold-600/10 overflow-hidden">
                      {imageUrl ? (
                        <Image src={imageUrl} alt="Profile" fill className="object-cover rounded-full" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <User className="w-12 h-12 text-gold-400" />
                        </div>
                      )}
                    </div>
                    <label className="absolute bottom-0 right-0 w-10 h-10 rounded-full bg-gold-500 flex items-center justify-center cursor-pointer hover:bg-gold-400 transition-all btn-hummingbird">
                      {uploading ? <Loader2 className="w-5 h-5 animate-spin text-black" /> : <Camera className="w-5 h-5 text-black" />}
                      <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" disabled={uploading} />
                    </label>
                  </div>
                  <h2 className="text-lg font-semibold text-white">{profile?.name || 'No name set'}</h2>
                  <p className="text-sm text-platinum-500">{profile?.email}</p>
                  <div className="flex items-center justify-center gap-1 mt-2">
                    <Crown className="w-4 h-4 text-gold-400" />
                    <span className="text-sm text-gold-400 capitalize">{profile?.subscriptionPlan}</span>
                  </div>
                  {/* Ambassador Badge */}
                  {referralStats?.ambassadorBadge && BADGE_ICONS[referralStats.ambassadorBadge] && (
                    <div className={`flex items-center justify-center gap-1 mt-2 ${BADGE_ICONS[referralStats.ambassadorBadge].color}`}>
                      {BADGE_ICONS[referralStats.ambassadorBadge].icon}
                      <span className="text-sm font-medium">{BADGE_ICONS[referralStats.ambassadorBadge].label}</span>
                    </div>
                  )}
                </div>

                {/* Stats */}
                <div className="bg-[#111111] border border-white/5 rounded-xl p-4">
                  <h3 className="text-sm font-medium text-platinum-400 mb-3">Your Stats</h3>
                  <div className="space-y-3">
                    <div className="flex justify-between text-sm">
                      <span className="text-platinum-500 flex items-center gap-2"><BookOpen className="w-4 h-4" /> Books</span>
                      <span className="text-white">{profile?._count?.books || 0}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-platinum-500 flex items-center gap-2"><Video className="w-4 h-4" /> Projects</span>
                      <span className="text-white">{profile?._count?.projects || 0}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-platinum-500 flex items-center gap-2"><Users className="w-4 h-4" /> Friends</span>
                      <span className="text-white">{profile?.friendCount || 0}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column - Edit Form */}
              <div className="space-y-6">
                {/* Edit Profile */}
                <div className="bg-[#111111] border border-white/5 rounded-xl p-6">
                  <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                    <User className="w-5 h-5 text-gold-400" /> Edit Profile
                  </h3>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-platinum-400 mb-2">Display Name</label>
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Your name"
                        maxLength={100}
                        className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder:text-platinum-600 focus:border-gold-400 focus:ring-1 focus:ring-gold-400 outline-none transition-all"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-platinum-400 mb-2">Bio</label>
                      <textarea
                        value={bio}
                        onChange={(e) => setBio(e.target.value)}
                        placeholder="Tell others about yourself..."
                        maxLength={1000}
                        rows={4}
                        className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder:text-platinum-600 focus:border-gold-400 focus:ring-1 focus:ring-gold-400 outline-none transition-all resize-none"
                      />
                      <p className="text-xs text-platinum-600 mt-1">{bio.length}/1000</p>
                    </div>

                    <div className="flex items-center justify-between py-3 border-t border-white/5">
                      <div className="flex items-center gap-3">
                        {isPublic ? <Eye className="w-5 h-5 text-green-400" /> : <EyeOff className="w-5 h-5 text-platinum-500" />}
                        <div>
                          <p className="text-sm font-medium text-white">Public Profile</p>
                          <p className="text-xs text-platinum-500">Allow others to view your profile</p>
                        </div>
                      </div>
                      <button
                        onClick={() => setIsPublic(!isPublic)}
                        className={`w-12 h-6 rounded-full transition-all ${isPublic ? 'bg-gold-500' : 'bg-white/10'}`}
                      >
                        <div className={`w-5 h-5 rounded-full bg-white transition-all ${isPublic ? 'ml-6' : 'ml-0.5'}`} />
                      </button>
                    </div>

                    <button
                      onClick={handleSave}
                      disabled={saving}
                      className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gold-500 text-black font-semibold hover:bg-gold-400 disabled:opacity-50 transition-all btn-primary-gold"
                    >
                      {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                      Save Changes
                    </button>
                  </div>
                </div>

                {/* Enhanced Referral Section */}
                <div id="referrals" className="bg-gradient-to-br from-[#111111] to-[#1a1a0a] border border-gold-500/30 rounded-xl p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                      <Gift className="w-5 h-5 text-gold-400" /> Referral Rewards
                    </h3>
                    {referralStats?.ambassadorBadge && BADGE_ICONS[referralStats.ambassadorBadge] && (
                      <span className={`flex items-center gap-1 px-3 py-1 rounded-full bg-black/30 ${BADGE_ICONS[referralStats.ambassadorBadge].color}`}>
                        {BADGE_ICONS[referralStats.ambassadorBadge].icon}
                        <span className="text-xs font-medium">{BADGE_ICONS[referralStats.ambassadorBadge].label}</span>
                      </span>
                    )}
                  </div>

                  {/* How it works highlight */}
                  <div className="bg-gold-500/10 rounded-lg p-4 mb-4 border border-gold-500/20">
                    <div className="flex items-start gap-3">
                      <Sparkles className="w-5 h-5 text-gold-400 mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="text-sm font-semibold text-gold-400 mb-1">You Both Get Rewarded!</p>
                        <p className="text-xs text-platinum-400">
                          Share your code → Your friend gets <span className="text-gold-400 font-medium">1 free month</span>. 
                          When they subscribe, you also get <span className="text-gold-400 font-medium">1 free month</span>!
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Referral Code */}
                  <div className="mb-4">
                    <label className="text-xs text-platinum-500 mb-2 block">Your Referral Code</label>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 px-4 py-3 rounded-xl bg-gold-500/10 border border-gold-500/30 text-center relative overflow-hidden">
                        <span className="text-xl font-mono font-bold text-gold-400 tracking-widest">
                          {referralStats?.referralCode || '...'}
                        </span>
                        <div className="absolute inset-0 shimmer pointer-events-none" />
                      </div>
                      <button
                        onClick={copyReferralCode}
                        className="p-3 rounded-xl bg-gold-500 text-black hover:bg-gold-400 transition-all btn-hummingbird"
                      >
                        {copied ? <Check className="w-5 h-5" /> : <Copy className="w-5 h-5" />}
                      </button>
                      <button
                        onClick={regenerateCode}
                        disabled={regenerating}
                        className="p-3 rounded-xl bg-white/5 border border-white/10 text-platinum-400 hover:bg-white/10 transition-all"
                        title="Generate new code"
                      >
                        <RefreshCw className={`w-5 h-5 ${regenerating ? 'animate-spin' : ''}`} />
                      </button>
                    </div>
                    {referralStats?.codeExpiresAt && (
                      <p className="text-xs text-platinum-500 mt-2 flex items-center gap-1">
                        <Clock className="w-3 h-3" /> Expires {formatDate(referralStats.codeExpiresAt)}
                      </p>
                    )}
                  </div>

                  {/* Stats Grid */}
                  {referralStats && (
                    <div className="grid grid-cols-4 gap-2 mb-4">
                      <div className="text-center p-3 rounded-lg bg-black/20">
                        <p className="text-xl font-bold text-white">{referralStats.totalReferrals}</p>
                        <p className="text-xs text-platinum-500">Referrals</p>
                      </div>
                      <div className="text-center p-3 rounded-lg bg-black/20">
                        <p className="text-xl font-bold text-green-400">{referralStats.paidReferrals}</p>
                        <p className="text-xs text-platinum-500">Paid</p>
                      </div>
                      <div className="text-center p-3 rounded-lg bg-black/20">
                        <p className="text-xl font-bold text-gold-400">{referralStats.freeMonthsEarned}</p>
                        <p className="text-xs text-platinum-500">Months Earned</p>
                      </div>
                      <div className="text-center p-3 rounded-lg bg-black/20">
                        <p className="text-xl font-bold text-blue-400">{referralStats.freeMonthsAvailable}</p>
                        <p className="text-xs text-platinum-500">Available</p>
                      </div>
                    </div>
                  )}

                  {/* Ambassador Progress */}
                  {referralStats?.nextTier && (
                    <div className="bg-black/20 rounded-lg p-4 mb-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs text-platinum-400">Progress to {referralStats.nextTier.badge.charAt(0).toUpperCase() + referralStats.nextTier.badge.slice(1)} Ambassador</span>
                        <span className="text-xs text-gold-400">{referralStats.paidReferrals}/{referralStats.nextTier.threshold}</span>
                      </div>
                      <div className="h-2 bg-black/40 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-gradient-to-r from-gold-500 to-gold-400 rounded-full transition-all duration-500"
                          style={{ width: `${Math.min((referralStats.paidReferrals / referralStats.nextTier.threshold) * 100, 100)}%` }}
                        />
                      </div>
                      <p className="text-xs text-platinum-500 mt-2">
                        <Zap className="w-3 h-3 inline mr-1 text-gold-400" />
                        {referralStats.nextTier.remaining} more to unlock: <span className="text-gold-400">{referralStats.nextTier.reward}</span>
                      </p>
                    </div>
                  )}

                  {/* Ambassador Tiers */}
                  <div className="border-t border-white/5 pt-4">
                    <p className="text-xs text-platinum-500 mb-3">Ambassador Tiers</p>
                    <div className="space-y-2">
                      <div className={`flex items-center justify-between p-2 rounded-lg ${referralStats?.currentTier === 'bronze' || referralStats?.currentTier === 'silver' || referralStats?.currentTier === 'gold' ? 'bg-orange-500/10 border border-orange-500/30' : 'bg-black/10'}`}>
                        <span className="text-sm flex items-center gap-2">
                          <Award className="w-4 h-4 text-orange-400" />
                          <span className="text-orange-400">Bronze</span>
                          <span className="text-platinum-500">· 3 referrals</span>
                        </span>
                        <span className="text-xs text-platinum-400">+1 free month</span>
                      </div>
                      <div className={`flex items-center justify-between p-2 rounded-lg ${referralStats?.currentTier === 'silver' || referralStats?.currentTier === 'gold' ? 'bg-gray-400/10 border border-gray-400/30' : 'bg-black/10'}`}>
                        <span className="text-sm flex items-center gap-2">
                          <Star className="w-4 h-4 text-gray-300" />
                          <span className="text-gray-300">Silver</span>
                          <span className="text-platinum-500">· 10 referrals</span>
                        </span>
                        <span className="text-xs text-platinum-400">+3 months + AI Book</span>
                      </div>
                      <div className={`flex items-center justify-between p-2 rounded-lg ${referralStats?.currentTier === 'gold' ? 'bg-yellow-500/10 border border-yellow-500/30' : 'bg-black/10'}`}>
                        <span className="text-sm flex items-center gap-2">
                          <Crown className="w-4 h-4 text-yellow-400" />
                          <span className="text-yellow-400">Gold</span>
                          <span className="text-platinum-500">· 25 referrals</span>
                        </span>
                        <span className="text-xs text-gold-400 font-medium">12 months + Studio forever</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Security Info */}
                <div className="bg-[#111111] border border-white/5 rounded-xl p-6">
                  <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                    <Shield className="w-5 h-5 text-gold-400" /> Account Security
                  </h3>
                  <ul className="space-y-2 text-sm text-platinum-400">
                    <li className="flex items-center gap-2"><Check className="w-4 h-4 text-green-400" /> Password protected</li>
                    <li className="flex items-center gap-2"><Check className="w-4 h-4 text-green-400" /> Secure session management</li>
                    <li className="flex items-center gap-2"><Check className="w-4 h-4 text-green-400" /> Rate-limited APIs</li>
                    <li className="flex items-center gap-2"><Check className="w-4 h-4 text-green-400" /> Input sanitization</li>
                  </ul>
                </div>
              </div>
            </div>
          </motion.div>
        </main>
      </div>
    </div>
  );
}
