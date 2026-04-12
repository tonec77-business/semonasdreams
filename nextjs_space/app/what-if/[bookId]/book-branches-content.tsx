'use client';

import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useRef } from 'react';
import { Header } from '../../components/header';
import { CloudBackground } from '../../components/cloud-background';
import { HummingbirdBackground } from '../../components/hummingbird-bg';
import {
  GitBranch, ChevronRight, ChevronLeft, Sparkles, Loader2, Play, Plus,
  AlertTriangle, Zap, Target, Eye, Heart, X, Video, ArrowRight
} from 'lucide-react';
import Image from 'next/image';

interface PlotPoint {
  id: string;
  chapterIndex: number;
  orderIndex: number;
  title: string;
  description: string;
  originalText: string;
  decisionType: string;
  stakesLevel: string;
  alternatives: string[];
  branches: Branch[];
}

interface Branch {
  id: string;
  title: string;
  premise: string;
  status: string;
  videoUrl?: string;
  thumbnailUrl?: string;
  likes: number;
  views: number;
  user: { id: string; name: string };
}

interface BookData {
  id: string;
  title: string;
  author: string;
  totalChapters: number;
  chapterData?: string;
}

const STAKES_COLORS: Record<string, string> = {
  low: 'text-green-400 bg-green-500/20 border-green-500/30',
  medium: 'text-yellow-400 bg-yellow-500/20 border-yellow-500/30',
  high: 'text-orange-400 bg-orange-500/20 border-orange-500/30',
  critical: 'text-red-400 bg-red-500/20 border-red-500/30',
};

const TYPE_ICONS: Record<string, React.ReactNode> = {
  choice: <Target className="w-4 h-4" />,
  conflict: <Zap className="w-4 h-4" />,
  revelation: <Eye className="w-4 h-4" />,
  turning_point: <GitBranch className="w-4 h-4" />,
};

