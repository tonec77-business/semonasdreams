"use client";
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useCallback } from 'react';
import { Header } from '../components/header';
import { BookOpen, Upload, Trash2, Loader2, FileText, ChevronRight, AlertTriangle, CheckSquare } from 'lucide-react';
import { motion } from 'framer-motion';

interface BookItem {
  id: string;
  title: string;
  author: string;
  fileName: string;
  fileType: string;
  totalChapters: number;
  createdAt: string;
}

export function BooksContent() {
  const { data: session, status } = useSession() || {};
  const router = useRouter();
  const [books, setBooks] = useState<BookItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState('');
  const [error, setError] = useState('');
  const [copyrightAccepted, setCopyrightAccepted] = useState(false);

  useEffect(() => {
    if (status === 'unauthenticated') router.replace('/login');
  }, [status, router]);

  const fetchBooks = useCallback(async () => {
    try {
      const res = await fetch('/api/books');
      if (res.ok) {
        const data = await res.json();
        setBooks(data?.books ?? []);
      }
    } catch (err) { console.error(err); }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (status === 'authenticated') fetchBooks();
  }, [status, fetchBooks]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e?.target?.files?.[0];
    if (!file) return;
    if (!copyrightAccepted) { setError('Please confirm copyright compliance before uploading.'); return; }
    const ext = file.name?.split?.('.')?.pop?.()?.toLowerCase?.() ?? '';
    if (!['pdf', 'txt', 'epub'].includes(ext)) { setError('Only PDF, TXT, and EPUB files are supported.'); return; }
    setError('');
    setUploading(true);
    setUploadProgress('Getting upload URL...');
    try {
      // Get presigned URL
      const presignRes = await fetch('/api/upload/presigned', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileName: file.name, contentType: file.type || 'application/octet-stream', isPublic: false }),
      });
      if (!presignRes.ok) throw new Error('Failed to get upload URL');
      const { uploadUrl, cloud_storage_path } = await presignRes.json();

      // Upload to S3
      setUploadProgress('Uploading file...');
      const headers: Record<string, string> = { 'Content-Type': file.type || 'application/octet-stream' };
      // Check if signed headers include content-disposition
      if (uploadUrl?.includes?.('content-disposition')) {
        headers['Content-Disposition'] = 'attachment';
      }
      const uploadRes = await fetch(uploadUrl, { method: 'PUT', headers, body: file });
      if (!uploadRes.ok) throw new Error('Failed to upload file');

      // Process book
      setUploadProgress('Processing book text...');
      const processRes = await fetch('/api/books/process', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileName: file.name, fileType: ext, cloud_storage_path, isPublic: false }),
      });
      if (!processRes.ok) {
        const errData = await processRes.json().catch(() => ({}));
        throw new Error(errData?.error ?? 'Failed to process book');
      }
      setUploadProgress('Done!');
      fetchBooks();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Upload failed';
      setError(msg);
    } finally {
      setUploading(false);
      setUploadProgress('');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this book and all its projects?')) return;
    await fetch(`/api/books/${id}`, { method: 'DELETE' });
    fetchBooks();
  };

  if (status === 'loading' || status === 'unauthenticated') {
    return <div className="flex items-center justify-center min-h-screen"><Loader2 className="w-8 h-8 animate-spin text-purple-400" /></div>;
  }

  return (
    <div className="min-h-screen">
      <Header />
      <main className="max-w-6xl mx-auto px-4 py-8">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-bold">My Books</h1>
            <p className="text-gray-400 mt-1">Upload and manage your book collection</p>
          </div>
        </div>

        {/* Upload Area */}
        <div className="glass-card rounded-2xl p-8 mb-8">
          <div className="flex items-start gap-3 mb-4 p-3 rounded-lg bg-yellow-500/5 border border-yellow-500/10">
            <AlertTriangle className="w-5 h-5 text-yellow-400 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-gray-300">
              <p className="font-medium text-yellow-400 mb-1">Copyright Compliance</p>
              <p className="text-gray-400">Only upload books you own the rights to, or that are in the public domain.</p>
            </div>
          </div>
          <label className="flex items-center gap-2 mb-4 cursor-pointer">
            <div className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-all ${
              copyrightAccepted ? 'bg-purple-600 border-purple-600' : 'border-gray-600 hover:border-gray-500'
            }`} onClick={() => setCopyrightAccepted(!copyrightAccepted)}>
              {copyrightAccepted && <CheckSquare className="w-4 h-4 text-white" />}
            </div>
            <span className="text-sm text-gray-300" onClick={() => setCopyrightAccepted(!copyrightAccepted)}>
              I confirm that I own the rights to this book or it is in the public domain
            </span>
          </label>
          {error && <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm rounded-lg p-3 mb-4">{error}</div>}
          <label className={`flex flex-col items-center justify-center border-2 border-dashed rounded-xl p-10 transition-all cursor-pointer ${
            uploading || !copyrightAccepted ? 'border-gray-700 opacity-50 cursor-not-allowed' : 'border-gray-700 hover:border-purple-500/50 hover:bg-purple-500/5'
          }`}>
            <input type="file" accept=".pdf,.txt,.epub" onChange={handleUpload} disabled={uploading || !copyrightAccepted} className="hidden" />
            {uploading ? (
              <><Loader2 className="w-10 h-10 text-purple-400 animate-spin mb-3" /><p className="text-sm text-gray-400">{uploadProgress}</p></>
            ) : (
              <><Upload className="w-10 h-10 text-gray-500 mb-3" /><p className="text-gray-400">Drop your book or click to browse</p><p className="text-sm text-gray-500 mt-1">PDF, TXT, EPUB • Max 100MB</p></>
            )}
          </label>
        </div>

        {/* Book List */}
        {loading ? (
          <div className="flex items-center justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-purple-400" /></div>
        ) : (books?.length ?? 0) === 0 ? (
          <div className="glass-card rounded-2xl p-12 text-center">
            <BookOpen className="w-12 h-12 text-gray-600 mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">No books uploaded</h3>
            <p className="text-gray-400">Upload your first book to get started.</p>
          </div>
        ) : (
          <div className="grid gap-4">
            {books?.map?.((b, i) => (
              <motion.div key={b?.id ?? i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
                className="glass-card rounded-xl p-5 flex items-center gap-4 hover:shadow-lg hover:shadow-purple-500/5 transition-all group">
                <div className="w-14 h-14 rounded-xl bg-purple-500/10 flex items-center justify-center flex-shrink-0">
                  <FileText className="w-7 h-7 text-purple-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold truncate">{b?.title ?? 'Untitled'}</h3>
                  <p className="text-sm text-gray-400">{b?.author ?? 'Unknown'} • {b?.totalChapters ?? 1} chapter{(b?.totalChapters ?? 1) !== 1 ? 's' : ''} • {b?.fileType?.toUpperCase?.() ?? ''}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => router.push(`/books/${b?.id}`)} className="flex items-center gap-1 px-4 py-2 rounded-lg bg-purple-600/10 text-purple-400 hover:bg-purple-600/20 text-sm font-medium transition-all">
                    Create Video <ChevronRight className="w-4 h-4" />
                  </button>
                  <button onClick={() => handleDelete(b?.id ?? '')} className="p-2 rounded-lg hover:bg-red-500/10 text-gray-500 hover:text-red-400 transition-all">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            )) ?? []}
          </div>
        )}
      </main>
    </div>
  );
}
