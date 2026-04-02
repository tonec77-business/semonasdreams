"use client";
import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { ArrowRight, Check, X, Minus, Crown, Sparkles, Star, BookOpen, ChevronDown, ChevronUp } from 'lucide-react';
import { CloudBackground } from '../components/cloud-background';
import { HummingbirdBackground } from '../components/hummingbird-bg';

/* ───── Data ───── */

interface Platform {
  name: string;
  shortName: string;
  tagline: string;
  isUs: boolean;
}

const platforms: Platform[] = [
  { name: "Semona's Dreams", shortName: "Semona's", tagline: 'Book-to-cinematic-video for authors', isUs: true },
  { name: 'Creatorwood', shortName: 'Creatorwood', tagline: 'Full-length AI movie maker', isUs: false },
  { name: 'LTX Studio', shortName: 'LTX Studio', tagline: 'AI filmmaking by Lightricks', isUs: false },
  { name: 'Story.com', shortName: 'Story.com', tagline: 'Instamovies & storybooks', isUs: false },
  { name: 'Lore Machine', shortName: 'Lore Machine', tagline: 'Text-to-graphic-novels', isUs: false },
  { name: 'Runway', shortName: 'Runway', tagline: 'Pro AI video & VFX', isUs: false },
];

type CellValue = 'yes' | 'no' | 'partial' | 'na' | string;

interface FeatureRow {
  category: string;
  feature: string;
  tooltip?: string;
  values: CellValue[];
}

const featureRows: FeatureRow[] = [
  // --- Pricing & Access ---
  { category: 'Pricing & Access', feature: 'Pricing Model', values: [
    'Flat monthly ($12.99–$59.99)',
    'Pay-per-minute (~$20/min)',
    'Credit tiers ($15–$125/mo)',
    'Pay-per-use credits',
    '$10–$160/mo',
    '$15–$95/mo',
  ]},
  { category: 'Pricing & Access', feature: 'Free Trial for Authors', values: ['yes', 'no', 'partial', 'partial', 'partial', 'partial'] },
  { category: 'Pricing & Access', feature: 'Predictable Monthly Cost', values: ['yes', 'no', 'partial', 'no', 'yes', 'yes'] },
  // --- Content & Output ---
  { category: 'Content & Output', feature: 'Book-to-Video Pipeline', tooltip: 'Upload a book and get video automatically', values: ['yes', 'partial', 'no', 'no', 'no', 'no'] },
  { category: 'Content & Output', feature: 'Chapter-Level Videos', values: ['yes', 'no', 'no', 'no', 'no', 'no'] },
  { category: 'Content & Output', feature: 'Full Movie Assembly', values: ['yes', 'yes', 'no', 'partial', 'no', 'no'] },
  { category: 'Content & Output', feature: 'Output Resolution', values: ['1080p / 4K (Studio)', 'HD', 'Up to 4K @ 50fps', '1080p', 'High-res images', 'Up to 4K'] },
  { category: 'Content & Output', feature: 'Output Type', values: [
    'Cinematic chapter videos + full movies',
    'Full-length movies',
    'Short video clips & storyboards',
    'Short films & storybooks',
    'Illustrations & graphic novels (no video)',
    'Short clips (5–10 sec), VFX',
  ]},
  // --- Creative Control ---
  { category: 'Creative Control', feature: 'Character Face Casting', tooltip: 'Upload a reference photo to cast a face', values: ['yes', 'partial', 'yes', 'no', 'no', 'no'] },
  { category: 'Creative Control', feature: 'Character Locking', tooltip: 'Keep consistent characters across scenes', values: ['yes', 'partial', 'yes', 'partial', 'partial', 'no'] },
  { category: 'Creative Control', feature: 'Visual Style Options', values: ['10+ aesthetics', '3 styles', 'Multiple AI models', 'Multiple genres', '4+ styles', 'AI model-driven'] },
  { category: 'Creative Control', feature: 'Camera Motion / Animation', values: [
    'Ken Burns + Luma AI true motion',
    'AI-generated from script',
    'Keyframe camera controls',
    'AI-driven cinematography',
    'na',
    'Pan, tilt, zoom, Motion Brush',
  ]},
  { category: 'Creative Control', feature: 'Voice & Narration', values: [
    '6 voice styles + adjustable pacing',
    'AI character voices + SFX',
    'SFX + soundtrack + voice-over',
    'AI dialogue + ambient sound',
    'na',
    'No built-in narration',
  ]},
  // --- Author Features ---
  { category: 'Author Features', feature: 'Built for Authors / Writers', values: ['yes', 'partial', 'no', 'no', 'partial', 'no'] },
  { category: 'Author Features', feature: 'Author Revenue Share', values: ['50% revenue share', '80% on their platform', 'no', 'no', 'no', 'no'] },
  { category: 'Author Features', feature: 'Faith / Ministry Ready', values: ['yes', 'no', 'no', 'no', 'no', 'no'] },
  // --- Rights & Ownership ---
  { category: 'Rights & Ownership', feature: 'Content Ownership', values: ['yes', 'yes', 'partial', 'yes', 'yes', 'yes'] },
  { category: 'Rights & Ownership', feature: 'Commercial Rights Included', values: ['Visionary+ tiers', 'All plans', 'Standard+ plans', 'Paid credits', 'Paid plans', 'Paid plans'] },
];

