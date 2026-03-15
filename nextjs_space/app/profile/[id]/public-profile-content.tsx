"use client";
import { useSession } from 'next-auth/react';
import { useRouter, useParams } from 'next/navigation';
import { useEffect, useState, useCallback } from 'react';
import { Header } from '../../components/header';
import { CloudBackground } from '../../components/cloud-background';
import { HummingbirdBackground } from '../../components/hummingbird-bg';
import Image from 'next/image';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  Loader2, User, ArrowLeft, BookOpen, Video, Crown, UserPlus, Check,
  MessageCircle, Share2, Lock
} from 'lucide-react';

export function PublicProfileContent() {
  const { data: session, status: authStatus } = useSession() || {};
  const router = useRouter();
  const params = useParams();
  const profileId = params?.id as string;
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<any>(null);
  const [error, setError] = useState('');
  const [sendingRequest, setSendingRequest] = useState(false);

  const fetchProfile = useCallback(async () => {
    try {
      const res = await fetch(`/api/profile/${profileId}`);
      if (res.ok) {
        const data = await res.json();
        setProfile(data);
      } else {
        const err = await res.json();
        setError(err.error || 'Failed to load profile');
      }
    } catch (err) {
      setError('Failed to load profile');
    }
    setLoading(false);
  }, [profileId]);

  useEffect(() => {
    if (profileId) fetchProfile();
  }, [profileId, fetchProfile]);

  const sendFriendRequest = async () => {
    if (!session?.user) {
      router.push('/login');
      return;
    }
    setSendingRequest(true);
    try {
      const res = await fetch('/api/friends', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ friendId: profileId }),
      });
      if (res.ok) {
        setProfile((prev: any) => ({ ...prev, friendshipStatus: 'pending' }));
      } else {
        const err = await res.json();
        alert(err.error || 'Failed to send request');
      }
    } catch (err) {
      console.error(err);
    }
    setSendingRequest(false);
  };

  if (loading) {
    return <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-gold-400" /></div>;
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] relative overflow-hidden">
        <CloudBackground variant="dark" />
        <HummingbirdBackground variant="dark" />
        <div className="relative z-10">
          <Header />
          <main className="max-w-4xl mx-auto px-4 py-8">
            <Link href="/friends" className="inline-flex items-center gap-1 text-sm text-platinum-500 hover:text-gold-400 mb-6">
              <ArrowLeft className="w-4 h-4" /> Back
            </Link>
            <div className="text-center py-16">
              <Lock className="w-16 h-16 text-platinum-600 mx-auto mb-4" />
              <h2 className="text-xl font-semibold text-white mb-2">Profile Unavailable</h2>
              <p className="text-platinum-500">{error}</p>
            </div>
          </main>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] relative overflow-hidden">
      <CloudBackground variant="dark" />
      <HummingbirdBackground variant="dark" />
      <div className="relative z-10">
        <Header />
        <main className="max-w-4xl mx-auto px-4 py-8">
          <Link href="/friends" className="inline-flex items-center gap-1 text-sm text-platinum-500 hover:text-gold-400 mb-6">
            <ArrowLeft className="w-4 h-4" /> Back
          </Link>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <div className="bg-[#111111] border border-white/5 rounded-xl p-8">
              <div className="flex flex-col md:flex-row items-center md:items-start gap-6">
                {/* Avatar */}
                <div className="w-32 h-32 rounded-full bg-gradient-to-br from-gold-500/20 to-gold-600/10 overflow-hidden flex-shrink-0">
                  {profile?.profileImageUrl ? (
                    <Image src={profile.profileImageUrl} alt="Profile" width={128} height={128} className="object-cover w-full h-full" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <User className="w-12 h-12 text-gold-400" />
                    </div>
                  )}
                </div>

                {/* Info */}
                <div className="flex-1 text-center md:text-left">
                  <h1 className="text-2xl font-bold text-white mb-1">{profile?.name || 'Anonymous'}</h1>
                  <div className="flex items-center justify-center md:justify-start gap-2 mb-3">
                    <Crown className="w-4 h-4 text-gold-400" />
                    <span className="text-sm text-gold-400 capitalize">{profile?.subscriptionPlan}</span>
                  </div>
                  {profile?.bio && (
                    <p className="text-platinum-400 mb-4 max-w-md">{profile.bio}</p>
                  )}

                  {/* Stats */}
                  <div className="flex items-center justify-center md:justify-start gap-6 mb-6">
                    <div className="text-center">
                      <p className="text-xl font-bold text-white">{profile?._count?.books || 0}</p>
                      <p className="text-xs text-platinum-500">Books</p>
                    </div>
                    <div className="text-center">
                      <p className="text-xl font-bold text-white">{profile?._count?.projects || 0}</p>
                      <p className="text-xs text-platinum-500">Projects</p>
                    </div>
                  </div>

                  {/* Actions */}
                  {!profile?.isOwnProfile && (
                    <div className="flex items-center justify-center md:justify-start gap-3">
                      {profile?.friendshipStatus === 'accepted' ? (
                        <>
                          <span className="flex items-center gap-2 px-4 py-2 rounded-xl bg-green-500/20 text-green-400 text-sm">
                            <Check className="w-4 h-4" /> Friends
                          </span>
                          <Link href="/friends" className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gold-500 text-black text-sm font-semibold hover:bg-gold-400">
                            <MessageCircle className="w-4 h-4" /> Message
                          </Link>
                        </>
                      ) : profile?.friendshipStatus === 'pending' ? (
                        <span className="flex items-center gap-2 px-4 py-2 rounded-xl bg-yellow-500/20 text-yellow-400 text-sm">
                          <Loader2 className="w-4 h-4" /> Request Pending
                        </span>
                      ) : (
                        <button
                          onClick={sendFriendRequest}
                          disabled={sendingRequest}
                          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gold-500 text-black text-sm font-semibold hover:bg-gold-400 disabled:opacity-50"
                        >
                          {sendingRequest ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
                          Add Friend
                        </button>
                      )}
                    </div>
                  )}

                  {profile?.isOwnProfile && (
                    <Link href="/profile" className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 text-white text-sm hover:bg-white/20">
                      Edit Profile
                    </Link>
                  )}
                </div>
              </div>
            </div>

            {/* Member Since */}
            <div className="mt-6 text-center text-sm text-platinum-600">
              Member since {new Date(profile?.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
            </div>
          </motion.div>
        </main>
      </div>
    </div>
  );
}
