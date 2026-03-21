"use client";
import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { ArrowRight, Check, X, Minus, Crown, Sparkles, Star, BookOpen } from 'lucide-react';
import { CloudBackground } from '../components/cloud-background';
import { HummingbirdBackground } from '../components/hummingbird-bg';

interface Competitor {
  name: string;
  tagline: string;
  focus: string;
  pricing: string;
  pricingDetail: string;
  bestFor: string;
  authorEarnings: string;
  freeTrial: string;
  outputType: string;
  resolution: string;
  speed: string;
  characterControl: string;
  visualStyles: string;
  cameraMotion: string;
  voiceNarration: string;
  contentOwnership: string;
  commercialRights: string;
  isUs: boolean;
}

const competitors: Competitor[] = [
  {
    name: "Semona's Dreams",
    tagline: 'AI-powered book-to-cinematic-video platform for authors',
    focus: 'Chapter-level cinematic videos + Full Movie Mode (Studio tier)',
    pricing: '$9.99\u2013$49.99/mo',
    pricingDetail: 'Flat monthly subscription. Storyteller $9.99, Visionary $24.99, Studio $49.99. Annual plans save up to $120/year. Full Movie Mode: chapters use monthly quota + 100-credit assembly fee.',
    bestFor: 'Authors, faith-based creators, book marketing, social media, ministry content, devotionals, full-length adaptations',
    authorEarnings: '50% revenue share on reader-created videos',
    freeTrial: 'First month free for authors (Storyteller tier)',
    outputType: 'Cinematic chapter videos (3\u201320 scenes per chapter) + Full Movie assembly (Studio)',
    resolution: '1080p HD (Studio: 4K)',
    speed: '3\u20138 minutes per chapter video',
    characterControl: 'Director Suite: face, hair, body, skin tone, outfits, face casting with reference photos, character locking',
    visualStyles: '10+ aesthetics (cinematic, watercolor, anime, gothic, vintage, fantasy, storybook, etc.)',
    cameraMotion: 'Ken Burns motion (all tiers) + Luma AI true motion video (Studio)',
    voiceNarration: '6 voice styles (dramatic, warm, mysterious, epic, gentle, noir) + adjustable pacing',
    contentOwnership: 'Full ownership \u2014 you own everything you create',
    commercialRights: 'Visionary and Studio tiers',
    isUs: true,
  },
  {
    name: 'Creatorwood',
    tagline: 'AI-powered full-length movie maker for authors',
    focus: 'Full-length AI movies and shows (90+ minutes)',
    pricing: 'Pay-per-use ($20/min video)',
    pricingDetail: 'Coin-based system. Script: $1/1K words. Storyboard: $1/1K words. Characters: $0.10 each. Start frames: $0.20/shot. Video: $20/min. A 90-min film costs ~$1,100\u2013$2,000+.',
    bestFor: 'Indie filmmakers, authors wanting full-length movie adaptations',
    authorEarnings: '80% revenue on their streaming platform',
    freeTrial: 'No free tier',
    outputType: 'Full-length movies and shows',
    resolution: 'HD (varies by generation)',
    speed: 'Hours to days for a full film',
    characterControl: 'AI-generated characters with editing, voice cloning, script-driven settings',
    visualStyles: 'Photorealistic, cartoon, anime (selected at upload)',
    cameraMotion: 'AI-generated camera direction from script analysis',
    voiceNarration: 'AI character voices with dialogue, music, and sound effects',
    contentOwnership: '100% creator ownership',
    commercialRights: 'Yes \u2014 all plans',
    isUs: false,
  },
  {
    name: 'LTX Studio',
    tagline: 'AI filmmaking platform by Lightricks',
    focus: 'Script-to-screen video production for agencies and filmmakers',
    pricing: '$15\u2013$125/mo',
    pricingDetail: 'Credit-based tiers. Free: 800 credits. Lite $15/mo: 8K credits. Standard $35/mo: 28K credits. Pro $125/mo: 110K credits. Enterprise: custom.',
    bestFor: 'Advertising agencies, creative studios, professional filmmakers',
    authorEarnings: 'None \u2014 not an author platform',
    freeTrial: 'Free tier with 800 one-time credits (personal use only)',
    outputType: 'Short-form video clips and storyboards',
    resolution: 'Up to 4K at 50fps',
    speed: 'Minutes per clip (3\u201320 sec per shot)',
    characterControl: 'Character profiles with consistency across scenes (age, ethnicity, hairstyle, wardrobe)',
    visualStyles: 'Multiple AI models (LTX-2.3, Veo, Kling) with style presets',
    cameraMotion: 'Advanced keyframe camera controls (crane, orbit, tracking)',
    voiceNarration: 'SFX and soundtrack generation, voice-over support',
    contentOwnership: 'Commercial use requires Standard+ plan',
    commercialRights: 'Standard plan and above',
    isUs: false,
  },
  {
    name: 'Story.com',
    tagline: 'AI movie maker with Instamovies and storybooks',
    focus: 'Instant AI films from scripts + illustrated storybooks',
    pricing: 'Pay-per-use credits',
    pricingDetail: 'Credit-based. $10 for 1,000 credits. $20 for 2,000 credits. $50 for 5,000 credits. Credits never expire.',
    bestFor: 'Social media creators, storybook publishers, quick video content',
    authorEarnings: 'None \u2014 not an author revenue platform',
    freeTrial: 'Limited free credits on signup',
    outputType: 'Short films (Instamovies), illustrated storybooks, storyboards',
    resolution: '1080p',
    speed: 'Minutes per short film',
    characterControl: 'Consistent characters within projects via AI models',
    visualStyles: 'Multiple genres and visual styles available',
    cameraMotion: 'AI-driven cinematography via Movie Agent',
    voiceNarration: 'AI-generated audio with dialogue and ambient sound',
    contentOwnership: 'Creator retains rights',
    commercialRights: 'Yes with paid credits',
    isUs: false,
  },
  {
    name: 'Lore Machine',
    tagline: 'Story visualization \u2014 text to graphic novels and multimedia',
    focus: 'Text-to-illustration and graphic novel creation',
    pricing: '$10\u2013$160/mo',
    pricingDetail: 'Standard: $10/mo (100K words, 80 images). Enterprise: $160/mo (2.24M words, 1,792 images).',
    bestFor: 'Authors wanting illustrated graphic novels, storyboards, visual adaptations',
    authorEarnings: 'None',
    freeTrial: 'Limited free tier',
    outputType: 'Illustrated graphics, graphic novels, storyboards (not video)',
    resolution: 'High-resolution images',
    speed: 'Minutes per illustration set',
    characterControl: 'Style consistency across illustration series',
    visualStyles: 'Manga, watercolor, pulp, and custom styles',
    cameraMotion: 'N/A \u2014 static illustrations, not video',
    voiceNarration: 'N/A \u2014 no audio/video output',
    contentOwnership: 'Creator retains rights',
    commercialRights: 'Yes on paid plans',
    isUs: false,
  },
  {
    name: 'Runway',
    tagline: 'Professional AI video generation and editing suite',
    focus: 'General-purpose AI video creation for filmmakers and VFX',
    pricing: '$15\u2013$95/mo',
    pricingDetail: 'Free plan with limited credits. Standard $15/mo. Pro $35/mo. Unlimited $95/mo.',
    bestFor: 'Filmmakers, VFX artists, marketing teams, advanced video editors',
    authorEarnings: 'None \u2014 not an author platform',
    freeTrial: 'Free plan with limited generations',
    outputType: 'Short video clips (5\u201310 sec), video editing, VFX',
    resolution: 'Up to 4K',
    speed: 'Seconds to minutes per clip',
    characterControl: 'Limited \u2014 prompt-based, no character profiles',
    visualStyles: 'AI model-driven (Gen-4.5), custom training available',
    cameraMotion: 'Precise camera controls (pan, tilt, zoom), Multi-Motion Brush',
    voiceNarration: 'No built-in narration \u2014 video-only tool',
    contentOwnership: 'User retains rights to generated content',
    commercialRights: 'Paid plans',
    isUs: false,
  },
];

