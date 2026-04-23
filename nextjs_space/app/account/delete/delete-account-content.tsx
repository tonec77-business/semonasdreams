'use client';

import { useState } from 'react';
import { useSession, signOut } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { ArrowLeft, AlertTriangle, Trash2, Check, Loader2, Shield, Mail } from 'lucide-react';

export default function DeleteAccountContent() {
  const { data: session, status } = useSession() || {};
  const router = useRouter();
  const [confirmText, setConfirmText] = useState('');
  const [understanding, setUnderstanding] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const canDelete = confirmText === 'DELETE' && understanding;

  const handleDelete = async () => {
    if (!canDelete) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/account/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirmation: 'DELETE' }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({ error: 'Deletion failed' }));
        throw new Error(data.error || 'Unable to delete account. Please email support@semonasdreams.com for assistance.');
      }
      setSuccess(true);
      setTimeout(async () => {
        await signOut({ callbackUrl: '/' });
      }, 3000);
    } catch (e: any) {
      setError(e.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center px-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="max-w-md w-full bg-white/[0.03] border border-white/10 rounded-2xl p-8 text-center"
        >
          <div className="w-16 h-16 rounded-full bg-green-500/20 border border-green-500/30 flex items-center justify-center mx-auto mb-4">
            <Check className="w-8 h-8 text-green-400" />
          </div>
          <h1 className="text-2xl font-formal font-light text-white mb-3">Account Deleted</h1>
          <p className="text-platinum-400 font-formal text-sm leading-relaxed">
            Your account and all associated data have been permanently removed. You&apos;ll be signed out momentarily.
          </p>
          <p className="text-platinum-500 text-xs mt-4">Thank you for having been part of Semona&apos;s Dreams.</p>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      {/* Header */}
      <div className="relative border-b border-white/5">
        <div className="absolute inset-0 bg-gradient-to-b from-red-500/5 to-transparent pointer-events-none" />
        <div className="max-w-3xl mx-auto px-6 py-12 md:py-16 relative z-10">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 text-sm text-platinum-500 hover:text-gold-400 transition-colors mb-8 font-formal"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Dashboard
          </Link>
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-12 relative flex-shrink-0">
              <Image
                src="/hummingbird-logo.png"
                alt="Semona's Dreams"
                fill
                className="object-contain drop-shadow-[0_0_8px_rgba(212,175,55,0.3)]"
                sizes="48px"
              />
            </div>
            <div>
              <h1 className="text-3xl md:text-4xl font-formal font-light text-white tracking-wide">Delete Your Account</h1>
              <p className="text-sm text-platinum-500 font-formal mt-1">This action is permanent and cannot be undone.</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-6 py-12">
        {status !== 'authenticated' ? (
          <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-8 text-center">
            <Shield className="w-12 h-12 text-gold-400 mx-auto mb-4" />
            <h2 className="text-xl font-formal text-white mb-3">Please sign in first</h2>
            <p className="text-platinum-400 font-formal text-sm mb-6">
              You must be signed in to delete your account. If you don&apos;t have access to your account, email{' '}
              <a href="mailto:support@semonasdreams.com" className="text-gold-400 hover:text-gold-300">
                support@semonasdreams.com
              </a>{' '}
              from your registered email address and we&apos;ll delete it for you within 30 days.
            </p>
            <Link
              href="/login?callbackUrl=/account/delete"
              className="inline-block px-6 py-2.5 rounded-lg bg-gold-400 text-black font-formal font-medium hover:bg-gold-300 transition-colors"
            >
              Sign In
            </Link>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Account info */}
            <div className="bg-white/[0.03] border border-white/10 rounded-xl p-5">
              <p className="text-xs uppercase tracking-wider text-platinum-500 font-formal mb-2">Signed in as</p>
              <p className="text-white font-formal">{session?.user?.email}</p>
            </div>

            {/* What will be deleted */}
            <div className="bg-red-500/5 border border-red-500/20 rounded-xl p-6">
              <div className="flex items-start gap-3 mb-4">
                <AlertTriangle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
                <div>
                  <h2 className="text-white font-formal font-medium mb-1">What will be permanently deleted</h2>
                  <p className="text-platinum-400 text-sm font-formal">All of the following will be removed within 30 days and cannot be recovered:</p>
                </div>
              </div>
              <ul className="space-y-2 pl-8 text-sm text-platinum-300 font-formal">
                <li>• Your account and profile information (name, email, password)</li>
                <li>• All books you&apos;ve uploaded</li>
                <li>• All generated movies, scenes, audio, and images</li>
                <li>• All your projects and drafts</li>
                <li>• Referral history and earned credits</li>
                <li>• Payment history (except as required by tax/financial law, see Privacy Policy § 8)</li>
                <li>• Your content from cloud storage (S3)</li>
              </ul>
            </div>

            {/* Retained data */}
            <div className="bg-white/[0.03] border border-white/10 rounded-xl p-6">
              <h2 className="text-white font-formal font-medium mb-3 flex items-center gap-2">
                <Shield className="w-4 h-4 text-gold-400" /> What may be retained (and why)
              </h2>
              <ul className="space-y-2 pl-6 text-sm text-platinum-300 font-formal">
                <li>• Payment/invoice records — retained for up to 7 years to comply with U.S. tax law</li>
                <li>• Anonymized, aggregated usage analytics — cannot be tied back to you</li>
                <li>• Backup snapshots — cycled out within 30 days</li>
              </ul>
            </div>

            {/* Alternatives */}
            <div className="bg-gold-400/5 border border-gold-400/20 rounded-xl p-6">
              <h2 className="text-white font-formal font-medium mb-3">Before you go — consider these alternatives</h2>
              <div className="space-y-3 text-sm text-platinum-300 font-formal">
                <p>• <Link href="/settings" className="text-gold-400 hover:text-gold-300">Pause your subscription</Link> if you just want to stop being billed.</p>
                <p>• Email <a href="mailto:support@semonasdreams.com" className="text-gold-400 hover:text-gold-300">support@semonasdreams.com</a> if something went wrong — we&apos;ll try to make it right.</p>
                <p>• <Link href="/dashboard" className="text-gold-400 hover:text-gold-300">Export your data</Link> first if you want to keep copies of anything.</p>
              </div>
            </div>

            {/* Confirmation */}
            <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-6 space-y-5">
              <h2 className="text-white font-formal font-medium text-lg">Confirm deletion</h2>

              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={understanding}
                  onChange={(e) => setUnderstanding(e.target.checked)}
                  className="mt-1 w-4 h-4 rounded border-white/20 bg-black/40 accent-red-500"
                />
                <span className="text-sm text-platinum-300 font-formal leading-relaxed">
                  I understand that this will permanently delete my account and all associated data, and that this action cannot be undone.
                </span>
              </label>

              <div>
                <label className="text-sm text-platinum-400 font-formal block mb-2">
                  Type <span className="text-red-400 font-semibold">DELETE</span> to confirm:
                </label>
                <input
                  type="text"
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                  placeholder="DELETE"
                  className="w-full px-4 py-2.5 rounded-lg bg-black/40 border border-white/10 text-white font-formal tracking-wider placeholder:text-white/20 focus:outline-none focus:border-red-400/50"
                  autoComplete="off"
                />
              </div>

              {error && (
                <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3 text-sm text-red-300 font-formal">
                  {error}
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <button
                  onClick={() => router.push('/dashboard')}
                  disabled={loading}
                  className="flex-1 px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white font-formal hover:bg-white/10 transition-colors disabled:opacity-50"
                >
                  Cancel — Keep My Account
                </button>
                <button
                  onClick={handleDelete}
                  disabled={!canDelete || loading}
                  className="flex-1 px-4 py-3 rounded-lg bg-red-500/90 text-white font-formal font-medium hover:bg-red-500 transition-colors disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> Deleting…
                    </>
                  ) : (
                    <>
                      <Trash2 className="w-4 h-4" /> Permanently Delete My Account
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Footer */}
            <div className="text-center text-xs text-platinum-500 font-formal pt-4">
              <p className="mb-2 flex items-center justify-center gap-1.5">
                <Mail className="w-3 h-3" /> Need help? Email <a href="mailto:support@semonasdreams.com" className="text-gold-400 hover:text-gold-300">support@semonasdreams.com</a>
              </p>
              <p>
                See our <Link href="/privacy" className="text-platinum-400 hover:text-gold-400">Privacy Policy</Link>{' '}
                for details on data retention.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
