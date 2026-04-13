"use client";
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useCallback } from 'react';
import { Header } from '../components/header';
import { BookOpen, Upload, Trash2, Loader2, FileText, ChevronRight, AlertTriangle, CheckSquare, Film, Play, Library, Search, BookMarked, Users, Calendar, Tag, Star } from 'lucide-react';
import { motion } from 'framer-motion';
import { CloudBackground } from '../components/cloud-background';
import { HummingbirdBackground } from '../components/hummingbird-bg';

interface BookItem {
  id: string;
  title: string;
  author: string;
  fileName: string;
  fileType: string;
  totalChapters: number;
  createdAt: string;
  masterVideoUrl?: string | null;
  masterThumbnailUrl?: string | null;
  userId?: string;
  isPublic?: boolean;
  description?: string | null;
  genre?: string | null;
  coverImageUrl?: string | null;
  adaptationScore?: number | null;
  _count?: { characters: number; projects: number };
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
  const [searchQuery, setSearchQuery] = useState('');

  const currentUserId = (session?.user as { id?: string })?.id;

  const filtered = books.filter((b) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      b.title?.toLowerCase().includes(q) ||
      b.author?.toLowerCase().includes(q)
    );
  });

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
    const files = e?.target?.files;
    if (!files || files.length === 0) return;
    if (!copyrightAccepted) { setError('Please confirm copyright compliance before uploading.'); return; }

    const imageExts = ['jpg', 'jpeg', 'png', 'webp'];
    const allExts = [...Array.from(files)].map(f => f.name?.split?.('.')?.pop?.()?.toLowerCase?.() ?? '');
    const allImages = allExts.every(ext => imageExts.includes(ext));
    const allDocs = allExts.every(ext => ['pdf', 'txt', 'epub'].includes(ext));

    // Validate: either all images (multi OK) or a single document
    if (!allImages && !allDocs) {
      if (allExts.some(ext => !['pdf', 'txt', 'epub', ...imageExts].includes(ext))) {
        setError('Supported formats: PDF, TXT, EPUB, JPG, PNG, WEBP');
      } else {
        setError('Please upload either images OR a document — not both.');
      }
      return;
    }
    if (allDocs && files.length > 1) { setError('Please upload one document file at a time.'); return; }

    setError('');
    setUploading(true);

    try {
      // Upload all files to S3
      const uploaded: { fileName: string; fileType: string; cloud_storage_path: string }[] = [];
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const ext = file.name?.split?.('.')?.pop?.()?.toLowerCase?.() ?? '';
        setUploadProgress(allImages ? `Uploading image ${i + 1} of ${files.length}...` : 'Uploading file...');

        const presignRes = await fetch('/api/upload/presigned', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ fileName: file.name, contentType: file.type || 'application/octet-stream', isPublic: false }),
        });
        if (!presignRes.ok) throw new Error('Failed to get upload URL');
        const { uploadUrl, cloud_storage_path } = await presignRes.json();

        const hdrs: Record<string, string> = { 'Content-Type': file.type || 'application/octet-stream' };
        if (uploadUrl?.includes?.('content-disposition')) hdrs['Content-Disposition'] = 'attachment';
        const uploadRes = await fetch(uploadUrl, { method: 'PUT', headers: hdrs, body: file });
        if (!uploadRes.ok) throw new Error(`Failed to upload ${file.name}`);

        uploaded.push({ fileName: file.name, fileType: ext, cloud_storage_path });
      }

      // Process
      if (allImages) {
        setUploadProgress(`Reading text from ${uploaded.length} image${uploaded.length > 1 ? 's' : ''}...`);
        const processRes = await fetch('/api/books/process', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ images: uploaded, isPublic: false }),
        });
        if (!processRes.ok) {
          const errData = await processRes.json().catch(() => ({}));
          throw new Error(errData?.error ?? 'Failed to process images');
        }
      } else {
        setUploadProgress('Processing book text...');
        const { fileName, fileType, cloud_storage_path } = uploaded[0];
        const processRes = await fetch('/api/books/process', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ fileName, fileType, cloud_storage_path, isPublic: false }),
        });
        if (!processRes.ok) {
          const errData = await processRes.json().catch(() => ({}));
          throw new Error(errData?.error ?? 'Failed to process book');
        }
      }
      setUploadProgress('Done!');
      fetchBooks();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Upload failed';
      setError(msg);
    } finally {
      setUploading(false);
      setUploadProgress('');
      // Reset input so same files can be re-selected
      if (e?.target) e.target.value = '';
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this book and all its projects?')) return;
    await fetch(`/api/books/${id}`, { method: 'DELETE' });
    fetchBooks();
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
      <main className="max-w-6xl mx-auto px-4 py-8">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-bold text-white">My Books</h1>
            <p className="text-platinum-500 mt-1">Upload and manage your book collection</p>
          </div>
        </div>

        {/* Upload Area */}
        <div className="bg-[#111111] border border-white/5 rounded-2xl p-8 mb-8">
          <div className="flex items-start gap-3 mb-4 p-3 rounded-lg bg-gold-400/5 border border-gold-400/10">
            <AlertTriangle className="w-5 h-5 text-gold-400 flex-shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-medium text-gold-400 mb-1">Copyright Compliance</p>
              <p className="text-platinum-500">Only upload books you own the rights to, or that are in the public domain.</p>
            </div>
          </div>
          <label className="flex items-center gap-2 mb-4 cursor-pointer">
            <div className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-all ${
              copyrightAccepted ? 'bg-gold-500 border-gold-500' : 'border-platinum-600 hover:border-platinum-400'
            }`} onClick={() => setCopyrightAccepted(!copyrightAccepted)}>
              {copyrightAccepted && <CheckSquare className="w-4 h-4 text-black" />}
            </div>
            <span className="text-sm text-platinum-400" onClick={() => setCopyrightAccepted(!copyrightAccepted)}>
              I confirm that I own the rights to this book or it is in the public domain
            </span>
          </label>
          {error && <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm rounded-lg p-3 mb-4">{error}</div>}
          <label className={`flex flex-col items-center justify-center border-2 border-dashed rounded-xl p-10 transition-all cursor-pointer ${
            uploading || !copyrightAccepted ? 'border-platinum-800 opacity-50 cursor-not-allowed' : 'border-platinum-700 hover:border-gold-400/40 hover:bg-gold-400/5'
          }`}>
            <input type="file" accept=".pdf,.txt,.epub,.jpg,.jpeg,.png,.webp" multiple onChange={handleUpload} disabled={uploading || !copyrightAccepted} className="hidden" />
            {uploading ? (
              <><Loader2 className="w-10 h-10 text-gold-400 animate-spin mb-3" /><p className="text-sm text-platinum-400">{uploadProgress}</p></>
            ) : (
              <><Upload className="w-10 h-10 text-platinum-600 mb-3" /><p className="text-platinum-400">Drop your book or click to browse</p><p className="text-sm text-platinum-600 mt-1">PDF, TXT, EPUB — or select multiple photos of book pages (JPG, PNG)</p></>
            )}
          </label>
        </div>

        {/* Site Library CTA */}
        <div className="flex items-center gap-3 p-4 mb-8 rounded-xl bg-purple-500/5 border border-purple-500/10">
          <Library className="w-5 h-5 text-purple-400 flex-shrink-0" />
          <p className="text-sm text-platinum-400 flex-1">
            Looking for free classics? Browse the <strong className="text-purple-300">Site Library</strong> and add public domain books to your collection.
          </p>
          <button onClick={() => router.push('/site-library')} className="flex-shrink-0 px-4 py-2 rounded-lg bg-purple-500/10 text-purple-300 hover:bg-purple-500/20 text-sm font-medium transition-all">
            Browse
          </button>
        </div>

        {/* Search */}
        {(books?.length ?? 0) > 0 && (
          <div className="relative mb-8">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-platinum-600" />
            <input
              type="text"
              placeholder="Search your books by title or author..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-[#111111] border border-white/5 rounded-xl text-white placeholder:text-platinum-600 focus:outline-none focus:border-gold-400/30 transition-colors"
            />
          </div>
        )}

        {/* Book List */}
        {loading ? (
          <div className="flex items-center justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-gold-400" /></div>
        ) : (books?.length ?? 0) === 0 ? (
          <div className="bg-[#111111] border border-white/5 rounded-2xl p-12 text-center">
            <BookOpen className="w-12 h-12 text-platinum-700 mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2 text-white">No books yet</h3>
            <p className="text-platinum-500">Upload a book above or add one from the Site Library.</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-[#111111] border border-white/5 rounded-2xl p-12 text-center">
            <Search className="w-12 h-12 text-platinum-700 mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2 text-white">No books match &ldquo;{searchQuery}&rdquo;</h3>
            <p className="text-platinum-500">Try a different search term.</p>
          </div>
        ) : (
          <div className="grid gap-4">
            {filtered.map((b, i) => {
              const isFromLibrary = b?.userId !== currentUserId;
              const charCount = b?._count?.characters ?? 0;
              const projectCount = b?._count?.projects ?? 0;
              const addedDate = b?.createdAt ? new Date(b.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '';
              return (
              <motion.div key={b?.id ?? i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
                className="bg-[#111111] border border-white/5 rounded-xl overflow-hidden hover:border-gold-400/20 transition-all group">
                <div className="flex">
                  {/* Cover Image / Icon */}
                  {b?.coverImageUrl ? (
                    <div className="w-24 sm:w-32 flex-shrink-0 bg-[#0a0a0a] relative">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={b.coverImageUrl} alt={b?.title ?? 'Book cover'} className="w-full h-full object-cover min-h-[120px]" />
                    </div>
                  ) : (
                    <div className={`w-24 sm:w-32 flex-shrink-0 flex items-center justify-center min-h-[120px] ${isFromLibrary ? 'bg-purple-500/5' : 'bg-gold-400/5'}`}>
                      {isFromLibrary ? <BookMarked className="w-10 h-10 text-purple-400/40" /> : <FileText className="w-10 h-10 text-gold-400/40" />}
                    </div>
                  )}

                  {/* Content */}
                  <div className="flex-1 min-w-0 p-4 sm:p-5 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <h3 className="font-semibold text-white text-base sm:text-lg leading-tight">{b?.title ?? 'Untitled'}</h3>
                        {isFromLibrary && (
                          <span className="flex-shrink-0 text-[10px] px-1.5 py-0.5 rounded bg-purple-500/10 text-purple-300 border border-purple-500/20 font-medium">Library</span>
                        )}
                        {b?.masterVideoUrl && (
                          <span className="flex-shrink-0 inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded bg-gold-400/10 text-gold-400 border border-gold-400/20 font-medium">
                            <Film className="w-3 h-3" /> Video Ready
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-platinum-400 mb-2">{b?.author ?? 'Unknown'}</p>

                      {/* Description preview */}
                      {b?.description && (
                        <p className="text-xs text-platinum-600 leading-relaxed mb-3 line-clamp-2 hidden sm:block">{b.description}</p>
                      )}

                      {/* Metadata chips */}
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-platinum-500">
                        <span className="inline-flex items-center gap-1">
                          <BookOpen className="w-3 h-3 text-platinum-600" />
                          {b?.totalChapters ?? 1} ch.
                        </span>
                        {b?.genre && (
                          <span className="inline-flex items-center gap-1">
                            <Tag className="w-3 h-3 text-platinum-600" />
                            {b.genre}
                          </span>
                        )}
                        {charCount > 0 && (
                          <span className="inline-flex items-center gap-1">
                            <Users className="w-3 h-3 text-platinum-600" />
                            {charCount} character{charCount !== 1 ? 's' : ''}
                          </span>
                        )}
                        {projectCount > 0 && (
                          <span className="inline-flex items-center gap-1">
                            <Film className="w-3 h-3 text-platinum-600" />
                            {projectCount} video{projectCount !== 1 ? 's' : ''}
                          </span>
                        )}
                        {b?.adaptationScore != null && b.adaptationScore > 0 && (
                          <span className="inline-flex items-center gap-1">
                            <Star className="w-3 h-3 text-gold-400" />
                            {b.adaptationScore}% cinematic
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1 text-platinum-600">
                          <Calendar className="w-3 h-3" />
                          {addedDate}
                        </span>
                        <span className="text-platinum-700">
                          {b?.fileType === 'image' ? '📷 Photo' : (b?.fileType?.toUpperCase?.() ?? '')}
                        </span>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 mt-3">
                      <button onClick={() => router.push(`/books/${b?.id}`)} className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-gold-400/10 text-gold-400 hover:bg-gold-400/20 text-sm font-medium transition-all">
                        {b?.masterVideoUrl ? <><Play className="w-4 h-4" /> Watch</> : <>Create Video <ChevronRight className="w-4 h-4" /></>}
                      </button>
                      {!isFromLibrary && (
                        <button onClick={() => handleDelete(b?.id ?? '')} className="p-2 rounded-lg hover:bg-red-500/10 text-platinum-600 hover:text-red-400 transition-all">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
              );
            })}
          </div>
        )}
      </main>
      </div>
    </div>
  );
}