const comparisonFields: { key: keyof Competitor; label: string }[] = [
  { key: 'focus', label: 'Primary Focus' },
  { key: 'pricing', label: 'Pricing' },
  { key: 'pricingDetail', label: 'Pricing Details' },
  { key: 'bestFor', label: 'Best For' },
  { key: 'authorEarnings', label: 'Author Earnings' },
  { key: 'freeTrial', label: 'Free Trial' },
  { key: 'outputType', label: 'Output Type' },
  { key: 'resolution', label: 'Resolution' },
  { key: 'speed', label: 'Speed' },
  { key: 'characterControl', label: 'Character Control' },
  { key: 'visualStyles', label: 'Visual Styles' },
  { key: 'cameraMotion', label: 'Camera Motion' },
  { key: 'voiceNarration', label: 'Voice & Narration' },
  { key: 'contentOwnership', label: 'Content Ownership' },
  { key: 'commercialRights', label: 'Commercial Rights' },
];

export function CompareContent() {
  const [selectedCompetitor, setSelectedCompetitor] = useState(1); // default to Creatorwood
  const us = competitors[0];
  const them = competitors[selectedCompetitor];

  return (
    <div className="min-h-screen bg-[#0a0a0a] relative overflow-hidden">
      <CloudBackground />
      <HummingbirdBackground variant="dark" />
      <div className="relative z-10">
        {/* Header */}
        <header className="sticky top-0 z-50 bg-[#0a0a0a]/90 backdrop-blur-xl border-b border-white/5">
          <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="w-9 h-9 relative flex-shrink-0">
                <Image src="/hummingbird-logo.png" alt="Semona's Dreams hummingbird logo" fill className="object-contain drop-shadow-[0_0_6px_rgba(212,175,55,0.4)]" sizes="36px" />
              </div>
              <span className="text-xl font-semibold text-white tracking-wide font-formal">Semona&apos;s Dreams</span>
            </Link>
            <div className="flex items-center gap-4">
              <Link href="/faq" className="text-sm font-formal font-medium text-platinum-400 hover:text-white transition-colors">FAQ</Link>
              <Link href="/pricing" className="text-sm font-formal font-medium text-platinum-400 hover:text-white transition-colors">Pricing</Link>
              <Link href="/for-authors" className="text-sm font-formal font-medium text-[#D4AF37] hover:text-[#E8CC5A] transition-colors">For Authors</Link>
              <Link href="/signup" className="px-5 py-2 rounded-lg text-sm font-formal font-medium border border-white/20 text-white hover:bg-white hover:text-black transition-all">Get Started</Link>
            </div>
          </div>
        </header>

        {/* Hero */}
        <section className="pt-16 pb-10 px-4">
          <div className="max-w-4xl mx-auto text-center">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
              <span className="inline-block px-4 py-1.5 rounded-full text-xs font-medium bg-[#D4AF37]/10 text-[#D4AF37] border border-[#D4AF37]/20 mb-6">
                \u2696\ufe0f Side-by-Side Comparison
              </span>
              <h1 className="text-4xl md:text-5xl font-formal font-bold text-white mb-4 leading-tight">
                How We <span className="gradient-text">Compare</span>
              </h1>
              <p className="text-lg text-[#E5E4E2]/60 max-w-2xl mx-auto">
                We respect every platform in this space. Here\u2019s an honest, side-by-side look at what makes Semona&apos;s Dreams different.
              </p>
            </motion.div>
          </div>
        </section>

        {/* Competitor Selector */}
        <div className="max-w-5xl mx-auto px-4 mb-8">
          <div className="flex flex-wrap justify-center gap-2">
            {competitors.slice(1).map((comp, idx) => (
              <button
                key={comp.name}
                onClick={() => setSelectedCompetitor(idx + 1)}
                className={`px-4 py-2.5 rounded-xl text-sm font-formal font-medium transition-all ${
                  selectedCompetitor === idx + 1
                    ? 'bg-white/10 text-white border border-white/20'
                    : 'bg-white/[0.02] text-platinum-400 border border-white/[0.06] hover:border-white/15 hover:text-white'
                }`}
              >
                {comp.name}
              </button>
            ))}
          </div>
        </div>

        {/* Side-by-Side Comparison */}
        <div className="max-w-5xl mx-auto px-4 pb-8">
          <motion.div
            key={selectedCompetitor}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            {/* Header Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              {/* Us */}
              <div className="bg-gradient-to-br from-[#D4AF37]/10 to-[#D4AF37]/[0.02] border border-[#D4AF37]/30 rounded-2xl p-6">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 relative flex-shrink-0">
                    <Image src="/hummingbird-logo.png" alt="Semona's Dreams" fill className="object-contain" sizes="40px" />
                  </div>
                  <div>
                    <h3 className="text-lg font-formal font-bold text-white flex items-center gap-2">
                      {us.name} <Crown className="w-4 h-4 text-[#D4AF37]" />
                    </h3>
                    <p className="text-xs text-[#D4AF37]/70">{us.tagline}</p>
                  </div>
                </div>
              </div>
              {/* Them */}
              <div className="bg-white/[0.02] border border-white/[0.08] rounded-2xl p-6">
                <div>
                  <h3 className="text-lg font-formal font-bold text-white mb-1">{them.name}</h3>
                  <p className="text-xs text-platinum-500">{them.tagline}</p>
                </div>
              </div>
            </div>

            {/* Comparison Rows */}
            <div className="space-y-2">
              {comparisonFields.map((field) => (
                <div key={field.key} className="grid grid-cols-1 md:grid-cols-[200px_1fr_1fr] gap-0 md:gap-4 bg-white/[0.01] border border-white/[0.04] rounded-xl overflow-hidden">
                  {/* Label */}
                  <div className="px-5 py-3 md:py-4 bg-white/[0.02] flex items-center">
                    <span className="text-xs font-formal font-semibold text-platinum-400 uppercase tracking-wider">{field.label}</span>
                  </div>
                  {/* Us */}
                  <div className="px-5 py-3 md:py-4 border-l border-[#D4AF37]/10 bg-[#D4AF37]/[0.02]">
                    <p className="text-sm text-platinum-200 leading-relaxed font-formal">{String(us[field.key])}</p>
                  </div>
                  {/* Them */}
                  <div className="px-5 py-3 md:py-4 border-l border-white/[0.04]">
                    <p className="text-sm text-platinum-400 leading-relaxed font-formal">{String(them[field.key])}</p>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        </div>

        {/* Summary Cards */}
        <div className="max-w-5xl mx-auto px-4 pb-8">
          <h2 className="text-2xl font-formal font-bold text-white text-center mb-6">Why Authors Choose Semona&apos;s Dreams</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              { icon: BookOpen, title: 'Built for Authors', desc: 'Purpose-built for writers and storytellers \u2014 not video editors or VFX artists. Upload your book and go.' },
              { icon: Sparkles, title: 'Free First Month', desc: 'Authors get a full month of Storyteller free when they upload their first book. No credit card needed.' },
              { icon: Star, title: '50% Revenue Share', desc: 'Earn passive income as readers create videos from your chapters. No other platform matches this for authors.' },
              { icon: Crown, title: 'Director Suite', desc: 'Deep character control with face casting, locking, visual style selection, and voice customization.' },
              { icon: Check, title: 'Flat Pricing', desc: 'Predictable monthly subscription instead of unpredictable per-minute or per-word costs.' },
              { icon: Sparkles, title: 'Ministry-Ready', desc: 'Perfect for faith-based content, sermon illustrations, devotionals, and shareable ministry clips.' },
            ].map((card, i) => {
              const Icon = card.icon;
              return (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.08 }}
                  className="bg-white/[0.02] border border-white/[0.06] rounded-xl p-5 hover:border-[#D4AF37]/20 transition-colors"
                >
                  <Icon className="w-5 h-5 text-[#D4AF37] mb-3" />
                  <h3 className="text-sm font-formal font-semibold text-white mb-1">{card.title}</h3>
                  <p className="text-xs text-platinum-500 leading-relaxed">{card.desc}</p>
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* CTA */}
        <div className="max-w-3xl mx-auto px-4 pb-20">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="bg-gradient-to-br from-[#D4AF37]/10 to-transparent border border-[#D4AF37]/20 rounded-2xl p-8 text-center"
          >
            <h3 className="text-2xl font-formal font-bold text-white mb-3">Ready to see it in action?</h3>
            <p className="text-platinum-400 mb-6 font-formal">Upload your first book and get a full month free. No credit card required.</p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link href="/faq" className="inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-white/20 text-white font-formal font-medium hover:bg-white/5 transition-all">
                Read the FAQ <ArrowRight className="w-4 h-4" />
              </Link>
              <Link href="/signup?role=author" className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#D4AF37] text-black font-formal font-semibold hover:bg-[#E8CC5A] transition-all">
                Start Free Author Trial <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
