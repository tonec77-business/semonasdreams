"use client";
import { signIn, useSession } from 'next-auth/react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState, useEffect, Suspense } from 'react';
import { Mail, Lock, User, ArrowRight, Eye, EyeOff, Gift, Sparkles } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { CloudBackground } from '../components/cloud-background';
import { HummingbirdBackground } from '../components/hummingbird-bg';

function SignupFormInner() {
  const { status } = useSession() || {};
  const router = useRouter();
  const searchParams = useSearchParams();
  const inviteCode = searchParams?.get('invite') || '';
  const roleParam = searchParams?.get('role') || '';
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [referralCode, setReferralCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPw, setShowPw] = useState(false);

  useEffect(() => {
    if (status === 'authenticated') router.replace('/dashboard');
  }, [status, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password?.length < 6) { setError('Password must be at least 6 characters'); return; }
    setLoading(true);
    try {
      const res = await fetch('/api/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, name, ...(roleParam === 'author' ? { role: 'author' } : {}) }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data?.error ?? 'Signup failed'); setLoading(false); return; }
      
      // Apply referral code if provided
      if (referralCode.trim() && data.id) {
        try {
          await fetch('/api/referral', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ referralCode: referralCode.trim().toUpperCase(), userId: data.id }),
          });
        } catch (e) {
          console.log('Referral code apply failed:', e);
        }
      }
      
      const signInRes = await signIn('credentials', { email, password, redirect: false });
      if (signInRes?.error) { setError('Account created. Please sign in.'); setLoading(false); return; }

      // Auto-redeem F&F invite code after successful login
      if (inviteCode) {
        try {
          await fetch('/api/admin/invites/redeem', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ code: inviteCode.trim().toUpperCase() }),
          });
        } catch (err) {
          console.log('F&F invite redeem failed:', err);
        }
      }

      router.replace('/dashboard');
    } catch {
      setError('Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-[#0a0a0a] relative overflow-hidden">
      <CloudBackground variant="dark" />
      <HummingbirdBackground variant="dark" />
      <div className="w-full max-w-md relative z-10">
        <div className="text-center mb-8">
          {/* Big logo on signup */}
          <Link href="/" className="inline-flex flex-col items-center gap-3 mb-8">
            <div className="w-24 h-24 relative">
              <Image src="/hummingbird-logo.png" alt="Semona's Dreams hummingbird logo" fill className="object-contain drop-shadow-[0_0_20px_rgba(212,175,55,0.4)]" sizes="96px" />
            </div>
            <span className="text-2xl font-semibold text-white font-formal tracking-wide">Semona&apos;s Dreams</span>
          </Link>
          <h1 className="text-2xl font-bold text-white">Create your account</h1>
          <p className="text-platinum-500 mt-1">Start turning books into cinematic dreams</p>
        </div>
        {inviteCode && (
          <div className="mb-4 bg-gold-400/10 border border-gold-400/30 rounded-2xl p-4 flex items-start gap-3">
            <Sparkles className="w-5 h-5 text-gold-400 mt-0.5 shrink-0" />
            <div>
              <p className="text-gold-400 font-semibold text-sm">You&apos;ve been invited! ✨</p>
              <p className="text-platinum-400 text-xs mt-1">Create your account to activate your exclusive Friends &amp; Family benefits.</p>
            </div>
          </div>
        )}
        <form onSubmit={handleSubmit} className="bg-[#111111] border border-white/10 rounded-2xl p-8 space-y-5">
          {error && <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm rounded-lg p-3">{error}</div>}
          <div>
            <label className="text-sm text-platinum-400 mb-1 block">Name</label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-platinum-600" />
              <input type="text" value={name} onChange={e => setName(e.target.value)} required
                className="w-full pl-10 pr-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-platinum-600 focus:border-gold-400 focus:ring-1 focus:ring-gold-400 outline-none transition-all"
                placeholder="Your name" />
            </div>
          </div>
          <div>
            <label className="text-sm text-platinum-400 mb-1 block">Email</label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-platinum-600" />
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} required
                className="w-full pl-10 pr-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-platinum-600 focus:border-gold-400 focus:ring-1 focus:ring-gold-400 outline-none transition-all"
                placeholder="your@email.com" />
            </div>
          </div>
          <div>
            <label className="text-sm text-platinum-400 mb-1 block">Password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-platinum-600" />
              <input type={showPw ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} required
                className="w-full pl-10 pr-12 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-platinum-600 focus:border-gold-400 focus:ring-1 focus:ring-gold-400 outline-none transition-all"
                placeholder="Min 6 characters" />
              <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-platinum-600 hover:text-platinum-300">
                {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          <div>
            <label className="text-sm text-platinum-400 mb-1 block">Referral Code <span className="text-platinum-600">(optional)</span></label>
            <div className="relative">
              <Gift className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-platinum-600" />
              <input type="text" value={referralCode} onChange={e => setReferralCode(e.target.value.toUpperCase())}
                className="w-full pl-10 pr-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-platinum-600 focus:border-gold-400 focus:ring-1 focus:ring-gold-400 outline-none transition-all font-mono tracking-widest"
                placeholder="XXXXXXXX" maxLength={8} />
            </div>
            <p className="text-xs text-gold-400/80 mt-1">🎁 Enter a friend&apos;s code and you BOTH get 1 free month!</p>
          </div>
          <button type="submit" disabled={loading}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-white text-black hover:bg-platinum-100 disabled:opacity-50 font-semibold transition-all">
            {loading ? 'Creating account...' : <><span>Sign Up</span><ArrowRight className="w-4 h-4" /></>}
          </button>
          <p className="text-center text-sm text-platinum-500">
            Already have an account? <Link href="/login" className="text-gold-400 hover:text-gold-300 font-medium">Sign in</Link>
          </p>
        </form>
      </div>
    </div>
  );
}

export function SignupForm() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#0a0a0a]" />}>
      <SignupFormInner />
    </Suspense>
  );
}
