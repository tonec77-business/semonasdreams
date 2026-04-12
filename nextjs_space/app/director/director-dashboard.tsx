'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Film,
  Users,
  Mic2,
  Settings,
  Lock,
  Unlock,
  Plus,
  Edit3,
  Trash2,
  ChevronRight,
  Play,
  Globe,
  Crown,
  Sparkles,
  User,
  Palette,
  Volume2,
  Check,
  X,
  Save,
  RefreshCw,
  Bookmark,
  BookmarkCheck,
  Camera,
  Upload,
  ImageIcon,
  Search,
  BookOpen,
} from 'lucide-react';
import { Header } from '../components/header';
import { CloudBackground } from '../components/cloud-background';

interface Character {
  id: string;
  name: string;
  faceDescription?: string;
  hairDescription?: string;
  bodyType?: string;
  height?: string;
  age?: string;
  skinTone?: string;
  defaultOutfit?: string;
  styleNotes?: string;
  referenceImageUrl?: string;
  referenceImagePath?: string;
  baseImageUrl?: string;
  visualPrompt?: string;
  isLocked: boolean;
  isUserFaceCast?: boolean;
  faceCastDescription?: string;
}

interface Voice {
  name: string;
  voiceId: string;
  language: string;
  languageName: string;
  gender: 'male' | 'female';
  style?: string;
}

interface Book {
  id: string;
  title: string;
  author: string;
  _count?: { characters: number };
}

interface Project {
  id: string;
  title: string;
  status: string;
  videoQuality: string;
  videoUrl?: string;
  book: { title: string };
}

