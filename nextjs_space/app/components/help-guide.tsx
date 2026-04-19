"use client";
import { useState, useEffect, useRef, useCallback } from 'react';
import { HelpCircle, X, BookOpen, Film, Sparkles, Upload, Mic, Users, GitBranch, Layers, Crown, ChevronRight, Palette, Bell, AlertTriangle, Send, CheckCircle, Loader2, Camera, Clock, MessageSquare, History, Bug, Lightbulb, FileText, User as UserIcon, Paperclip, ExternalLink } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Image from 'next/image';
import { useSiteSettings } from '@/hooks/use-site-settings';

interface GuideStep {
  icon: React.ElementType;
  title: string;
  description: string;
  tip?: string;
}

interface PastReport {
  id: string;
  category: string;
  subject: string;
  description: string;
  status: string;
  pageUrl: string | null;
  screenshotPath: string | null;
  adminNotes: string | null;
  createdAt: string;
}

const guideCategories = [
  {
    id: 'getting-started',
    title: 'Getting Started',
    emoji: '\ud83d\ude80',
    steps: [
      { icon: Upload, title: 'Upload Your Book', description: 'Go to \"My Books\" and upload a PDF, TXT, or EPUB file. Our AI automatically extracts text and detects chapters for you.', tip: 'Supported formats: PDF, TXT, EPUB. Larger books with clear chapter headings work best.' },
      { icon: BookOpen, title: 'Select a Chapter', description: 'Click on any uploaded book to see its chapters. Choose the chapter you want to turn into a cinematic video.', tip: 'Start with a visually rich chapter — action scenes and descriptive passages create the most stunning videos.' },
      { icon: Sparkles, title: 'Create a Project', description: 'Click \"Create Video\" on your chapter. Choose your voice style, aesthetic engine (visual theme), and language preferences.', tip: 'The \"Cinematic\" tier produces higher quality 1080p videos with Ken Burns motion effects.' },
      { icon: Film, title: 'Generate & Watch', description: 'Hit Generate and watch as AI analyzes scenes, creates illustrations, adds narration, and assembles your cinematic video.', tip: 'Generation takes 2-5 minutes per chapter. You can track progress in real-time.' },
    ] as GuideStep[],
  },
  {
    id: 'features',
    title: 'Key Features',
    emoji: '\u2728',
    steps: [
      { icon: Palette, title: 'Aesthetic Engines', description: 'Choose from 10+ visual themes like Vintage Noir, Cyberpunk, Watercolor Dreams, or Hand-Drawn Sketch to style your entire video.', tip: 'Each engine has a unique color palette and art style that transforms every scene.' },
      { icon: Mic, title: 'Multi-Language Narration', description: 'Pick from 40+ languages and 80+ voice options. The system auto-detects your book\'s language and suggests matching voices.', tip: 'Try different voice styles: dramatic for thrillers, warm for romance, neutral for non-fiction.' },
      { icon: GitBranch, title: '\"What If\" Branching', description: 'Explore alternate storylines! AI identifies key plot points and lets you create \"What If\" branches with completely different outcomes.', tip: 'Each branch generates its own unique video — great for sharing alternate endings with friends.' },
      { icon: Users, title: 'Face Casting', description: 'Upload a photo of who you want as a character. AI analyzes the face and maintains that look consistently across all scenes.', tip: 'Clear, well-lit face photos work best. The AI will describe and lock in facial features.' },
    ] as GuideStep[],
  },
  {
    id: 'social',
    title: 'Community & Social',
    emoji: '\ud83d\udc65',
    steps: [
      { icon: Bell, title: 'Subscribe to Authors', description: 'Follow your favorite authors and get notified when they upload new books or release chapter drops.', tip: 'Subscribers get early access to chapter drops before they go public!' },
      { icon: Layers, title: 'Collaborative Workspace', description: 'Invite friends to collaborate on video projects. Assign roles like Set Design, Casting, Score, or Director.', tip: 'Each collaborator can contribute assets that go through an approval workflow.' },
      { icon: Crown, title: 'VIP Access', description: 'VIP members get unlimited free access to all features including cinematic-tier videos, all aesthetic engines, and priority generation.', tip: 'VIP status can be granted by admins — check with platform owners for special access.' },
      { icon: BookOpen, title: 'Book Club', description: 'Join weekly community book challenges where everyone contributes chapters to a shared AI-generated story.', tip: 'Browse different genres and add your creative twist to collaborative stories.' },
    ] as GuideStep[],
  },
];