/* ───── Helper Components ───── */

function CellDisplay({ value }: { value: CellValue }) {
  if (value === 'yes') return <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-green-500/15"><Check className="w-4 h-4 text-green-400" /></span>;
  if (value === 'no') return <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-red-500/10"><X className="w-4 h-4 text-red-400/70" /></span>;
  if (value === 'partial') return <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-yellow-500/10"><Minus className="w-4 h-4 text-yellow-400/70" /></span>;
  if (value === 'na') return <span className="text-[13px] text-platinum-600 font-formal">N/A</span>;
  return <span className="text-[13px] text-platinum-300 leading-snug font-formal">{value}</span>;
}

/* ───── Mobile Card for one competitor vs us ───── */
function MobileCompareCard({ platform, rows, index }: { platform: Platform; rows: FeatureRow[]; index: number }) {
  const [open, setOpen] = useState(index === 0);
  const pIdx = index + 1; // competitor index in values array

  // Group rows by category
  const categories = [...new Set(rows.map(r => r.category))];

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.06 }}
      className="border border-white/[0.06] rounded-2xl overflow-hidden bg-white/[0.01]"
    >
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-5 py-4 hover:bg-white/[0.02] transition-colors"
      >
        <div className="text-left">
          <h3 className="text-base font-formal font-semibold text-white">{platform.name}</h3>
          <p className="text-xs text-platinum-500 mt-0.5">{platform.tagline}</p>
        </div>
        {open ? <ChevronUp className="w-5 h-5 text-platinum-400 flex-shrink-0" /> : <ChevronDown className="w-5 h-5 text-platinum-400 flex-shrink-0" />}
      </button>

      {open && (
        <div className="border-t border-white/[0.04]">
          {categories.map(cat => (
            <div key={cat}>
              <div className="px-5 py-2.5 bg-white/[0.02]">
                <span className="text-[11px] font-formal font-bold text-[#D4AF37]/70 uppercase tracking-wider">{cat}</span>
              </div>
              {rows.filter(r => r.category === cat).map(row => (
                <div key={row.feature} className="grid grid-cols-[1fr_1fr] border-t border-white/[0.03]">
                  {/* Us */}
                  <div className="px-4 py-3 bg-[#D4AF37]/[0.03] border-r border-[#D4AF37]/10">
                    <p className="text-[11px] text-[#D4AF37]/60 font-formal font-medium mb-1">Semona&apos;s</p>
                    <CellDisplay value={row.values[0]} />
                  </div>
                  {/* Them */}
                  <div className="px-4 py-3">
                    <p className="text-[11px] text-platinum-500 font-formal font-medium mb-1">{platform.shortName}</p>
                    <CellDisplay value={row.values[pIdx]} />
                  </div>
                </div>
              ))}
            </div>
          ))}

          {/* Row label header (feature names) — shown as left column on mobile */}
          <div className="px-5 py-3 bg-white/[0.02] border-t border-white/[0.04]">
            <p className="text-[11px] text-platinum-500 font-formal">
              <Check className="w-3.5 h-3.5 text-green-400 inline mr-1" /> = Yes &nbsp;
              <X className="w-3.5 h-3.5 text-red-400/70 inline mr-1" /> = No &nbsp;
              <Minus className="w-3.5 h-3.5 text-yellow-400/70 inline mr-1" /> = Partial
            </p>
          </div>
        </div>
      )}
    </motion.div>
  );
}

/* ───── Main Component ───── */

