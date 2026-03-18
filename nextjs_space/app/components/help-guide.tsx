"use client";
import { useState } from 'react';
import { HelpCircle, X, BookOpen, Film, Sparkles, Upload, Mic, Users, GitBranch, Layers, Crown, ChevronRight, Palette, Bell, AlertTriangle, Send, CheckCircle, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Image from 'next/image';

interface GuideStep {
  icon: React.ElementType;
  title: string;
  description: string;
  tip?: string;
}

const guideCategories = [
  {
    id: 'getting-started',
    title: 'Getting Started',
    emoji: '🚀',
    steps: [
      { icon: Upload, title: 'Upload Your Book', description: 'Go to "My Books" and upload a PDF, TXT, or EPUB file. Our AI automatically extracts text and detects chapters for you.', tip: 'Supported formats: PDF, TXT, EPUB. Larger books with clear chapter headings work best.' },
      { icon: BookOpen, title: 'Select a Chapter', description: 'Click on any uploaded book to see its chapters. Choose the chapter you want to turn into a cinematic video.', tip: 'Start with a visually rich chapter — action scenes and descriptive passages create the most stunning videos.' },
      { icon: Sparkles, title: 'Create a Project', description: 'Click "Create Video" on your chapter. Choose your voice style, aesthetic engine (visual theme), and language preferences.', tip: 'The "Cinematic" tier produces higher quality 1080p videos with Ken Burns motion effects.' },
      { icon: Film, title: 'Generate & Watch', description: 'Hit Generate and watch as AI analyzes scenes, creates illustrations, adds narration, and assembles your cinematic video.', tip: 'Generation takes 2-5 minutes per chapter. You can track progress in real-time.' },
    ] as GuideStep[],
  },
  {
    id: 'features',
    title: 'Key Features',
    emoji: '✨',
    steps: [
      { icon: Palette, title: 'Aesthetic Engines', description: 'Choose from 10+ visual themes like Vintage Noir, Cyberpunk, Watercolor Dreams, or Hand-Drawn Sketch to style your entire video.', tip: 'Each engine has a unique color palette and art style that transforms every scene.' },
      { icon: Mic, title: 'Multi-Language Narration', description: 'Pick from 40+ languages and 80+ voice options. The system auto-detects your book\'s language and suggests matching voices.', tip: 'Try different voice styles: dramatic for thrillers, warm for romance, neutral for non-fiction.' },
      { icon: GitBranch, title: '"What If" Branching', description: 'Explore alternate storylines! AI identifies key plot points and lets you create "What If" branches with completely different outcomes.', tip: 'Each branch generates its own unique video — great for sharing alternate endings with friends.' },
      { icon: Users, title: 'Face Casting', description: 'Upload a photo of who you want as a character. AI analyzes the face and maintains that look consistently across all scenes.', tip: 'Clear, well-lit face photos work best. The AI will describe and lock in facial features.' },
    ] as GuideStep[],
  },
  {
    id: 'social',
    title: 'Community & Social',
    emoji: '👥',
    steps: [
      { icon: Bell, title: 'Subscribe to Authors', description: 'Follow your favorite authors and get notified when they upload new books or release chapter drops.', tip: 'Subscribers get early access to chapter drops before they go public!' },
      { icon: Layers, title: 'Collaborative Workspace', description: 'Invite friends to collaborate on video projects. Assign roles like Set Design, Casting, Score, or Director.', tip: 'Each collaborator can contribute assets that go through an approval workflow.' },
      { icon: Crown, title: 'VIP Access', description: 'VIP members get unlimited free access to all features including cinematic-tier videos, all aesthetic engines, and priority generation.', tip: 'VIP status can be granted by admins — check with platform owners for special access.' },
      { icon: BookOpen, title: 'Book Club', description: 'Join weekly community book challenges where everyone contributes chapters to a shared AI-generated story.', tip: 'Browse different genres and add your creative twist to collaborative stories.' },
    ] as GuideStep[],
  },
];

const ISSUE_CATEGORIES = [
  { id: 'bug', label: 'Bug / Error', emoji: '🐛' },
  { id: 'feature', label: 'Feature Request', emoji: '💡' },
  { id: 'content', label: 'Content Issue', emoji: '📄' },
  { id: 'account', label: 'Account / Billing', emoji: '👤' },
  { id: 'other', label: 'Other', emoji: '📝' },
];

export function HelpGuide() {
  const [isOpen, setIsOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState('getting-started');
  const [expandedStep, setExpandedStep] = useState<number | null>(null);
  const [showReportForm, setShowReportForm] = useState(false);
  const [reportCategory, setReportCategory] = useState('bug');
  const [reportSubject, setReportSubject] = useState('');
  const [reportDescription, setReportDescription] = useState('');
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const [reportSuccess, setReportSuccess] = useState(false);
  const [reportError, setReportError] = useState('');

  const resetReportForm = () => {
    setReportCategory('bug');
    setReportSubject('');
    setReportDescription('');
    setReportError('');
    setReportSuccess(false);
  };

  const handleSubmitReport = async () => {
    if (!reportSubject.trim() || !reportDescription.trim()) {
      setReportError('Please fill in both subject and description.');
      return;
    }
    setReportSubmitting(true);
    setReportError('');
    try {
      const pageUrl = typeof window !== 'undefined' ? window.location.href : '';
      const res = await fetch('/api/issues', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: reportCategory,
          subject: reportSubject.trim(),
          description: reportDescription.trim(),
          pageUrl,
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
                    { label: 'Pricing', href: '/pricing' },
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

              {/* Report Issue Section */}
              <div className="p-5 border-t border-white/5">
                <AnimatePresence mode="wait">
                  {!showReportForm ? (
                    <motion.button
                      key="report-btn"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      onClick={() => { setShowReportForm(true); resetReportForm(); }}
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
                      <div className="flex items-center justify-between">
                        <h4 className="text-white font-semibold text-sm flex items-center gap-2">
                          <AlertTriangle className="w-4 h-4 text-red-400" />
                          Report an Issue
                        </h4>
                        <button
                          onClick={() => { setShowReportForm(false); resetReportForm(); }}
                          className="text-platinum-500 hover:text-white p-1 rounded transition"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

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
                                  className={`px-2.5 py-1.5 rounded-lg text-xs transition-all ${
                                    reportCategory === cat.id
                                      ? 'bg-gold-400/15 text-gold-400 border border-gold-400/30'
                                      : 'bg-white/5 text-platinum-400 border border-white/5 hover:bg-white/10'
                                  }`}
                                >
                                  {cat.emoji} {cat.label}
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