export default function DirectorDashboard() {
  const { data: session, status } = useSession() || {};
  const router = useRouter();
  
  const [activeTab, setActiveTab] = useState<'characters' | 'voices' | 'projects'>('characters');
  const [books, setBooks] = useState<Book[]>([]);
  const [selectedBookId, setSelectedBookId] = useState<string>('');
  const [characters, setCharacters] = useState<Character[]>([]);
  const [voices, setVoices] = useState<Voice[]>([]);
  const [languages, setLanguages] = useState<{ code: string; name: string }[]>([]);
  const [selectedLanguage, setSelectedLanguage] = useState<string>('en-US');
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCharacterForm, setShowCharacterForm] = useState(false);
  const [editingCharacter, setEditingCharacter] = useState<Character | null>(null);
  const [lockingId, setLockingId] = useState<string | null>(null);
  const [extractingCharacters, setExtractingCharacters] = useState(false);
  const [bookSearchQuery, setBookSearchQuery] = useState('');
  const [showBooksWithCharacters, setShowBooksWithCharacters] = useState(false);
  
  // Character form state
  const [charForm, setCharForm] = useState({
    name: '',
    faceDescription: '',
    hairDescription: '',
    bodyType: '',
    height: '',
    age: '',
    skinTone: '',
    defaultOutfit: '',
    styleNotes: '',
  });

  // Saved avatars
  interface SavedAvatarItem {
    id: string;
    name: string;
    imageUrl: string;
    faceDescription?: string;
    hairDescription?: string;
    bodyType?: string;
    age?: string;
    skinTone?: string;
    usageCount: number;
  }
  const [savedAvatars, setSavedAvatars] = useState<SavedAvatarItem[]>([]);
  const [showSavedAvatars, setShowSavedAvatars] = useState(false);

  // Fetch saved avatars
  useEffect(() => {
    if (status === 'authenticated') {
      fetch('/api/saved-avatars')
        .then(res => res.json())
        .then(data => setSavedAvatars(data.avatars || []))
        .catch(console.error);
    }
  }, [status]);

  const handleSaveAsAvatar = async (character: Character) => {
    const imgUrl = character.baseImageUrl || character.referenceImageUrl;
    if (!imgUrl) return;
    try {
      const res = await fetch('/api/saved-avatars', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: character.name,
          imageUrl: imgUrl,
          faceDescription: character.faceDescription,
          hairDescription: character.hairDescription,
          bodyType: character.bodyType,
          age: character.age,
          skinTone: character.skinTone,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setSavedAvatars(prev => [data.avatar, ...prev]);
        alert(`"${character.name}" saved to your avatar library!`);
      }
    } catch (error) {
      console.error('Failed to save avatar:', error);
    }
  };

  const handleApplySavedAvatar = (avatar: SavedAvatarItem) => {
    setCharForm(prev => ({
      ...prev,
      faceDescription: avatar.faceDescription || prev.faceDescription,
      hairDescription: avatar.hairDescription || prev.hairDescription,
      bodyType: avatar.bodyType || prev.bodyType,
      age: avatar.age || prev.age,
      skinTone: avatar.skinTone || prev.skinTone,
    }));
    setShowSavedAvatars(false);
    // Increment usage count
    fetch(`/api/saved-avatars/${avatar.id}`, { method: 'PATCH' }).catch(console.error);
  };

  const handleDeleteSavedAvatar = async (id: string) => {
    if (!confirm('Remove this saved avatar?')) return;
    await fetch(`/api/saved-avatars/${id}`, { method: 'DELETE' });
    setSavedAvatars(prev => prev.filter(a => a.id !== id));
  };

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login');
    }
  }, [status, router]);

  // Fetch books
  useEffect(() => {
    if (status === 'authenticated') {
      fetch('/api/books')
        .then(res => res.json())
        .then(data => {
          setBooks(data.books || []);
          if (data.books?.length > 0 && !selectedBookId) {
            setSelectedBookId(data.books[0].id);
          }
        })
        .catch(console.error)
        .finally(() => setLoading(false));
    }
  }, [status, selectedBookId]);

  // Fetch characters when book changes
  useEffect(() => {
    if (selectedBookId) {
      fetch(`/api/characters?bookId=${selectedBookId}`)
        .then(res => res.json())
        .then(data => setCharacters(data.characters || []))
        .catch(console.error);
    }
  }, [selectedBookId]);

  // Fetch voices
  useEffect(() => {
    fetch('/api/voices')
      .then(res => res.json())
      .then(data => {
        setLanguages(data.languages || []);
        setVoices(data.voices || []);
      })
      .catch(console.error);
  }, []);

  // Fetch projects
  useEffect(() => {
    if (status === 'authenticated') {
      fetch('/api/projects')
        .then(res => res.json())
        .then(data => setProjects(data.projects || []))
        .catch(console.error);
    }
  }, [status]);

  const filteredVoices = voices.filter(v => v.language === selectedLanguage);

  const handleCreateCharacter = async () => {
    if (!charForm.name || !selectedBookId) return;
    
    try {
      const res = await fetch('/api/characters', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...charForm, bookId: selectedBookId }),
      });
      
      if (res.ok) {
        const data = await res.json();
        setCharacters(prev => [...prev, data.character]);
        setShowCharacterForm(false);
        setCharForm({
          name: '', faceDescription: '', hairDescription: '', bodyType: '',
          height: '', age: '', skinTone: '', defaultOutfit: '', styleNotes: '',
        });
      }
    } catch (error) {
      console.error('Failed to create character:', error);
    }
  };

  const handleUpdateCharacter = async () => {
    if (!editingCharacter) return;
    
    try {
      const res = await fetch(`/api/characters/${editingCharacter.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(charForm),
      });
      
      if (res.ok) {
        const data = await res.json();
        setCharacters(prev => prev.map(c => c.id === editingCharacter.id ? data.character : c));
        setEditingCharacter(null);
        setShowCharacterForm(false);
      }
    } catch (error) {
      console.error('Failed to update character:', error);
    }
  };

  const handleLockCharacter = async (characterId: string) => {
    setLockingId(characterId);
    try {
      const res = await fetch(`/api/characters/${characterId}/lock`, { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        setCharacters(prev => prev.map(c => c.id === characterId ? data.character : c));
      }
    } catch (error) {
      console.error('Failed to lock character:', error);
    } finally {
      setLockingId(null);
    }
  };

  const handleDeleteCharacter = async (characterId: string) => {
    if (!confirm('Are you sure you want to delete this character?')) return;
    
    try {
      const res = await fetch(`/api/characters/${characterId}`, { method: 'DELETE' });
      if (res.ok) {
        setCharacters(prev => prev.filter(c => c.id !== characterId));
      }
    } catch (error) {
      console.error('Failed to delete character:', error);
    }
  };

  const startEditCharacter = (character: Character) => {
    setEditingCharacter(character);
    setCharForm({
      name: character.name || '',
      faceDescription: character.faceDescription || '',
      hairDescription: character.hairDescription || '',
      bodyType: character.bodyType || '',
      height: character.height || '',
      age: character.age || '',
      skinTone: character.skinTone || '',
      defaultOutfit: character.defaultOutfit || '',
      styleNotes: character.styleNotes || '',
    });
    setShowCharacterForm(true);
  };

  // Face Cast Photo Upload
  const [uploadingFaceCast, setUploadingFaceCast] = useState<string | null>(null);
  const [faceCastPreview, setFaceCastPreview] = useState<string | null>(null);

  const handleFaceCastUpload = async (characterId: string, file: File) => {
    const isImage = file.type.startsWith('image/') || /\.(heic|heif)$/i.test(file.name);
    if (!isImage) {
      alert('Please upload an image file (JPG, PNG, WebP, HEIC).');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      alert('Image must be under 10 MB.');
      return;
    }

    setUploadingFaceCast(characterId);
    try {
      // Determine content type — browsers often return empty string for HEIC/HEIF
      let resolvedContentType = file.type;
      if (!resolvedContentType) {
        const ext = file.name.split('.').pop()?.toLowerCase();
        const mimeMap: Record<string, string> = {
          heic: 'image/heic', heif: 'image/heif',
          jpg: 'image/jpeg', jpeg: 'image/jpeg',
          png: 'image/png', webp: 'image/webp',
          gif: 'image/gif', bmp: 'image/bmp', tiff: 'image/tiff',
        };
        resolvedContentType = mimeMap[ext || ''] || 'application/octet-stream';
      }

      // Step 1: Get presigned upload URL
      const presignRes = await fetch(`/api/characters/${characterId}/face-cast`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileName: file.name, contentType: resolvedContentType }),
      });
      if (!presignRes.ok) throw new Error('Failed to get upload URL');
      const { uploadUrl, cloud_storage_path } = await presignRes.json();

      // Step 2: Upload directly to S3
      const headers: Record<string, string> = { 'Content-Type': resolvedContentType };
      // Check if presigned URL has content-disposition in signed headers
      try {
        const urlObj = new URL(uploadUrl);
        const signedHeaders = urlObj.searchParams.get('X-Amz-SignedHeaders') || '';
        if (signedHeaders.includes('content-disposition')) {
          headers['Content-Disposition'] = 'attachment';
        }
      } catch { /* ignore URL parse errors */ }

      const uploadRes = await fetch(uploadUrl, {
        method: 'PUT',
        headers,
        body: file,
      });
      if (!uploadRes.ok) throw new Error('Failed to upload image to storage');

      // Step 3: Confirm upload & trigger AI analysis
      const confirmRes = await fetch(`/api/characters/${characterId}/face-cast`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cloud_storage_path }),
      });
      if (!confirmRes.ok) throw new Error('Failed to confirm upload');
      const { character: updatedChar } = await confirmRes.json();

      // Update local state
      setCharacters(prev => prev.map(c => c.id === characterId ? { ...c, ...updatedChar } : c));
      setFaceCastPreview(null);
    } catch (error) {
      console.error('Face cast upload failed:', error);
      alert('Photo upload failed. Please try again.');
    } finally {
      setUploadingFaceCast(null);
    }
  };

  const handleRemoveFaceCast = async (characterId: string) => {
    if (!confirm('Remove this reference photo?')) return;
    try {
      const res = await fetch(`/api/characters/${characterId}/face-cast`, { method: 'DELETE' });
      if (res.ok) {
        const { character: updatedChar } = await res.json();
        setCharacters(prev => prev.map(c => c.id === characterId ? { ...c, ...updatedChar } : c));
      }
    } catch (error) {
      console.error('Failed to remove face cast:', error);
    }
  };

  if (status === 'loading' || loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <RefreshCw className="w-8 h-8 text-gold-400 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white">
      <CloudBackground />
      <Header />
      
      <main className="relative z-10 max-w-7xl mx-auto px-4 py-8 pt-24">
        {/* Hero Section */}
        <div className="text-center mb-12">
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-3 mb-4"
          >
            <Film className="w-10 h-10 text-gold-400" />
            <h1 className="text-4xl md:text-5xl font-serif text-gold-400">
              Director&apos;s Dashboard
            </h1>
          </motion.div>
          <p className="text-platinum-400 max-w-2xl mx-auto">
            Take full creative control. Manage characters for visual consistency,
            select voices from 40+ languages, and oversee your video productions.
          </p>
        </div>

        {/* Tab Navigation */}
        <div className="flex justify-center gap-4 mb-8">
          {[
            { id: 'characters', label: 'Characters', icon: Users },
            { id: 'voices', label: 'Voices', icon: Mic2 },
            { id: 'projects', label: 'Projects', icon: Film },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`flex items-center gap-2 px-6 py-3 rounded-lg transition-all duration-300 ${
                activeTab === tab.id
                  ? 'bg-gold-400/20 text-gold-400 border border-gold-400/50'
                  : 'bg-white/5 text-platinum-400 border border-white/10 hover:bg-white/10'
              }`}
            >
              <tab.icon className="w-5 h-5" />
              <span className="font-medium">{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Characters Tab */}
        <AnimatePresence mode="wait">
          {activeTab === 'characters' && (
            <motion.div
              key="characters"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="space-y-6"
            >
              {/* Book Selector with Search */}
              <div className="bg-white/5 border border-white/10 rounded-xl p-6">
                <div className="flex flex-col md:flex-row md:items-center gap-4 mb-4">
                  <div className="flex-1">
                    <label className="block text-sm text-platinum-400 mb-2">Select Book</label>
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-platinum-600" />
                      <input
                        type="text"
                        placeholder="Search books by title or author..."
                        value={bookSearchQuery}
                        onChange={(e) => setBookSearchQuery(e.target.value)}
                        className="w-full pl-10 pr-4 py-3 bg-black/50 border border-white/20 rounded-lg text-white placeholder:text-platinum-600 focus:border-gold-400 focus:outline-none transition-colors"
                      />
                    </div>
                  </div>
                  <div className="flex items-end">
                    <button
                      onClick={() => setShowBooksWithCharacters(!showBooksWithCharacters)}
                      className={`flex items-center gap-2 px-4 py-3 rounded-lg text-sm font-medium transition-all ${
                        showBooksWithCharacters
                          ? 'bg-gold-400/20 text-gold-400 border border-gold-400/30'
                          : 'bg-white/5 text-platinum-400 border border-white/10 hover:bg-white/10'
                      }`}
                    >
                      <Users className="w-4 h-4" />
                      Has Characters
                    </button>
                  </div>
                </div>

                {/* Book List */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 max-h-64 overflow-y-auto pr-1">
                  {books
                    .filter((b) => {
                      const q = bookSearchQuery.toLowerCase().trim();
                      const matchesSearch = !q || b.title?.toLowerCase().includes(q) || b.author?.toLowerCase().includes(q);
                      const matchesCharFilter = !showBooksWithCharacters || (b._count?.characters ?? 0) > 0;
                      return matchesSearch && matchesCharFilter;
                    })
                    .map((book) => (
                      <button
                        key={book.id}
                        onClick={() => { setSelectedBookId(book.id); setBookSearchQuery(''); }}
                        className={`flex items-center gap-3 p-3 rounded-lg text-left transition-all ${
                          selectedBookId === book.id
                            ? 'bg-gold-400/10 border border-gold-400/30'
                            : 'bg-black/30 border border-white/5 hover:border-white/15'
                        }`}
                      >
                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${
                          selectedBookId === book.id ? 'bg-gold-400/20' : 'bg-white/5'
                        }`}>
                          <BookOpen className={`w-5 h-5 ${selectedBookId === book.id ? 'text-gold-400' : 'text-platinum-500'}`} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className={`text-sm font-medium truncate ${selectedBookId === book.id ? 'text-gold-400' : 'text-white'}`}>{book.title}</p>
                          <p className="text-xs text-platinum-500 truncate">{book.author}</p>
                        </div>
                        {(book._count?.characters ?? 0) > 0 && (
                          <span className="flex-shrink-0 text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-medium">
                            {book._count?.characters} chars
                          </span>
                        )}
                      </button>
                    ))
                  }
                  {books.filter((b) => {
                    const q = bookSearchQuery.toLowerCase().trim();
                    const matchesSearch = !q || b.title?.toLowerCase().includes(q) || b.author?.toLowerCase().includes(q);
                    const matchesCharFilter = !showBooksWithCharacters || (b._count?.characters ?? 0) > 0;
                    return matchesSearch && matchesCharFilter;
                  }).length === 0 && (
                    <div className="col-span-full text-center py-6 text-platinum-500 text-sm">
                      {showBooksWithCharacters ? 'No books with characters yet. Extract characters from any book to get started.' : 'No books match your search.'}
                    </div>
                  )}
                </div>
              </div>

              {/* Character List */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {characters.map((character) => (
                  <motion.div
                    key={character.id}
                    layout
                    className={`bg-white/5 border rounded-xl p-6 ${
                      character.isLocked ? 'border-gold-400/50' : 'border-white/10'
                    }`}
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center gap-3">
                        {character.baseImageUrl || character.referenceImageUrl ? (
                          <div className="relative w-16 h-16 rounded-full overflow-hidden border-2 border-gold-400/30">
                            <Image
                              src={character.referenceImageUrl || character.baseImageUrl || ''}
                              alt={character.name}
                              fill
                              className="object-cover"
                            />
                            {character.isUserFaceCast && (
                              <div className="absolute bottom-0 right-0 w-5 h-5 bg-emerald-500 rounded-full flex items-center justify-center border border-black">
                                <Camera className="w-3 h-3 text-white" />
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="w-16 h-16 rounded-full bg-white/10 flex items-center justify-center">
                            <User className="w-8 h-8 text-platinum-400" />
                          </div>
                        )}
                        <div>
                          <h3 className="text-lg font-semibold text-white">{character.name}</h3>
                          <div className="flex items-center gap-1.5">
                            <span className={`text-xs px-2 py-0.5 rounded-full ${
                              character.isLocked
                                ? 'bg-gold-400/20 text-gold-400'
                                : 'bg-white/10 text-platinum-400'
                            }`}>
                              {character.isLocked ? 'Locked' : 'Editable'}
                            </span>
                            {character.isUserFaceCast && (
                              <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400">
                                Face Cast
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      {character.isLocked ? (
                        <Lock className="w-5 h-5 text-gold-400" />
                      ) : (
                        <Unlock className="w-5 h-5 text-platinum-400" />
                      )}
                    </div>

                    {/* Face Cast AI Description */}
                    {character.faceCastDescription && (
                      <p className="text-xs text-emerald-400/80 mb-2 italic line-clamp-2">
                        AI Analysis: {character.faceCastDescription}
                      </p>
                    )}

                    {character.visualPrompt && !character.faceCastDescription && (
                      <p className="text-sm text-platinum-400 mb-4 line-clamp-3">
                        {character.visualPrompt}
                      </p>
                    )}

                    {/* Photo Upload Zone */}
                    <div className="mb-4">
                      {character.referenceImageUrl ? (
                        <div className="relative group">
                          <div className="relative w-full rounded-lg overflow-hidden border border-white/10" style={{ minHeight: '120px' }}>
                            <Image
                              src={character.referenceImageUrl}
                              alt={`${character.name} reference photo`}
                              width={400}
                              height={400}
                              className="w-full h-auto object-contain rounded-lg"
                              style={{ maxHeight: '400px' }}
                            />
                            <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                              <label className="cursor-pointer p-2 bg-white/20 rounded-lg hover:bg-white/30 transition-colors">
                                <Camera className="w-5 h-5 text-white" />
                                <input
                                  type="file"
                                  accept="image/*,.heic,.heif"
                                  className="hidden"
                                  onChange={(e) => {
                                    const f = e.target.files?.[0];
                                    if (f) handleFaceCastUpload(character.id, f);
                                  }}
                                />
                              </label>
                              <button
                                onClick={() => handleRemoveFaceCast(character.id)}
                                className="p-2 bg-red-500/30 rounded-lg hover:bg-red-500/50 transition-colors"
                              >
                                <Trash2 className="w-5 h-5 text-red-300" />
                              </button>
                            </div>
                          </div>
                          {uploadingFaceCast === character.id && (
                            <div className="absolute inset-0 bg-black/70 rounded-lg flex flex-col items-center justify-center gap-2">
                              <RefreshCw className="w-6 h-6 text-gold-400 animate-spin" />
                              <span className="text-xs text-gold-400">Analyzing face...</span>
                            </div>
                          )}
                        </div>
                      ) : (
                        <label className={`relative flex flex-col items-center justify-center gap-2 p-4 border-2 border-dashed rounded-lg cursor-pointer transition-all ${
                          uploadingFaceCast === character.id
                            ? 'border-gold-400/50 bg-gold-400/5'
                            : 'border-white/20 hover:border-gold-400/40 hover:bg-white/5'
                        }`}>
                          {uploadingFaceCast === character.id ? (
                            <>
                              <RefreshCw className="w-6 h-6 text-gold-400 animate-spin" />
                              <span className="text-xs text-gold-400">Uploading & analyzing...</span>
                            </>
                          ) : (
                            <>
                              <Camera className="w-6 h-6 text-platinum-400" />
                              <span className="text-xs text-platinum-400 text-center">
                                Upload a photo to cast as this character — any format, any aspect ratio
                              </span>
                            </>
                          )}
                          <input
                            type="file"
                            accept="image/*,.heic,.heif"
                            className="hidden"
                            disabled={uploadingFaceCast === character.id}
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) handleFaceCastUpload(character.id, f);
                            }}
                          />
                        </label>
                      )}
                    </div>

                    <div className="flex gap-2">
                      {!character.isLocked && (
                        <>
                          <button
                            onClick={() => startEditCharacter(character)}
                            className="flex-1 flex items-center justify-center gap-1 px-3 py-2 bg-white/10 rounded-lg text-sm hover:bg-white/20 transition-colors"
                          >
                            <Edit3 className="w-4 h-4" />
                            Edit
                          </button>
                          <button
                            onClick={() => handleLockCharacter(character.id)}
                            disabled={lockingId === character.id}
                            className="flex-1 flex items-center justify-center gap-1 px-3 py-2 bg-gold-400/20 text-gold-400 rounded-lg text-sm hover:bg-gold-400/30 transition-colors disabled:opacity-50"
                          >
                            {lockingId === character.id ? (
                              <RefreshCw className="w-4 h-4 animate-spin" />
                            ) : (
                              <Lock className="w-4 h-4" />
                            )}
                            Lock In
                          </button>
                        </>
                      )}
                      {(character.baseImageUrl || character.referenceImageUrl) && (
                        <button
                          onClick={() => handleSaveAsAvatar(character)}
                          className="px-3 py-2 bg-purple-500/10 text-purple-400 rounded-lg text-sm hover:bg-purple-500/20 transition-colors"
                          title="Save as reusable avatar"
                        >
                          <Bookmark className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        onClick={() => handleDeleteCharacter(character.id)}
                        className="px-3 py-2 bg-red-500/10 text-red-400 rounded-lg text-sm hover:bg-red-500/20 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </motion.div>
                ))}

                {/* Add Character Card */}
                <motion.button
                  layout
                  onClick={() => {
                    setEditingCharacter(null);
                    setCharForm({
                      name: '', faceDescription: '', hairDescription: '', bodyType: '',
                      height: '', age: '', skinTone: '', defaultOutfit: '', styleNotes: '',
                    });
                    setShowCharacterForm(true);
                  }}
                  className="border-2 border-dashed border-white/20 rounded-xl p-6 flex flex-col items-center justify-center gap-3 min-h-[200px] hover:border-gold-400/50 hover:bg-gold-400/5 transition-all"
                >
                  <Plus className="w-12 h-12 text-platinum-400" />
                  <span className="text-platinum-400">Add Character</span>
                </motion.button>
              </div>

              {/* Auto-Extract Characters Prompt */}
              {characters.length === 0 && selectedBookId && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-gradient-to-r from-gold-400/10 to-amber-500/10 border border-gold-400/30 rounded-xl p-6 text-center"
                >
                  <Sparkles className="w-10 h-10 text-gold-400 mx-auto mb-3" />
                  <h3 className="text-lg font-semibold text-white mb-2">No Characters Yet</h3>
                  <p className="text-platinum-400 mb-4 max-w-md mx-auto">
                    Let AI read your book and automatically identify the main characters with visual descriptions — ready for Face Casting.
                  </p>
                  <button
                    onClick={async () => {
                      setExtractingCharacters(true);
                      try {
                        const res = await fetch(`/api/books/${selectedBookId}/extract-characters`, { method: 'POST' });
                        const data = await res.json();
                        if (res.ok && data.characters) {
                          setCharacters(data.characters);
                        } else {
                          alert(data.error || 'Failed to extract characters');
                        }
                      } catch (err) {
                        console.error('Extract characters error:', err);
                        alert('Failed to extract characters');
                      } finally {
                        setExtractingCharacters(false);
                      }
                    }}
                    disabled={extractingCharacters}
                    className="px-6 py-3 bg-gold-400 text-black rounded-lg font-semibold hover:bg-gold-300 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 mx-auto"
                  >
                    {extractingCharacters ? (
                      <>
                        <RefreshCw className="w-5 h-5 animate-spin" />
                        Analyzing Book...
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-5 h-5" />
                        Extract Characters with AI
                      </>
                    )}
                  </button>
                </motion.div>
              )}

              {/* Character Form Modal */}
              <AnimatePresence>
                {showCharacterForm && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4"
                    onClick={() => setShowCharacterForm(false)}
                  >
                    <motion.div
                      initial={{ scale: 0.9, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.9, opacity: 0 }}
                      onClick={(e) => e.stopPropagation()}
                      className="bg-gray-900 border border-white/20 rounded-2xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto"
                    >
                      <div className="flex items-center justify-between mb-6">
                        <h2 className="text-2xl font-serif text-gold-400">
                          {editingCharacter ? 'Edit Character' : 'Create Character'}
                        </h2>
                        <button
                          onClick={() => setShowCharacterForm(false)}
                          className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                        >
                          <X className="w-5 h-5" />
                        </button>
                      </div>

                      {/* Saved Avatars Quick-Apply */}
                      {savedAvatars.length > 0 && !editingCharacter && (
                        <div className="mb-4">
                          <button
                            type="button"
                            onClick={() => setShowSavedAvatars(!showSavedAvatars)}
                            className="flex items-center gap-2 text-sm text-purple-400 hover:text-purple-300 transition-colors mb-2"
                          >
                            <BookmarkCheck className="w-4 h-4" />
                            {showSavedAvatars ? 'Hide' : 'Use'} Saved Avatars ({savedAvatars.length})
                          </button>
                          {showSavedAvatars && (
                            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 p-3 bg-purple-500/5 border border-purple-500/20 rounded-xl">
                              {savedAvatars.map((av) => (
                                <button
                                  key={av.id}
                                  type="button"
                                  onClick={() => handleApplySavedAvatar(av)}
                                  className="flex flex-col items-center gap-1 p-2 rounded-lg hover:bg-purple-500/10 transition-colors group relative"
                                >
                                  <div className="relative w-12 h-12 rounded-full overflow-hidden border-2 border-purple-400/30 group-hover:border-purple-400">
                                    <Image src={av.imageUrl} alt={av.name} fill className="object-cover" />
                                  </div>
                                  <span className="text-xs text-platinum-400 truncate w-full text-center">{av.name}</span>
                                  <button
                                    type="button"
                                    onClick={(e) => { e.stopPropagation(); handleDeleteSavedAvatar(av.id); }}
                                    className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                                  >
                                    <X className="w-3 h-3 text-white" />
                                  </button>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="md:col-span-2">
                          <label className="block text-sm text-platinum-400 mb-1">Character Name *</label>
                          <input
                            type="text"
                            value={charForm.name}
                            onChange={(e) => setCharForm(prev => ({ ...prev, name: e.target.value }))}
                            placeholder="e.g., Elena Blackwood"
                            className="w-full bg-black/50 border border-white/20 rounded-lg px-4 py-3 text-white placeholder-platinum-600 focus:border-gold-400 focus:outline-none"
                          />
                        </div>
                        
                        <div>
                          <label className="block text-sm text-platinum-400 mb-1">Age</label>
                          <input
                            type="text"
                            value={charForm.age}
                            onChange={(e) => setCharForm(prev => ({ ...prev, age: e.target.value }))}
                            placeholder="e.g., mid-30s, elderly, teenage"
                            className="w-full bg-black/50 border border-white/20 rounded-lg px-4 py-3 text-white placeholder-platinum-600 focus:border-gold-400 focus:outline-none"
                          />
                        </div>
                        
                        <div>
                          <label className="block text-sm text-platinum-400 mb-1">Skin Tone</label>
                          <input
                            type="text"
                            value={charForm.skinTone}
                            onChange={(e) => setCharForm(prev => ({ ...prev, skinTone: e.target.value }))}
                            placeholder="e.g., fair with olive undertones"
                            className="w-full bg-black/50 border border-white/20 rounded-lg px-4 py-3 text-white placeholder-platinum-600 focus:border-gold-400 focus:outline-none"
                          />
                        </div>
                        
                        <div className="md:col-span-2">
                          <label className="block text-sm text-platinum-400 mb-1">Face Description</label>
                          <input
                            type="text"
                            value={charForm.faceDescription}
                            onChange={(e) => setCharForm(prev => ({ ...prev, faceDescription: e.target.value }))}
                            placeholder="e.g., oval face, green eyes, sharp jawline, light freckles"
                            className="w-full bg-black/50 border border-white/20 rounded-lg px-4 py-3 text-white placeholder-platinum-600 focus:border-gold-400 focus:outline-none"
                          />
                        </div>
                        
                        <div className="md:col-span-2">
                          <label className="block text-sm text-platinum-400 mb-1">Hair Description</label>
                          <input
                            type="text"
                            value={charForm.hairDescription}
                            onChange={(e) => setCharForm(prev => ({ ...prev, hairDescription: e.target.value }))}
                            placeholder="e.g., wavy auburn hair, shoulder-length"
                            className="w-full bg-black/50 border border-white/20 rounded-lg px-4 py-3 text-white placeholder-platinum-600 focus:border-gold-400 focus:outline-none"
                          />
                        </div>
                        
                        <div>
                          <label className="block text-sm text-platinum-400 mb-1">Body Type</label>
                          <input
                            type="text"
                            value={charForm.bodyType}
                            onChange={(e) => setCharForm(prev => ({ ...prev, bodyType: e.target.value }))}
                            placeholder="e.g., athletic build, slender"
                            className="w-full bg-black/50 border border-white/20 rounded-lg px-4 py-3 text-white placeholder-platinum-600 focus:border-gold-400 focus:outline-none"
                          />
                        </div>
                        
                        <div>
                          <label className="block text-sm text-platinum-400 mb-1">Height</label>
                          <input
                            type="text"
                            value={charForm.height}
                            onChange={(e) => setCharForm(prev => ({ ...prev, height: e.target.value }))}
                            placeholder="e.g., tall (6 ft 2 in), average, petite"
                            className="w-full bg-black/50 border border-white/20 rounded-lg px-4 py-3 text-white placeholder-platinum-600 focus:border-gold-400 focus:outline-none"
                          />
                        </div>
                        
                        <div className="md:col-span-2">
                          <label className="block text-sm text-platinum-400 mb-1">Default Outfit</label>
                          <input
                            type="text"
                            value={charForm.defaultOutfit}
                            onChange={(e) => setCharForm(prev => ({ ...prev, defaultOutfit: e.target.value }))}
                            placeholder="e.g., Victorian dress with lace collar, leather jacket"
                            className="w-full bg-black/50 border border-white/20 rounded-lg px-4 py-3 text-white placeholder-platinum-600 focus:border-gold-400 focus:outline-none"
                          />
                        </div>
                        
                        <div className="md:col-span-2">
                          <label className="block text-sm text-platinum-400 mb-1">Style Notes</label>
                          <textarea
                            value={charForm.styleNotes}
                            onChange={(e) => setCharForm(prev => ({ ...prev, styleNotes: e.target.value }))}
                            placeholder="e.g., always wears a silver locket, has a scar on left cheek"
                            rows={3}
                            className="w-full bg-black/50 border border-white/20 rounded-lg px-4 py-3 text-white placeholder-platinum-600 focus:border-gold-400 focus:outline-none resize-none"
                          />
                        </div>
                      </div>

                      <div className="flex gap-3 mt-6">
                        <button
                          onClick={() => setShowCharacterForm(false)}
                          className="flex-1 px-4 py-3 bg-white/10 rounded-lg hover:bg-white/20 transition-colors"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={editingCharacter ? handleUpdateCharacter : handleCreateCharacter}
                          disabled={!charForm.name}
                          className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-gold-400 text-black rounded-lg font-medium hover:bg-gold-300 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <Save className="w-5 h-5" />
                          {editingCharacter ? 'Update' : 'Create'} Character
                        </button>
                      </div>

                      {!editingCharacter && (
                        <p className="text-sm text-platinum-500 mt-4 text-center">
                          💡 After creating, click &quot;Lock In&quot; to generate a reference portrait
                          and fix the visual traits for all future scenes.
                        </p>
                      )}
                    </motion.div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}

          {/* Voices Tab */}
          {activeTab === 'voices' && (
            <motion.div
              key="voices"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="space-y-6"
            >
              {/* Language Selector */}
              <div className="bg-white/5 border border-white/10 rounded-xl p-6">
                <div className="flex items-center gap-3 mb-4">
                  <Globe className="w-6 h-6 text-gold-400" />
                  <h2 className="text-xl font-semibold">Select Language</h2>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-2">
                  {languages.map((lang) => (
                    <button
                      key={lang.code}
                      onClick={() => setSelectedLanguage(lang.code)}
                      className={`px-4 py-2 rounded-lg text-sm transition-all ${
                        selectedLanguage === lang.code
                          ? 'bg-gold-400 text-black font-medium'
                          : 'bg-white/5 text-platinum-400 hover:bg-white/10'
                      }`}
                    >
                      {lang.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Voice List */}
              <div className="bg-white/5 border border-white/10 rounded-xl p-6">
                <div className="flex items-center gap-3 mb-4">
                  <Mic2 className="w-6 h-6 text-gold-400" />
                  <h2 className="text-xl font-semibold">Available Voices</h2>
                  <span className="text-sm text-platinum-400">({filteredVoices.length} voices)</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredVoices.map((voice) => (
                    <div
                      key={voice.voiceId}
                      className="bg-black/30 border border-white/10 rounded-lg p-4 hover:border-gold-400/30 transition-colors"
                    >
                      <div className="flex items-center gap-3 mb-2">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                          voice.gender === 'male' ? 'bg-blue-500/20' : 'bg-pink-500/20'
                        }`}>
                          <Volume2 className={`w-5 h-5 ${
                            voice.gender === 'male' ? 'text-blue-400' : 'text-pink-400'
                          }`} />
                        </div>
                        <div>
                          <h3 className="font-medium text-white">{voice.name}</h3>
                          <span className="text-xs text-platinum-400">{voice.voiceId}</span>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <span className={`text-xs px-2 py-0.5 rounded-full ${
                          voice.gender === 'male' ? 'bg-blue-500/20 text-blue-400' : 'bg-pink-500/20 text-pink-400'
                        }`}>
                          {voice.gender}
                        </span>
                        {voice.style && (
                          <span className="text-xs px-2 py-0.5 rounded-full bg-gold-400/20 text-gold-400">
                            {voice.style}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-gold-400/10 border border-gold-400/30 rounded-xl p-6">
                <div className="flex items-start gap-3">
                  <Sparkles className="w-6 h-6 text-gold-400 mt-0.5" />
                  <div>
                    <h3 className="font-semibold text-gold-400 mb-1">How to Use Custom Voices</h3>
                    <p className="text-sm text-platinum-400">
                      When creating a new video project, select your preferred voice in the project settings.
                      The voice will be used to narrate all scenes in that project.
                      Voices are powered by Microsoft Edge TTS for natural-sounding narration.
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* Projects Tab */}
          {activeTab === 'projects' && (
            <motion.div
              key="projects"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="space-y-6"
            >
              {/* Video Quality Info */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white/5 border border-white/10 rounded-xl p-6">
                  <div className="flex items-center gap-3 mb-3">
                    <Film className="w-6 h-6 text-platinum-400" />
                    <h3 className="text-lg font-semibold">Standard (Free)</h3>
                  </div>
                  <ul className="space-y-2 text-sm text-platinum-400">
                    <li className="flex items-center gap-2"><Check className="w-4 h-4 text-green-400" /> Static image slideshow</li>
                    <li className="flex items-center gap-2"><Check className="w-4 h-4 text-green-400" /> Fade transitions</li>
                    <li className="flex items-center gap-2"><Check className="w-4 h-4 text-green-400" /> Voice narration</li>
                    <li className="flex items-center gap-2"><Check className="w-4 h-4 text-green-400" /> 720p resolution</li>
                  </ul>
                </div>

                <div className="bg-gold-400/10 border border-gold-400/30 rounded-xl p-6">
                  <div className="flex items-center gap-3 mb-3">
                    <Crown className="w-6 h-6 text-gold-400" />
                    <h3 className="text-lg font-semibold text-gold-400">Cinematic (Paid)</h3>
                  </div>
                  <ul className="space-y-2 text-sm text-platinum-400">
                    <li className="flex items-center gap-2"><Sparkles className="w-4 h-4 text-gold-400" /> Ken Burns camera motion</li>
                    <li className="flex items-center gap-2"><Sparkles className="w-4 h-4 text-gold-400" /> Pan, zoom & tracking shots</li>
                    <li className="flex items-center gap-2"><Sparkles className="w-4 h-4 text-gold-400" /> Cinematic crossfades</li>
                    <li className="flex items-center gap-2"><Sparkles className="w-4 h-4 text-gold-400" /> 1080p HD resolution</li>
                  </ul>
                  <Link
                    href="/pricing"
                    className="inline-flex items-center gap-2 mt-4 px-4 py-2 bg-gold-400 text-black rounded-lg font-medium hover:bg-gold-300 transition-colors"
                  >
                    Upgrade Now <ChevronRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>

              {/* Recent Projects */}
              <div className="bg-white/5 border border-white/10 rounded-xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <Settings className="w-6 h-6 text-gold-400" />
                    <h2 className="text-xl font-semibold">Recent Projects</h2>
                  </div>
                  <Link
                    href="/create"
                    className="flex items-center gap-2 px-4 py-2 bg-gold-400 text-black rounded-lg font-medium hover:bg-gold-300 transition-colors"
                  >
                    <Plus className="w-4 h-4" /> New Project
                  </Link>
                </div>
                
                {projects.length === 0 ? (
                  <p className="text-platinum-400 text-center py-8">No projects yet. Create your first video!</p>
                ) : (
                  <div className="space-y-3">
                    {projects.slice(0, 10).map((project) => (
                      <Link
                        key={project.id}
                        href={`/projects/${project.id}`}
                        className="flex items-center justify-between p-4 bg-black/30 border border-white/10 rounded-lg hover:border-gold-400/30 transition-colors"
                      >
                        <div className="flex items-center gap-4">
                          <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${
                            project.videoQuality === 'cinematic'
                              ? 'bg-gold-400/20'
                              : 'bg-white/10'
                          }`}>
                            {project.videoQuality === 'cinematic' ? (
                              <Crown className="w-6 h-6 text-gold-400" />
                            ) : (
                              <Film className="w-6 h-6 text-platinum-400" />
                            )}
                          </div>
                          <div>
                            <h3 className="font-medium text-white">{project.title}</h3>
                            <p className="text-sm text-platinum-400">{project.book?.title}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className={`text-xs px-2 py-1 rounded-full ${
                            project.status === 'completed'
                              ? 'bg-green-500/20 text-green-400'
                              : project.status === 'failed'
                              ? 'bg-red-500/20 text-red-400'
                              : 'bg-yellow-500/20 text-yellow-400'
                          }`}>
                            {project.status}
                          </span>
                          {project.videoUrl && (
                            <Play className="w-5 h-5 text-gold-400" />
                          )}
                          <ChevronRight className="w-5 h-5 text-platinum-400" />
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