export function CompareContent() {
  const categories = [...new Set(featureRows.map(r => r.category))];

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
              <Link href="/faq" className="hidden sm:inline text-sm font-formal font-medium text-platinum-400 hover:text-white transition-colors">FAQ</Link>
              <Link href="/pricing" className="hidden sm:inline text-sm font-formal font-medium text-platinum-400 hover:text-white transition-colors">Pricing</Link>
              <Link href="/for-authors" className="hidden sm:inline text-sm font-formal font-medium text-[#D4AF37] hover:text-[#E8CC5A] transition-colors">For Authors</Link>
              <Link href="/signup" className="px-5 py-2 rounded-lg text-sm font-formal font-medium border border-white/20 text-white hover:bg-white hover:text-black transition-all">Get Started</Link>
            </div>
          </div>
        </header>

        {/* Hero */}
        <section className="pt-12 sm:pt-16 pb-8 sm:pb-10 px-4">
          <div className="max-w-4xl mx-auto text-center">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
              <span className="inline-block px-4 py-1.5 rounded-full text-xs font-medium bg-[#D4AF37]/10 text-[#D4AF37] border border-[#D4AF37]/20 mb-6">
                ⚖️ Feature Comparison
              </span>
              <h1 className="text-3xl sm:text-4xl md:text-5xl font-formal font-bold text-white mb-4 leading-tight">
                How We <span className="gradient-text">Stack Up</span>
              </h1>
              <p className="text-base sm:text-lg text-[#E5E4E2]/60 max-w-2xl mx-auto">
                An honest look at how Semona&apos;s Dreams compares to other platforms. We respect everyone in this space — here are the facts.
              </p>
            </motion.div>
          </div>
        </section>

        {/* ═══ DESKTOP: Full comparison table ═══ */}
        <div className="hidden lg:block max-w-[1100px] mx-auto px-4 pb-12">
          <div className="border border-white/[0.06] rounded-2xl overflow-hidden">
            {/* Table Header — platform names */}
            <div className="grid grid-cols-[220px_repeat(6,1fr)] bg-white/[0.02]">
              <div className="px-5 py-4 border-r border-white/[0.04]">
                <span className="text-xs font-formal font-semibold text-platinum-500 uppercase tracking-wider">Feature</span>
              </div>
              {platforms.map((p, i) => (
                <div key={p.name} className={`px-3 py-4 text-center border-r border-white/[0.04] last:border-r-0 ${
                  p.isUs ? 'bg-[#D4AF37]/[0.06]' : ''
                }`}>
                  {p.isUs && (
                    <div className="flex items-center justify-center gap-1.5 mb-1">
                      <div className="w-5 h-5 relative flex-shrink-0">
                        <Image src="/hummingbird-logo.png" alt="" fill className="object-contain" sizes="20px" />
                      </div>
                      <Crown className="w-3.5 h-3.5 text-[#D4AF37]" />
                    </div>
                  )}
                  <p className={`text-[13px] font-formal font-bold leading-tight ${
                    p.isUs ? 'text-[#D4AF37]' : 'text-white'
                  }`}>{p.shortName}</p>
                  <p className="text-[10px] text-platinum-500 mt-0.5 leading-tight">{p.tagline}</p>
                </div>
              ))}
            </div>

            {/* Table Body — grouped by category */}
            {categories.map(cat => (
              <div key={cat}>
                {/* Category header */}
                <div className="grid grid-cols-[220px_repeat(6,1fr)] bg-[#0e0e0e] border-t border-white/[0.04]">
                  <div className="col-span-7 px-5 py-2.5">
                    <span className="text-[11px] font-formal font-bold text-[#D4AF37]/60 uppercase tracking-wider">{cat}</span>
                  </div>
                </div>
                {/* Feature rows */}
                {featureRows.filter(r => r.category === cat).map((row, rIdx) => (
                  <div key={row.feature} className={`grid grid-cols-[220px_repeat(6,1fr)] border-t border-white/[0.03] ${
                    rIdx % 2 === 0 ? 'bg-white/[0.005]' : ''
                  } hover:bg-white/[0.02] transition-colors`}>
                    <div className="px-5 py-3.5 border-r border-white/[0.04] flex items-center">
                      <span className="text-[13px] font-formal font-medium text-platinum-300">{row.feature}</span>
                    </div>
                    {row.values.map((val, vIdx) => (
                      <div key={vIdx} className={`px-3 py-3.5 border-r border-white/[0.04] last:border-r-0 flex items-center justify-center text-center ${
                        vIdx === 0 ? 'bg-[#D4AF37]/[0.03]' : ''
                      }`}>
                        <CellDisplay value={val} />
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            ))}
          </div>

          {/* Legend */}
          <div className="flex items-center justify-center gap-6 mt-4">
            <span className="flex items-center gap-1.5 text-xs text-platinum-500 font-formal">
              <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-green-500/15"><Check className="w-3 h-3 text-green-400" /></span> Yes / Included
            </span>
            <span className="flex items-center gap-1.5 text-xs text-platinum-500 font-formal">
              <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-yellow-500/10"><Minus className="w-3 h-3 text-yellow-400/70" /></span> Partial / Limited
            </span>
            <span className="flex items-center gap-1.5 text-xs text-platinum-500 font-formal">
              <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-red-500/10"><X className="w-3 h-3 text-red-400/70" /></span> No / Not Available
            </span>
          </div>
        </div>

        {/* ═══ TABLET: Scrollable table ═══ */}
        <div className="hidden sm:block lg:hidden max-w-3xl mx-auto px-4 pb-12">
          <div className="border border-white/[0.06] rounded-2xl overflow-x-auto">
            <table className="w-full min-w-[700px]">
              <thead>
                <tr className="bg-white/[0.02]">
                  <th className="px-4 py-3 text-left text-xs font-formal font-semibold text-platinum-500 uppercase tracking-wider sticky left-0 bg-[#0a0a0a] z-10 min-w-[160px]">Feature</th>
                  {platforms.map(p => (
                    <th key={p.name} className={`px-3 py-3 text-center min-w-[110px] ${
                      p.isUs ? 'bg-[#D4AF37]/[0.06]' : ''
                    }`}>
                      <p className={`text-[12px] font-formal font-bold ${
                        p.isUs ? 'text-[#D4AF37]' : 'text-white'
                      }`}>{p.shortName}</p>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {categories.map(cat => (
                  <React.Fragment key={`cat-${cat}`}>
                    <tr className="bg-[#0e0e0e]">
                      <td colSpan={7} className="px-4 py-2 text-[11px] font-formal font-bold text-[#D4AF37]/60 uppercase tracking-wider">{cat}</td>
                    </tr>
                    {featureRows.filter(r => r.category === cat).map((row, rIdx) => (
                      <tr key={row.feature} className={`border-t border-white/[0.03] ${rIdx % 2 === 0 ? 'bg-white/[0.005]' : ''}`}>
                        <td className="px-4 py-3 text-[13px] font-formal font-medium text-platinum-300 sticky left-0 bg-[#0a0a0a] z-10">{row.feature}</td>
                        {row.values.map((val, vIdx) => (
                          <td key={vIdx} className={`px-3 py-3 text-center ${
                            vIdx === 0 ? 'bg-[#D4AF37]/[0.03]' : ''
                          }`}>
                            <div className="flex justify-center"><CellDisplay value={val} /></div>
                          </td>
                        ))}
                      </tr>
                    ))}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-center gap-4 mt-4 flex-wrap">
            <span className="flex items-center gap-1 text-[11px] text-platinum-500 font-formal">
              <Check className="w-3.5 h-3.5 text-green-400" /> Yes
            </span>
            <span className="flex items-center gap-1 text-[11px] text-platinum-500 font-formal">
              <Minus className="w-3.5 h-3.5 text-yellow-400/70" /> Partial
            </span>
            <span className="flex items-center gap-1 text-[11px] text-platinum-500 font-formal">
              <X className="w-3.5 h-3.5 text-red-400/70" /> No
            </span>
          </div>
        </div>

        {/* ═══ MOBILE: Accordion cards ═══ */}
        <div className="sm:hidden max-w-lg mx-auto px-4 pb-12 space-y-3">
          <p className="text-center text-xs text-platinum-500 font-formal mb-2">Tap a competitor to compare side-by-side</p>
          {platforms.slice(1).map((p, i) => (
            <MobileCompareCard key={p.name} platform={p} rows={featureRows} index={i} />
          ))}
        </div>

        {/* Summary Cards */}
        <div className="max-w-5xl mx-auto px-4 pb-8">
          <h2 className="text-xl sm:text-2xl font-formal font-bold text-white text-center mb-6">Why Authors Choose Semona&apos;s Dreams</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              { icon: BookOpen, title: 'Built for Authors', desc: 'Purpose-built for writers and storytellers — not video editors or VFX artists. Upload your book and go.' },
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
            className="bg-gradient-to-br from-[#D4AF37]/10 to-transparent border border-[#D4AF37]/20 rounded-2xl p-6 sm:p-8 text-center"
          >
            <h3 className="text-xl sm:text-2xl font-formal font-bold text-white mb-3">Ready to see it in action?</h3>
            <p className="text-sm sm:text-base text-platinum-400 mb-6 font-formal">Upload your first book and get a full month free. No credit card required.</p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link href="/faq" className="inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-white/20 text-white font-formal font-medium hover:bg-white/5 transition-all w-full sm:w-auto justify-center">
                Read the FAQ <ArrowRight className="w-4 h-4" />
              </Link>
              <Link href="/signup?role=author" className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#D4AF37] text-black font-formal font-semibold hover:bg-[#E8CC5A] transition-all w-full sm:w-auto justify-center">
                Start Free Author Trial <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