const ISSUE_CATEGORIES = [
  { id: 'bug', label: 'Bug / Error', emoji: '\ud83d\udc1b', icon: Bug },
  { id: 'feature', label: 'Feature Request', emoji: '\ud83d\udca1', icon: Lightbulb },
  { id: 'content', label: 'Content Issue', emoji: '\ud83d\udcc4', icon: FileText },
  { id: 'account', label: 'Account / Billing', emoji: '\ud83d\udc64', icon: UserIcon },
  { id: 'other', label: 'Other', emoji: '\ud83d\udcdd', icon: MessageSquare },
];

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  open: { label: 'Open', color: 'text-blue-400', bg: 'bg-blue-400/10 border-blue-400/20' },
  'in-progress': { label: 'In Progress', color: 'text-amber-400', bg: 'bg-amber-400/10 border-amber-400/20' },
  resolved: { label: 'Resolved', color: 'text-green-400', bg: 'bg-green-400/10 border-green-400/20' },
  closed: { label: 'Closed', color: 'text-platinum-500', bg: 'bg-white/5 border-white/10' },
};

export function HelpGuide() {
  const [isOpen, setIsOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState('getting-started');
  const [expandedStep, setExpandedStep] = useState<number | null>(null);
  const { pricing_page_enabled } = useSiteSettings();

  // Report form state
  const [showReportForm, setShowReportForm] = useState(false);
  const [reportTab, setReportTab] = useState<'new' | 'history'>('new');
  const [reportCategory, setReportCategory] = useState('bug');
  const [reportSubject, setReportSubject] = useState('');
  const [reportDescription, setReportDescription] = useState('');
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const [reportSuccess, setReportSuccess] = useState(false);
  const [reportError, setReportError] = useState('');
  const [screenshotFile, setScreenshotFile] = useState<File | null>(null);
  const [screenshotPreview, setScreenshotPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Past reports
  const [pastReports, setPastReports] = useState<PastReport[]>([]);
  const [reportsLoading, setReportsLoading] = useState(false);
  const [expandedReport, setExpandedReport] = useState<string | null>(null);

  const resetReportForm = () => {
    setReportCategory('bug');
    setReportSubject('');
    setReportDescription('');
    setReportError('');
    setReportSuccess(false);
    setScreenshotFile(null);
    setScreenshotPreview(null);
  };

  const fetchPastReports = useCallback(async () => {
    setReportsLoading(true);
    try {
      const res = await fetch('/api/issues');
      if (res.ok) {
        const data = await res.json();
        setPastReports(data);
      }
    } catch (e) {
      console.error('Failed to fetch reports:', e);
    } finally {
      setReportsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (showReportForm && reportTab === 'history') {
      fetchPastReports();
    }
  }, [showReportForm, reportTab, fetchPastReports]);

  const handleScreenshotSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setReportError('Screenshot must be under 5MB');
      return;
    }
    setScreenshotFile(file);
    const reader = new FileReader();
    reader.onload = (ev) => setScreenshotPreview(ev.target?.result as string);
    reader.readAsDataURL(file);
    setReportError('');
  };

  const uploadScreenshot = async (file: File): Promise<string | null> => {
    try {
      // Get presigned URL
      const presignedRes = await fetch('/api/upload/presigned', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: `issue-screenshot-${Date.now()}.${file.name.split('.').pop() || 'png'}`,
          contentType: file.type,
          isPublic: false,
        }),
      });
      if (!presignedRes.ok) return null;
      const { uploadUrl, cloud_storage_path } = await presignedRes.json();

      // Check if content-disposition is in signed headers
      const urlObj = new URL(uploadUrl);
      const signedHeaders = urlObj.searchParams.get('X-Amz-SignedHeaders') || '';
      const headers: Record<string, string> = { 'Content-Type': file.type };
      if (signedHeaders.includes('content-disposition')) {
        headers['Content-Disposition'] = 'attachment';
      }

      // Upload directly to S3
      const uploadRes = await fetch(uploadUrl, {
        method: 'PUT',
        headers,
        body: file,
      });
      if (!uploadRes.ok) return null;

      return cloud_storage_path;
    } catch {
      return null;
    }
  };

  const getBrowserInfo = (): string => {
    if (typeof window === 'undefined') return '';
    const info = {
      userAgent: navigator.userAgent,
      screen: `${window.screen.width}x${window.screen.height}`,
      viewport: `${window.innerWidth}x${window.innerHeight}`,
      language: navigator.language,
      platform: navigator.platform,
    };
    return JSON.stringify(info);
  };

  const handleSubmitReport = async () => {
    if (!reportSubject.trim() || !reportDescription.trim()) {
      setReportError('Please fill in both subject and description.');
      return;
    }
    setReportSubmitting(true);
    setReportError('');
    try {
      // Upload screenshot if provided
      let screenshotPath: string | null = null;
      if (screenshotFile) {
        screenshotPath = await uploadScreenshot(screenshotFile);
      }

      const pageUrl = typeof window !== 'undefined' ? window.location.href : '';
      const browserInfo = getBrowserInfo();

      const res = await fetch('/api/issues', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: reportCategory,
          subject: reportSubject.trim(),
          description: reportDescription.trim(),
          pageUrl,
          screenshotPath,
          browserInfo,
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to submit');
      }
      setReportSuccess(true);
      setTimeout(() => {
        setShowReportForm(false);
        resetReportForm();
      }, 2500);
    } catch (err) {
      setReportError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setReportSubmitting(false);
    }
  };

  const category = guideCategories.find(c => c.id === activeCategory)!;

  const formatDate = (d: string) => {
    try {
      return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    } catch {
      return d;
    }
  };

  return (
    <>
      {/* Floating help button */}
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 z-50 w-12 h-12 rounded-full bg-gradient-to-br from-gold-400 to-gold-600 text-black shadow-lg shadow-gold-400/20 hover:shadow-gold-400/40 hover:scale-110 transition-all flex items-center justify-center group"
        aria-label="Help & Guide"
      >
        <HelpCircle className="w-6 h-6 group-hover:rotate-12 transition-transform" />
      </button>

      {/* Help panel */}
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOpen(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50"
            />
            
            {/* Panel */}
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className="fixed top-0 right-0 bottom-0 w-full max-w-md z-50 bg-[#0f0f0f] border-l border-white/10 shadow-2xl overflow-y-auto"
            >
              {/* Header */}
              <div className="sticky top-0 z-10 bg-[#0f0f0f]/95 backdrop-blur-xl border-b border-white/5 p-5">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 relative">
                      <Image src="/hummingbird-logo.png" alt="" fill className="object-contain" sizes="32px" />
                    </div>
                    <div>
                      <h3 className="text-white font-semibold text-lg font-formal">How to Use</h3>
                      <p className="text-platinum-500 text-xs">Your guide to Semona&apos;s Dreams</p>
                    </div>
                  </div>
                  <button onClick={() => setIsOpen(false)} className="text-platinum-400 hover:text-white transition p-2 rounded-lg hover:bg-white/5">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Category tabs */}
                <div className="flex gap-2">
                  {guideCategories.map(cat => (
                    <button
                      key={cat.id}
                      onClick={() => { setActiveCategory(cat.id); setExpandedStep(null); }}
                      className={`flex-1 px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                        activeCategory === cat.id
                          ? 'bg-gold-400/10 text-gold-400 border border-gold-400/20'
                          : 'text-platinum-400 hover:text-white hover:bg-white/5 border border-transparent'
                      }`}
                    >
                      <span className="block text-base mb-0.5">{cat.emoji}</span>
                      {cat.title}
                    </button>
                  ))}
                </div>
              </div>

              {/* Steps */}
              <div className="p-5 space-y-3">
                {category.steps.map((step, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className="rounded-xl border border-white/5 overflow-hidden"
                  >
                    <button
                      onClick={() => setExpandedStep(expandedStep === i ? null : i)}
                      className="w-full flex items-center gap-4 p-4 hover:bg-white/5 transition-all text-left"
                    >
                      <div className="w-10 h-10 rounded-lg bg-gold-400/10 flex items-center justify-center flex-shrink-0">
                        <step.icon className="w-5 h-5 text-gold-400" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-platinum-500 text-xs font-medium">Step {i + 1}</span>
                        </div>
                        <p className="text-white text-sm font-medium">{step.title}</p>
                      </div>
                      <ChevronRight className={`w-4 h-4 text-platinum-500 transition-transform ${expandedStep === i ? 'rotate-90' : ''}`} />
                    </button>
                    
                    <AnimatePresence>
                      {expandedStep === i && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="overflow-hidden"
                        >
                          <div className="px-4 pb-4 pt-0">
                            <p className="text-platinum-400 text-sm leading-relaxed mb-3">{step.description}</p>
                            {step.tip && (
                              <div className="flex items-start gap-2 p-3 rounded-lg bg-gold-400/5 border border-gold-400/10">
                                <Sparkles className="w-4 h-4 text-gold-400 flex-shrink-0 mt-0.5" />
                                <p className="text-gold-300/80 text-xs leading-relaxed">{step.tip}</p>
                              </div>
                            )}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                ))}
              </div>

              {/* Quick links */}
              <div className="p-5 border-t border-white/5">
                <p className="text-platinum-500 text-xs uppercase tracking-wider mb-3 font-medium">Quick Links</p>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { label: 'Dashboard', href: '/dashboard' },
                    { label: 'My Books', href: '/books' },
                    { label: 'Create', href: '/create' },
                    { label: 'Director Studio', href: '/director' },
                    { label: 'What If', href: '/what-if' },
                    ...(pricing_page_enabled ? [{ label: 'Pricing', href: '/pricing' }] : []),
                  ].map(link => (
                    <a
                      key={link.href}
                      href={link.href}
                      onClick={() => setIsOpen(false)}
                      className="px-3 py-2 rounded-lg text-xs text-platinum-400 hover:text-white hover:bg-white/5 transition-all border border-white/5"
                    >
                      {link.label}
                    </a>
                  ))}
                </div>
              </div>

              {/* ═══ Report Issue Section ═══ */}
              <div className="p-5 border-t border-white/5">
                <AnimatePresence mode="wait">
                  {!showReportForm ? (
                    <motion.button
                      key="report-btn"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      onClick={() => { setShowReportForm(true); resetReportForm(); setReportTab('new'); }}
                      className="w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-red-500/10 hover:bg-red-500/15 border border-red-500/20 hover:border-red-500/30 transition-all group"
                    >
                      <AlertTriangle className="w-5 h-5 text-red-400 group-hover:text-red-300" />
                      <div className="text-left flex-1">
                        <p className="text-sm font-medium text-red-300">Report an Issue</p>
                        <p className="text-xs text-platinum-500">Let us know if something isn&apos;t working</p>
                      </div>
                      <ChevronRight className="w-4 h-4 text-platinum-500" />
                    </motion.button>
                  ) : (
                    <motion.div
                      key="report-form"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="space-y-4"
                    >
                      {/* Report header with tabs */}
                      <div className="flex items-center justify-between">
                        <h4 className="text-white font-semibold text-sm flex items-center gap-2">
                          <AlertTriangle className="w-4 h-4 text-red-400" />
                          Issue Reporter
                        </h4>
                        <button
                          onClick={() => { setShowReportForm(false); resetReportForm(); }}
                          className="text-platinum-500 hover:text-white p-1 rounded transition"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      {/* New / History tabs */}
                      <div className="flex gap-1 bg-white/5 rounded-lg p-1">
                        <button
                          onClick={() => setReportTab('new')}
                          className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                            reportTab === 'new'
                              ? 'bg-red-500/15 text-red-300 shadow-sm'
                              : 'text-platinum-400 hover:text-white'
                          }`}
                        >
                          <Send className="w-3 h-3" />
                          New Report
                        </button>
                        <button
                          onClick={() => setReportTab('history')}
                          className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                            reportTab === 'history'
                              ? 'bg-gold-400/15 text-gold-300 shadow-sm'
                              : 'text-platinum-400 hover:text-white'
                          }`}
                        >
                          <History className="w-3 h-3" />
                          My Reports
                          {pastReports.filter(r => r.status === 'resolved').length > 0 && (
                            <span className="w-4 h-4 rounded-full bg-green-500/20 text-green-400 text-[10px] flex items-center justify-center">
                              {pastReports.filter(r => r.status === 'resolved').length}
                            </span>
                          )}
                        </button>
                      </div>

                      {/* ── New Report Tab ── */}
                      {reportTab === 'new' && (
                        <>
                          {reportSuccess ? (
                            <motion.div
                              initial={{ scale: 0.95, opacity: 0 }}
                              animate={{ scale: 1, opacity: 1 }}
                              className="text-center py-6"
                            >
                              <CheckCircle className="w-12 h-12 text-green-400 mx-auto mb-3" />
                              <p className="text-white font-medium">Report Submitted!</p>
                              <p className="text-platinum-400 text-xs mt-1">We&apos;ll look into this as soon as possible.</p>
                            </motion.div>
                          ) : (
                            <>
                              {/* Category */}
                              <div>
                                <label className="text-platinum-400 text-xs block mb-1.5">Category</label>
                                <div className="flex flex-wrap gap-1.5">
                                  {ISSUE_CATEGORIES.map(cat => (
                                    <button
                                      key={cat.id}
                                      onClick={() => setReportCategory(cat.id)}
                                      className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs transition-all ${
                                        reportCategory === cat.id
                                          ? 'bg-gold-400/15 text-gold-400 border border-gold-400/30'
                                          : 'bg-white/5 text-platinum-400 border border-white/5 hover:bg-white/10'
                                      }`}
                                    >
                                      <cat.icon className="w-3 h-3" />
                                      {cat.label}
                                    </button>
                                  ))}
                                </div>
                              </div>

                              {/* Subject */}
                              <div>
                                <label className="text-platinum-400 text-xs block mb-1.5">Subject</label>
                                <input
                                  type="text"
                                  value={reportSubject}
                                  onChange={e => setReportSubject(e.target.value)}
                                  placeholder="Brief summary of the issue..."
                                  maxLength={200}
                                  className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-white text-sm placeholder:text-platinum-600 focus:outline-none focus:border-gold-400/40 transition"
                                />
                              </div>

                              {/* Description */}
                              <div>
                                <label className="text-platinum-400 text-xs block mb-1.5">Description</label>
                                <textarea
                                  value={reportDescription}
                                  onChange={e => setReportDescription(e.target.value)}
                                  placeholder="Describe what happened, what you expected, and any steps to reproduce..."
                                  maxLength={5000}
                                  rows={4}
                                  className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-white text-sm placeholder:text-platinum-600 focus:outline-none focus:border-gold-400/40 transition resize-none"
                                />
                              </div>

                              {/* Screenshot attachment */}
                              <div>
                                <label className="text-platinum-400 text-xs block mb-1.5">Screenshot (optional)</label>
                                {screenshotPreview ? (
                                  <div className="relative rounded-lg overflow-hidden border border-white/10">
                                    <div className="relative w-full" style={{ aspectRatio: '16/9' }}>
                                      <Image
                                        src={screenshotPreview}
                                        alt="Screenshot preview"
                                        fill
                                        className="object-cover"
                                        sizes="400px"
                                      />
                                    </div>
                                    <button
                                      onClick={() => { setScreenshotFile(null); setScreenshotPreview(null); }}
                                      className="absolute top-2 right-2 w-6 h-6 rounded-full bg-black/70 flex items-center justify-center hover:bg-red-500/80 transition"
                                    >
                                      <X className="w-3 h-3 text-white" />
                                    </button>
                                    <div className="absolute bottom-0 left-0 right-0 bg-black/60 px-2 py-1">
                                      <p className="text-platinum-300 text-[10px] truncate flex items-center gap-1">
                                        <Paperclip className="w-2.5 h-2.5" />
                                        {screenshotFile?.name}
                                      </p>
                                    </div>
                                  </div>
                                ) : (
                                  <button
                                    onClick={() => fileInputRef.current?.click()}
                                    className="w-full flex items-center gap-2 px-3 py-2.5 rounded-lg border border-dashed border-white/15 hover:border-gold-400/30 bg-white/[0.02] hover:bg-white/5 transition-all text-left"
                                  >
                                    <Camera className="w-4 h-4 text-platinum-500" />
                                    <span className="text-platinum-500 text-xs">Attach a screenshot to help us understand the issue</span>
                                  </button>
                                )}
                                <input
                                  ref={fileInputRef}
                                  type="file"
                                  accept="image/*"
                                  onChange={handleScreenshotSelect}
                                  className="hidden"
                                />
                              </div>

                              {/* Auto-captured context info */}
                              <div className="flex items-center gap-2 text-[10px] text-platinum-600">
                                <ExternalLink className="w-3 h-3" />
                                <span>Page URL &amp; browser info will be automatically included</span>
                              </div>

                              {reportError && (
                                <p className="text-red-400 text-xs">{reportError}</p>
                              )}

                              <button
                                onClick={handleSubmitReport}
                                disabled={reportSubmitting}
                                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-gold-500 to-gold-400 text-black font-semibold text-sm hover:from-gold-400 hover:to-gold-300 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                              >
                                {reportSubmitting ? (
                                  <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                  <Send className="w-4 h-4" />
                                )}
                                {reportSubmitting ? 'Submitting...' : 'Submit Report'}
                              </button>
                            </>
                          )}
                        </>
                      )}

                      {/* ── History Tab ── */}
                      {reportTab === 'history' && (
                        <div className="space-y-2">
                          {reportsLoading ? (
                            <div className="flex items-center justify-center py-8">
                              <Loader2 className="w-5 h-5 text-gold-400 animate-spin" />
                            </div>
                          ) : pastReports.length === 0 ? (
                            <div className="text-center py-8">
                              <MessageSquare className="w-8 h-8 text-platinum-600 mx-auto mb-2" />
                              <p className="text-platinum-500 text-sm">No reports yet</p>
                              <p className="text-platinum-600 text-xs mt-1">Your submitted reports will appear here</p>
                            </div>
                          ) : (
                            pastReports.map(report => {
                              const statusCfg = STATUS_CONFIG[report.status] || STATUS_CONFIG.open;
                              const catInfo = ISSUE_CATEGORIES.find(c => c.id === report.category);
                              const isExpanded = expandedReport === report.id;
                              return (
                                <motion.div
                                  key={report.id}
                                  initial={{ opacity: 0, y: 5 }}
                                  animate={{ opacity: 1, y: 0 }}
                                  className="rounded-lg border border-white/5 overflow-hidden"
                                >
                                  <button
                                    onClick={() => setExpandedReport(isExpanded ? null : report.id)}
                                    className="w-full flex items-start gap-3 p-3 hover:bg-white/[0.03] transition text-left"
                                  >
                                    <div className="mt-0.5">
                                      {catInfo ? <catInfo.icon className="w-4 h-4 text-platinum-500" /> : <Bug className="w-4 h-4 text-platinum-500" />}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                      <p className="text-white text-xs font-medium truncate">{report.subject}</p>
                                      <div className="flex items-center gap-2 mt-1">
                                        <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium border ${statusCfg.bg} ${statusCfg.color}`}>
                                          {statusCfg.label}
                                        </span>
                                        <span className="text-platinum-600 text-[10px] flex items-center gap-1">
                                          <Clock className="w-2.5 h-2.5" />
                                          {formatDate(report.createdAt)}
                                        </span>
                                      </div>
                                    </div>
                                    <ChevronRight className={`w-3 h-3 text-platinum-600 mt-1 transition-transform ${isExpanded ? 'rotate-90' : ''}`} />
                                  </button>
                                  <AnimatePresence>
                                    {isExpanded && (
                                      <motion.div
                                        initial={{ height: 0, opacity: 0 }}
                                        animate={{ height: 'auto', opacity: 1 }}
                                        exit={{ height: 0, opacity: 0 }}
                                        className="overflow-hidden"
                                      >
                                        <div className="px-3 pb-3 space-y-2">
                                          <p className="text-platinum-400 text-xs leading-relaxed whitespace-pre-wrap">{report.description}</p>
                                          {report.adminNotes && (
                                            <div className="p-2 rounded-md bg-gold-400/5 border border-gold-400/10">
                                              <p className="text-[10px] text-gold-400 font-medium mb-0.5">Admin Response:</p>
                                              <p className="text-platinum-300 text-xs">{report.adminNotes}</p>
                                            </div>
                                          )}
                                        </div>
                                      </motion.div>
                                    )}
                                  </AnimatePresence>
                                </motion.div>
                              );
                            })
                          )}
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