export default function BookBranchesContent({ bookId }: { bookId: string }) {
  const { data: session, status } = useSession() || {};
  const router = useRouter();
  const [book, setBook] = useState<BookData | null>(null);
  const [chapters, setChapters] = useState<Array<{ title: string; content: string }>>([]);
  const [selectedChapter, setSelectedChapter] = useState(0);
  const [plotPoints, setPlotPoints] = useState<PlotPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [selectedPlotPoint, setSelectedPlotPoint] = useState<PlotPoint | null>(null);
  const [showCreateBranch, setShowCreateBranch] = useState(false);
  const [newBranchPremise, setNewBranchPremise] = useState('');
  const [newBranchTitle, setNewBranchTitle] = useState('');
  const [creating, setCreating] = useState(false);
  const [generating, setGenerating] = useState<string | null>(null);
  const [generationProgress, setGenerationProgress] = useState(0);
  const [generationMessage, setGenerationMessage] = useState('');
  const eventSourceRef = useRef<EventSource | null>(null);

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login');
    }
  }, [status, router]);

  useEffect(() => {
    if (status === 'authenticated') {
      fetchBook();
    }
  }, [status, bookId]);

  useEffect(() => {
    if (book && chapters.length > 0) {
      fetchPlotPoints();
    }
  }, [book, selectedChapter]);

  const fetchBook = async () => {
    try {
      const res = await fetch(`/api/books/${bookId}`);
      const data = await res.json();
      const bookData = data.book || data; // API returns { book: {...} }
      if (bookData.id) {
        setBook(bookData);
        if (bookData.chapterData) {
          try {
            const parsed = JSON.parse(bookData.chapterData);
            setChapters(Array.isArray(parsed) ? parsed : []);
          } catch {
            setChapters([]);
          }
        }
      }
    } catch (err) {
      console.error('Failed to fetch book:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchPlotPoints = async () => {
    try {
      const res = await fetch(`/api/books/${bookId}/plot-points?chapter=${selectedChapter}`);
      const data = await res.json();
      setPlotPoints(data.plotPoints || []);
    } catch (err) {
      console.error('Failed to fetch plot points:', err);
    }
  };

  const analyzePlotPoints = async () => {
    setAnalyzing(true);
    try {
      const res = await fetch(`/api/books/${bookId}/plot-points`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chapterIndex: selectedChapter }),
      });
      const data = await res.json();
      if (!res.ok) {
        console.error('Analyze failed:', data.error);
        alert(data.error || 'Analysis failed. Please try again.');
        return;
      }
      if (data.plotPoints) {
        setPlotPoints(data.plotPoints);
      }
    } catch (err) {
      console.error('Failed to analyze:', err);
      alert('Network error. Please try again.');
    } finally {
      setAnalyzing(false);
    }
  };

  const createBranch = async () => {
    if (!selectedPlotPoint || !newBranchTitle || !newBranchPremise) return;
    setCreating(true);
    try {
      const res = await fetch('/api/branches', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          plotPointId: selectedPlotPoint.id,
          title: newBranchTitle,
          premise: newBranchPremise,
        }),
      });
      const data = await res.json();
      if (data.branch) {
        // Refresh plot points to show new branch
        await fetchPlotPoints();
        setShowCreateBranch(false);
        setNewBranchTitle('');
        setNewBranchPremise('');
        // Auto-generate the branch video
        generateBranchVideo(data.branch.id);
      }
    } catch (err) {
      console.error('Failed to create branch:', err);
    } finally {
      setCreating(false);
    }
  };

  const generateBranchVideo = async (branchId: string) => {
    setGenerating(branchId);
    setGenerationProgress(0);
    setGenerationMessage('Starting...');

    try {
      const res = await fetch(`/api/branches/${branchId}/generate`, { method: 'POST' });
      const reader = res.body?.getReader();
      const decoder = new TextDecoder();

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const text = decoder.decode(value);
          const lines = text.split('\n');
          for (const line of lines) {
            if (line.startsWith('data: ')) {
              try {
                const event = JSON.parse(line.slice(6));
                setGenerationProgress(event.progress || 0);
                setGenerationMessage(event.message || '');
                if (event.status === 'completed' || event.status === 'error') {
                  await fetchPlotPoints();
                }
              } catch { /* ignore */ }
            }
          }
        }
      }
    } catch (err) {
      console.error('Generation failed:', err);
    } finally {
      setGenerating(null);
    }
  };

  if (status === 'loading' || loading) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-amber-400 animate-spin" />
      </div>
    );
  }

  if (!book) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <p className="text-white/60">Book not found</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white">
      <CloudBackground />
      <HummingbirdBackground variant="dark" />
      <Header />

      <main className="relative z-10 pt-24 pb-16 px-4">
        <div className="max-w-6xl mx-auto">
          {/* Back Link & Title */}
          <button
            onClick={() => router.push('/what-if')}
            className="flex items-center gap-2 text-white/60 hover:text-amber-400 mb-6 transition-colors"
          >
            <ChevronLeft className="w-5 h-5" />
            Back to Books
          </button>

          <div className="flex items-start justify-between mb-8">
            <div>
              <h1 className="text-3xl font-serif font-bold mb-2">
                <span className="bg-gradient-to-r from-purple-400 to-amber-400 bg-clip-text text-transparent">
                  {book.title}
                </span>
              </h1>
              <p className="text-white/60">by {book.author}</p>
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 bg-purple-500/20 rounded-full border border-purple-500/30">
              <GitBranch className="w-4 h-4 text-purple-400" />
              <span className="text-sm text-purple-300">What If Mode</span>
            </div>
          </div>

          {/* Chapter Selector */}
          <div className="flex items-center gap-4 mb-8 overflow-x-auto pb-2">
            {chapters.map((ch, idx) => (
              <button
                key={idx}
                onClick={() => setSelectedChapter(idx)}
                className={`flex-shrink-0 px-4 py-2 rounded-lg border transition-all ${
                  selectedChapter === idx
                    ? 'bg-purple-500/20 border-purple-500/50 text-purple-300'
                    : 'bg-white/5 border-white/10 text-white/60 hover:border-white/30'
                }`}
              >
                {ch.title || `Chapter ${idx + 1}`}
              </button>
            ))}
          </div>

          {/* Plot Points */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-400" />
                Key Decision Points
              </h2>
              <button
                onClick={analyzePlotPoints}
                disabled={analyzing}
                className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-500 to-purple-600 rounded-lg text-sm font-medium hover:from-purple-400 hover:to-purple-500 transition-all disabled:opacity-50"
              >
                {analyzing ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4" />
                )}
                {plotPoints.length > 0 ? 'Re-analyze' : 'Analyze Chapter'}
              </button>
            </div>

            {plotPoints.length === 0 ? (
              <div className="text-center py-12 bg-white/5 rounded-xl border border-white/10">
                <AlertTriangle className="w-12 h-12 text-white/20 mx-auto mb-4" />
                <h3 className="text-lg font-medium mb-2">No Plot Points Found</h3>
                <p className="text-white/60 mb-4">
                  Click "Analyze Chapter" to identify key moments where the story could diverge
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {plotPoints.map((pp) => (
                  <div
                    key={pp.id}
                    className="bg-white/5 backdrop-blur-sm rounded-xl border border-white/10 overflow-hidden hover:border-purple-500/30 transition-all"
                  >
                    {/* Plot Point Header */}
                    <div
                      className="p-5 cursor-pointer"
                      onClick={() => setSelectedPlotPoint(selectedPlotPoint?.id === pp.id ? null : pp)}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <span className={`flex items-center gap-1.5 px-2 py-1 rounded-full text-xs border ${STAKES_COLORS[pp.stakesLevel]}`}>
                              {TYPE_ICONS[pp.decisionType]}
                              {pp.decisionType.replace('_', ' ')}
                            </span>
                            <span className={`px-2 py-1 rounded-full text-xs border ${STAKES_COLORS[pp.stakesLevel]}`}>
                              {pp.stakesLevel} stakes
                            </span>
                          </div>
                          <h3 className="text-lg font-semibold mb-1">{pp.title}</h3>
                          <p className="text-white/60 text-sm">{pp.description}</p>
                        </div>
                        <ChevronRight
                          className={`w-5 h-5 text-white/40 transition-transform ${
                            selectedPlotPoint?.id === pp.id ? 'rotate-90' : ''
                          }`}
                        />
                      </div>

                      {/* Branch Count */}
                      {pp.branches.length > 0 && (
                        <div className="flex items-center gap-2 mt-3 text-sm text-purple-400">
                          <GitBranch className="w-4 h-4" />
                          <span>{pp.branches.length} alternative{pp.branches.length !== 1 ? 's' : ''} created</span>
                        </div>
                      )}
                    </div>

                    {/* Expanded Content */}
                    {selectedPlotPoint?.id === pp.id && (
                      <div className="border-t border-white/10 p-5">
                        {/* Original Text */}
                        <div className="mb-6">
                          <h4 className="text-sm font-medium text-white/60 mb-2">Original Passage</h4>
                          <blockquote className="italic text-white/80 bg-white/5 p-4 rounded-lg border-l-4 border-amber-500/50">
                            "{pp.originalText}"
                          </blockquote>
                        </div>

                        {/* Alternative Suggestions */}
                        <div className="mb-6">
                          <h4 className="text-sm font-medium text-white/60 mb-3">What If Possibilities</h4>
                          <div className="grid gap-2">
                            {pp.alternatives.map((alt, idx) => (
                              <button
                                key={idx}
                                onClick={() => {
                                  setNewBranchTitle(`Alternative ${idx + 1}`);
                                  setNewBranchPremise(alt);
                                  setShowCreateBranch(true);
                                }}
                                className="flex items-center gap-3 p-3 bg-purple-500/10 hover:bg-purple-500/20 rounded-lg border border-purple-500/20 text-left transition-all group"
                              >
                                <ArrowRight className="w-4 h-4 text-purple-400 flex-shrink-0 group-hover:translate-x-1 transition-transform" />
                                <span className="text-sm text-white/80">{alt}</span>
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Existing Branches */}
                        {pp.branches.length > 0 && (
                          <div className="mb-6">
                            <h4 className="text-sm font-medium text-white/60 mb-3">Created Branches</h4>
                            <div className="grid gap-3">
                              {pp.branches.map((branch) => (
                                <div
                                  key={branch.id}
                                  className="flex items-center gap-4 p-4 bg-white/5 rounded-lg border border-white/10"
                                >
                                  {branch.thumbnailUrl && (
                                    <div className="relative w-20 h-12 rounded overflow-hidden flex-shrink-0">
                                      <Image src={branch.thumbnailUrl} alt={branch.title} fill className="object-cover" />
                                      {branch.videoUrl && (
                                        <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                                          <Play className="w-6 h-6 text-white" />
                                        </div>
                                      )}
                                    </div>
                                  )}
                                  <div className="flex-1 min-w-0">
                                    <h5 className="font-medium truncate">{branch.title}</h5>
                                    <p className="text-sm text-white/60 truncate">{branch.premise}</p>
                                    <div className="flex items-center gap-4 mt-1 text-xs text-white/40">
                                      <span className="flex items-center gap-1">
                                        <Eye className="w-3 h-3" /> {branch.views}
                                      </span>
                                      <span className="flex items-center gap-1">
                                        <Heart className="w-3 h-3" /> {branch.likes}
                                      </span>
                                      <span className={`px-2 py-0.5 rounded-full text-xs ${
                                        branch.status === 'video_ready'
                                          ? 'bg-green-500/20 text-green-400'
                                          : branch.status === 'generating'
                                          ? 'bg-yellow-500/20 text-yellow-400'
                                          : 'bg-white/10 text-white/60'
                                      }`}>
                                        {branch.status.replace('_', ' ')}
                                      </span>
                                    </div>
                                  </div>
                                  {branch.videoUrl ? (
                                    <a
                                      href={branch.videoUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="flex items-center gap-2 px-4 py-2 bg-amber-500 hover:bg-amber-400 rounded-lg text-sm font-medium text-black transition-colors"
                                    >
                                      <Play className="w-4 h-4" /> Watch
                                    </a>
                                  ) : generating === branch.id ? (
                                    <div className="flex items-center gap-2 px-4 py-2 bg-purple-500/20 rounded-lg text-sm">
                                      <Loader2 className="w-4 h-4 animate-spin" />
                                      {generationProgress}%
                                    </div>
                                  ) : (
                                    <button
                                      onClick={() => generateBranchVideo(branch.id)}
                                      className="flex items-center gap-2 px-4 py-2 bg-purple-500 hover:bg-purple-400 rounded-lg text-sm font-medium transition-colors"
                                    >
                                      <Video className="w-4 h-4" /> Generate
                                    </button>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Create New Branch Button */}
                        <button
                          onClick={() => setShowCreateBranch(true)}
                          className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-500/20 to-amber-500/20 hover:from-purple-500/30 hover:to-amber-500/30 rounded-lg border border-purple-500/30 text-sm font-medium transition-all"
                        >
                          <Plus className="w-4 h-4" />
                          Create Custom Branch
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Create Branch Modal */}
      {showCreateBranch && selectedPlotPoint && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-[#1a1a1a] rounded-xl border border-white/10 overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-white/10">
              <h3 className="text-lg font-semibold">Create "What If" Branch</h3>
              <button
                onClick={() => setShowCreateBranch(false)}
                className="p-2 hover:bg-white/10 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-white/60 mb-2">Plot Point</label>
                <p className="text-white/80">{selectedPlotPoint.title}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-white/60 mb-2">Branch Title</label>
                <input
                  type="text"
                  value={newBranchTitle}
                  onChange={(e) => setNewBranchTitle(e.target.value)}
                  placeholder="e.g., The Road Not Taken"
                  className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:border-purple-500/50"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-white/60 mb-2">What If Premise</label>
                <textarea
                  value={newBranchPremise}
                  onChange={(e) => setNewBranchPremise(e.target.value)}
                  placeholder="What if the hero chose to..."
                  rows={3}
                  className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:border-purple-500/50 resize-none"
                />
              </div>
            </div>
            <div className="flex justify-end gap-3 p-4 border-t border-white/10">
              <button
                onClick={() => setShowCreateBranch(false)}
                className="px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg text-sm transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={createBranch}
                disabled={creating || !newBranchTitle || !newBranchPremise}
                className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-500 to-amber-500 hover:from-purple-400 hover:to-amber-400 rounded-lg text-sm font-medium transition-all disabled:opacity-50"
              >
                {creating ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <GitBranch className="w-4 h-4" />
                )}
                Create & Generate Video
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Generation Progress Overlay */}
      {generating && (
        <div className="fixed bottom-4 right-4 z-50 p-4 bg-[#1a1a1a] rounded-xl border border-purple-500/30 shadow-lg">
          <div className="flex items-center gap-3 mb-2">
            <Loader2 className="w-5 h-5 text-purple-400 animate-spin" />
            <span className="font-medium">Generating Branch Video</span>
          </div>
          <div className="w-64 h-2 bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-purple-500 to-amber-500 transition-all duration-300"
              style={{ width: `${generationProgress}%` }}
            />
          </div>
          <p className="text-sm text-white/60 mt-2">{generationMessage}</p>
        </div>
      )}
    </div>
  );
}
