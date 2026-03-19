"use client";
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useRef } from 'react';
import { AuthorHeader } from '../../components/author-header';
import { CloudBackground } from '../../components/cloud-background';
import { HummingbirdBackground } from '../../components/hummingbird-bg';
import { Upload, FileText, Loader2, CheckCircle, AlertTriangle, BookOpen, Gift, Sparkles } from 'lucide-react';

export function AuthorUploadContent() {
  const { status } = useSession() || {};
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState<'form' | 'uploading' | 'processing' | 'done' | 'error'>('form');
  const [dragOver, setDragOver] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [authorName, setAuthorName] = useState('');
  const [genre, setGenre] = useState('');
  const [description, setDescription] = useState('');
  const [copyright, setCopyright] = useState(false);
  const [error, setError] = useState('');
  const [progress, setProgress] = useState('');
  const [trialEligible, setTrialEligible] = useState(false);
  const [trialActivating, setTrialActivating] = useState(false);
  const [trialActivated, setTrialActivated] = useState(false);

  // Check trial eligibility on success
  const checkTrialEligibility = async () => {
    try {
      const res = await fetch('/api/author/trial');
      if (res.ok) {
        const data = await res.json();
        if (data.isAuthor && !data.trialUsed && !data.trialActive && data.hasUploadedBook) {
          setTrialEligible(true);
        }
      }
    } catch { /* ignore */ }
  };

  const activateTrial = async () => {
    setTrialActivating(true);
    try {
      const res = await fetch('/api/author/trial', { method: 'POST' });
      if (res.ok) {
        setTrialActivated(true);
        setTrialEligible(false);
      }
    } catch { /* ignore */ }
    setTrialActivating(false);
  };

  useEffect(() => {
    if (status === 'unauthenticated') router.replace('/login');
  }, [status, router]);

  const handleFile = (f: File) => {
    const ext = f.name.split('.').pop()?.toLowerCase();
    if (!['pdf', 'txt', 'epub'].includes(ext || '')) {
      setError('Only PDF, TXT, and EPUB files are supported.');
      return;
    }
    setFile(f);
    if (!title) setTitle(f.name.replace(/\.[^/.]+$/, '').replace(/[_-]/g, ' '));
    setError('');
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]);
  };

  const handleSubmit = async () => {
    if (!file) { setError('Please select a file.'); return; }
    if (!title.trim()) { setError('Please enter a title.'); return; }
    if (!copyright) { setError('Please confirm you have the right to upload this book.'); return; }

    setError('');
    setStep('uploading');
    setProgress('Getting upload URL...');

    try {
      // Get presigned URL
      const presRes = await fetch('/api/upload/presigned', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileName: file.name, contentType: file.type || 'application/octet-stream', isPublic: false }),
      });
      if (!presRes.ok) throw new Error('Failed to get upload URL');
      const { uploadUrl, cloud_storage_path } = await presRes.json();

      // Upload to S3
      setProgress('Uploading file...');
      const headers: Record<string, string> = { 'Content-Type': file.type || 'application/octet-stream' };
      if (uploadUrl.includes('content-disposition')) {
        headers['Content-Disposition'] = 'attachment';
      }
      const upRes = await fetch(uploadUrl, { method: 'PUT', body: file, headers });
      if (!upRes.ok) throw new Error('Upload failed');

      // Process book
      setStep('processing');
      setProgress('Processing book text...');
      const ext = file.name.split('.').pop()?.toLowerCase() || 'txt';
      const procRes = await fetch('/api/books/process', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: file.name,
          fileType: ext,
          cloud_storage_path,
          isPublic: false,
          title: title.trim(),
          author: authorName.trim() || 'Unknown',
          genre: genre.trim() || undefined,
          description: description.trim() || undefined,
        }),
      });
      if (!procRes.ok) {
        const err = await procRes.json().catch(() => ({}));
        throw new Error(err.error || 'Processing failed');
      }

      // Update book metadata if genre/description provided
      const procData = await procRes.json();
      const bookId = procData.book?.id;
      if (bookId && (genre.trim() || description.trim())) {
        await fetch(`/api/author/books/${bookId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: title.trim(),
            author: authorName.trim() || 'Unknown',
            genre: genre.trim() || undefined,
            description: description.trim() || undefined,
          }),
        });
      }

      setStep('done');
      // Check if eligible for free trial
      checkTrialEligibility();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Something went wrong');
      setStep('error');
    }
  };

  if (status === 'loading') {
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
        <main className="max-w-2xl mx-auto px-4 py-10">
          <h1 className="text-3xl font-bold text-white font-formal mb-2">Upload a Book</h1>
          <p className="text-platinum-500 font-formal mb-8">Add a new book to your author catalog</p>

          {step === 'done' ? (
            <div className="space-y-6">
              <div className="bg-[#111111] border border-emerald-500/30 rounded-2xl p-10 text-center">
                <CheckCircle className="w-12 h-12 text-emerald-400 mx-auto mb-4" />
                <h2 className="text-xl font-semibold text-white font-formal mb-2">Book Uploaded Successfully!</h2>
                <p className="text-platinum-400 font-formal mb-6">Your book has been processed and added to your library.</p>
                <div className="flex justify-center gap-3">
                  <button onClick={() => { setStep('form'); setFile(null); setTitle(''); setAuthorName(''); setGenre(''); setDescription(''); setCopyright(false); setTrialEligible(false); setTrialActivated(false); }} className="px-5 py-2.5 border border-white/20 text-white rounded-lg text-sm font-formal font-medium hover:bg-white/5 transition-all">
                    Upload Another
                  </button>
                  <button onClick={() => router.push('/author/books')} className="px-5 py-2.5 bg-gradient-to-r from-gold-500 to-gold-600 text-black rounded-lg text-sm font-formal font-semibold hover:from-gold-400 hover:to-gold-500 transition-all">
                    View Library
                  </button>
                </div>
              </div>

              {/* First-Month-Free Trial Offer */}
              {trialEligible && !trialActivated && (
                <div className="bg-gradient-to-br from-[#D4AF37]/15 to-[#D4AF37]/5 border border-[#D4AF37]/30 rounded-2xl p-8 text-center relative overflow-hidden">
                  <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-[#D4AF37] to-[#E8CC5A]" />
                  <Gift className="w-10 h-10 text-[#D4AF37] mx-auto mb-3" />
                  <h3 className="text-lg font-bold text-white font-formal mb-2">🎉 You Unlocked Your Free Month!</h3>
                  <p className="text-platinum-400 font-formal text-sm mb-5 max-w-md mx-auto">
                    As a thank-you for uploading your first book, enjoy <span className="text-[#D4AF37] font-semibold">30 days of Storyteller</span> — completely free. Create videos from your chapters, track analytics, and experience the full platform.
                  </p>
                  <button
                    onClick={activateTrial}
                    disabled={trialActivating}
                    className="inline-flex items-center gap-2 px-8 py-3 bg-gradient-to-r from-[#D4AF37] to-[#E8CC5A] text-black rounded-xl font-formal font-bold hover:from-[#E8CC5A] hover:to-[#F0D96A] transition-all disabled:opacity-50"
                  >
                    <Sparkles className="w-5 h-5" />
                    {trialActivating ? 'Activating...' : 'Activate Free Month'}
                  </button>
                  <p className="text-[10px] text-platinum-600 mt-3">No credit card required. Automatically reverts to free plan after 30 days.</p>
                </div>
              )}

              {trialActivated && (
                <div className="bg-gradient-to-br from-emerald-500/15 to-emerald-500/5 border border-emerald-500/30 rounded-2xl p-8 text-center">
                  <Sparkles className="w-10 h-10 text-emerald-400 mx-auto mb-3" />
                  <h3 className="text-lg font-bold text-white font-formal mb-2">You&apos;re on Storyteller! 🚀</h3>
                  <p className="text-platinum-400 font-formal text-sm mb-4">
                    Your free 30-day Storyteller trial is now active. Create stunning videos from your book chapters, share them with readers, and grow your audience.
                  </p>
                  <button onClick={() => router.push('/dashboard')} className="px-6 py-2.5 bg-emerald-500 text-white rounded-lg text-sm font-formal font-semibold hover:bg-emerald-600 transition-all">
                    Go to Dashboard →
                  </button>
                </div>
              )}
            </div>
          ) : step === 'uploading' || step === 'processing' ? (
            <div className="bg-[#111111] border border-white/10 rounded-2xl p-10 text-center">
              <Loader2 className="w-10 h-10 text-gold-400 mx-auto mb-4 animate-spin" />
              <h2 className="text-lg font-semibold text-white font-formal mb-2">
                {step === 'uploading' ? 'Uploading...' : 'Processing...'}
              </h2>
              <p className="text-platinum-400 font-formal text-sm">{progress}</p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* File Drop Zone */}
              <div
                onDragOver={e => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
                onClick={() => fileRef.current?.click()}
                className={`border-2 border-dashed rounded-2xl p-10 text-center cursor-pointer transition-all ${
                  dragOver ? 'border-gold-400 bg-gold-500/5' : file ? 'border-emerald-500/30 bg-emerald-500/5' : 'border-white/10 hover:border-gold-500/30 bg-[#111111]'
                }`}
              >
                <input ref={fileRef} type="file" accept=".pdf,.txt,.epub" onChange={e => e.target.files?.[0] && handleFile(e.target.files[0])} className="hidden" />
                {file ? (
                  <div>
                    <FileText className="w-10 h-10 text-emerald-400 mx-auto mb-3" />
                    <p className="text-white font-formal font-medium">{file.name}</p>
                    <p className="text-xs text-platinum-500 font-formal mt-1">{(file.size / 1024 / 1024).toFixed(2)} MB · Click to change</p>
                  </div>
                ) : (
                  <div>
                    <Upload className="w-10 h-10 text-platinum-500 mx-auto mb-3" />
                    <p className="text-white font-formal font-medium">Drop your book file here</p>
                    <p className="text-xs text-platinum-500 font-formal mt-1">PDF, TXT, or EPUB · Max 100MB</p>
                  </div>
                )}
              </div>

              {/* Book Details Form */}
              <div className="bg-[#111111] border border-white/10 rounded-2xl p-6 space-y-4">
                <div>
                  <label className="text-xs text-platinum-400 font-formal mb-1 block">Book Title *</label>
                  <input value={title} onChange={e => setTitle(e.target.value)} placeholder="Enter book title" className="w-full px-3 py-2.5 bg-[#0a0a0a] border border-white/10 rounded-lg text-white text-sm font-formal placeholder:text-platinum-600 focus:outline-none focus:border-gold-500/50" />
                </div>
                <div>
                  <label className="text-xs text-platinum-400 font-formal mb-1 block">Author Name</label>
                  <input value={authorName} onChange={e => setAuthorName(e.target.value)} placeholder="Your pen name or real name" className="w-full px-3 py-2.5 bg-[#0a0a0a] border border-white/10 rounded-lg text-white text-sm font-formal placeholder:text-platinum-600 focus:outline-none focus:border-gold-500/50" />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs text-platinum-400 font-formal mb-1 block">Genre</label>
                    <input value={genre} onChange={e => setGenre(e.target.value)} placeholder="e.g. Fantasy, Sci-Fi..." className="w-full px-3 py-2.5 bg-[#0a0a0a] border border-white/10 rounded-lg text-white text-sm font-formal placeholder:text-platinum-600 focus:outline-none focus:border-gold-500/50" />
                  </div>
                  <div className="sm:col-span-1">
                    <label className="text-xs text-platinum-400 font-formal mb-1 block">File Format</label>
                    <div className="px-3 py-2.5 bg-[#0a0a0a] border border-white/10 rounded-lg text-platinum-500 text-sm font-formal">
                      {file ? file.name.split('.').pop()?.toUpperCase() : 'Select a file first'}
                    </div>
                  </div>
                </div>
                <div>
                  <label className="text-xs text-platinum-400 font-formal mb-1 block">Description</label>
                  <textarea value={description} onChange={e => setDescription(e.target.value)} rows={3} placeholder="A brief synopsis or description of the book..." className="w-full px-3 py-2.5 bg-[#0a0a0a] border border-white/10 rounded-lg text-white text-sm font-formal placeholder:text-platinum-600 focus:outline-none focus:border-gold-500/50 resize-none" />
                </div>
              </div>

              {/* Copyright Checkbox */}
              <label className="flex items-start gap-3 cursor-pointer">
                <input type="checkbox" checked={copyright} onChange={e => setCopyright(e.target.checked)} className="mt-1 w-4 h-4 rounded border-white/20 bg-[#0a0a0a] accent-gold-500" />
                <span className="text-xs text-platinum-400 font-formal">I confirm that I hold the copyright or necessary permissions to upload and distribute this book on Semona&apos;s Dreams.</span>
              </label>

              {error && (
                <div className="flex items-center gap-2 text-red-400 text-sm font-formal">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0" /> {error}
                </div>
              )}

              <button
                onClick={handleSubmit}
                disabled={!file || !title.trim() || !copyright}
                className="w-full py-3 bg-gradient-to-r from-gold-500 to-gold-600 text-black rounded-xl text-sm font-formal font-semibold hover:from-gold-400 hover:to-gold-500 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <BookOpen className="w-4 h-4 inline mr-2" />
                Upload &amp; Process Book
              </button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
