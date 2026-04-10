"use client";
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { ArrowRight, Upload, BarChart3, DollarSign, Shield, Zap, BookOpen, TrendingUp, Award, Gift, Users, CalendarClock, Sparkles, Star, Film, CheckCircle2, Clock } from 'lucide-react';
import { CloudBackground } from '../components/cloud-background';
import { HummingbirdBackground } from '../components/hummingbird-bg';

const benefits = [
  {
    icon: DollarSign,
    title: '50% Revenue Share',
    desc: 'Every video created from your chapter earns you 50% of the credit value. Fair and transparent for creators.',
  },
  {
    icon: Upload,
    title: 'Free to Upload',
    desc: 'Publishing costs nothing. Zero upfront fees. Zero monthly charges for authors. Your books, your terms.',
  },
  {
    icon: Film,
    title: 'AI Cinematic Videos',
    desc: 'Your chapters become stunning cinematic experiences. Readers pay to create them — and you earn from every one.',
  },
  {
    icon: BarChart3,
    title: 'Author Analytics',
    desc: 'Track downloads, video conversions, trending chapters, and reader engagement in real time.',
  },
  {
    icon: Shield,
    title: 'You Own Your Work',
    desc: 'Your copyright stays yours. We never claim ownership. Remove your books anytime — no questions asked.',
  },
  {
    icon: Users,
    title: 'New Audiences',
    desc: 'Video adaptations spread on social media, bringing readers who discover through visuals first.',
  },
];

const howItWorks = [
  { step: '01', title: 'Create Your Free Author Account', desc: 'Sign up and get instant access to the Author Portal — your personal command center.' },
  { step: '02', title: 'Upload Your First Book', desc: 'Upload PDF, TXT, or EPUB with metadata. This unlocks your free Storyteller month.' },
  { step: '03', title: 'Enjoy 30 Days of Storyteller — Free', desc: 'Create videos from your own chapters, explore every feature, and see the platform in action.' },
  { step: '04', title: 'Readers Create & You Earn', desc: 'Readers discover your books, create videos, and you earn 50% of every credit they spend.' },
];

export function ForAuthorsContent() {
  const { data: session } = useSession() || {};
  const userRole = (session?.user as { role?: string } | undefined)?.role;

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
              <Link href="/pricing" className="text-sm font-formal font-medium text-[#E5E4E2]/60 hover:text-white transition-colors">Pricing</Link>
              {session && (userRole === 'author' || userRole === 'admin') ? (
                <Link href="/author" className="px-5 py-2 rounded-lg text-sm font-formal font-medium bg-[#D4AF37] text-black hover:bg-[#E8CC5A] transition-all">Author Portal</Link>
              ) : (
                <Link href="/signup?role=author" className="px-5 py-2 rounded-lg text-sm font-formal font-medium border border-white/20 text-white hover:bg-white hover:text-black transition-all">Become an Author</Link>
              )}
            </div>
          </div>
        </header>

        {/* Hero */}
        <section className="pt-20 pb-16 px-4">
          <div className="max-w-4xl mx-auto text-center">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
              <span className="inline-block px-4 py-1.5 rounded-full text-xs font-medium bg-[#D4AF37]/10 text-[#D4AF37] border border-[#D4AF37]/20 mb-6">
                ✍️ Author Program — First Month Free
              </span>
              <h1 className="text-4xl md:text-6xl font-formal font-bold text-white mb-6 leading-tight">
                Upload Your Book. <br />
                <span className="gradient-text">Get 30 Days Free.</span>
              </h1>
              <p className="text-lg text-[#E5E4E2]/70 max-w-2xl mx-auto mb-4">
                Upload your first book and unlock a <span className="text-[#D4AF37] font-semibold">full month of Storyteller</span> — completely free. Create cinematic videos from your chapters, earn <span className="text-[#D4AF37] font-semibold">50% of every credit</span> readers spend on your work, and see your words come alive.
              </p>
              <p className="text-sm text-[#E5E4E2]/50 mb-8">
                No credit card required. No strings attached. Just upload and go.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <Link href="/signup?role=author" className="inline-flex items-center gap-2 px-8 py-3.5 rounded-xl bg-[#D4AF37] text-black font-formal font-semibold hover:bg-[#E8CC5A] transition-all text-lg shadow-lg shadow-[#D4AF37]/20">
                  <Gift className="w-5 h-5" /> Claim Your Free Month <ArrowRight className="w-5 h-5" />
                </Link>
                <Link href="#how-it-works" className="inline-flex items-center gap-2 px-8 py-3.5 rounded-xl border border-white/20 text-white font-formal font-medium hover:bg-white/5 transition-all">
                  How It Works
                </Link>
              </div>
            </motion.div>
          </div>
        </section>

        {/* The Offer — Giant, Unmissable */}
        <section className="pb-16 px-4">
          <div className="max-w-4xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="rounded-2xl border-2 border-[#D4AF37]/40 bg-gradient-to-br from-[#D4AF37]/15 via-[#D4AF37]/5 to-transparent p-8 md:p-10 backdrop-blur-sm relative overflow-hidden"
            >
              <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-[#D4AF37] to-[#E8CC5A]" />
              <div className="flex flex-col md:flex-row items-center gap-8">
                <div className="flex-shrink-0">
                  <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-[#D4AF37] to-[#B8860B] flex items-center justify-center shadow-lg shadow-[#D4AF37]/30">
                    <Gift className="w-12 h-12 text-black" />
                  </div>
                </div>
                <div className="text-center md:text-left flex-1">
                  <h2 className="text-2xl md:text-3xl font-formal font-bold text-white mb-3">
                    First Book = First Month Free
                  </h2>
                  <p className="text-[#E5E4E2]/70 mb-4 max-w-xl">
                    Upload your first complete book and instantly unlock <strong className="text-[#D4AF37]">30 days of Storyteller</strong> — our most popular plan worth $12.99/month. Create up to 5 cinematic videos, get HD output, all voice styles, and zero watermarks.
                  </p>
                  <div className="flex flex-wrap items-center gap-3 justify-center md:justify-start">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-sm text-white">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" /> No credit card
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-sm text-white">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Auto-reverts after 30 days
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-sm text-white">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Full Storyteller features
                    </span>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Stats Strip */}
        <section className="pb-16 px-4">
          <div className="max-w-4xl mx-auto">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { value: '50%', label: 'Revenue Share', sub: 'Per video created' },
                { value: '$0', label: 'Cost to Publish', sub: 'Always free' },
                { value: '30', label: 'Free Days', sub: 'After first upload' },
                { value: '100%', label: 'Your Copyright', sub: 'We never claim it' },
              ].map((stat, i) => (
                <motion.div
                  key={stat.label}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1 }}
                  className="rounded-xl border border-white/10 bg-white/[0.02] p-5 text-center"
                >
                  <div className="text-3xl font-bold text-[#D4AF37] mb-1">{stat.value}</div>
                  <div className="text-sm text-white font-medium">{stat.label}</div>
                  <div className="text-[10px] text-[#E5E4E2]/40 mt-0.5">{stat.sub}</div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* What You Get with Your Free Month */}
        <section className="pb-16 px-4">
          <div className="max-w-5xl mx-auto">
            <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-center mb-12">
              <h2 className="text-3xl font-formal font-bold text-white mb-3">What You Get With Your Free Month</h2>
              <p className="text-[#E5E4E2]/60">Everything in the Storyteller plan — unlocked the moment you upload</p>
            </motion.div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[
                { icon: Film, title: '5 Video Projects', desc: 'Create cinematic videos from any of your chapters' },
                { icon: Sparkles, title: '1080p HD Output', desc: 'Professional quality with no watermarks' },
                { icon: BarChart3, title: 'Full Analytics', desc: 'Track reader engagement and video conversions' },
                { icon: CalendarClock, title: 'Chapter Drops', desc: 'Schedule chapter releases to build anticipation' },
                { icon: DollarSign, title: '50% Earnings', desc: 'Earn from every video readers create from your work' },
                { icon: Clock, title: '30 Full Days', desc: 'Plenty of time to experience every feature' },
              ].map((item, i) => {
                const Icon = item.icon;
                return (
                  <motion.div
                    key={item.title}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.06 }}
                    className="rounded-xl border border-white/10 bg-white/[0.02] p-5 hover:border-[#D4AF37]/20 transition-all group"
                  >
                    <Icon className="w-6 h-6 text-[#D4AF37] mb-3 group-hover:scale-110 transition-transform" />
                    <h3 className="font-formal font-semibold text-white mb-1">{item.title}</h3>
                    <p className="text-sm text-[#E5E4E2]/50">{item.desc}</p>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Benefits Grid */}
        <section className="pb-16 px-4">
          <div className="max-w-5xl mx-auto">
            <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-center mb-12">
              <h2 className="text-3xl font-formal font-bold text-white mb-3">Why Authors Choose Us</h2>
              <p className="text-[#E5E4E2]/60">Built for authors first — not as an afterthought</p>
            </motion.div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {benefits.map((b, i) => {
                const Icon = b.icon;
                return (
                  <motion.div
                    key={b.title}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.08 }}
                    className="rounded-xl border border-white/10 bg-white/[0.02] backdrop-blur-sm p-6 hover:border-[#D4AF37]/20 transition-all group"
                  >
                    <div className="w-10 h-10 rounded-xl bg-[#D4AF37]/10 flex items-center justify-center mb-4 group-hover:bg-[#D4AF37]/20 transition-colors">
                      <Icon className="w-5 h-5 text-[#D4AF37]" />
                    </div>
                    <h3 className="font-formal font-semibold text-white mb-2">{b.title}</h3>
                    <p className="text-sm text-[#E5E4E2]/50 leading-relaxed">{b.desc}</p>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="pb-16 px-4">
          <div className="max-w-4xl mx-auto">
            <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-center mb-12">
              <h2 className="text-3xl font-formal font-bold text-white mb-3">How It Works</h2>
              <p className="text-[#E5E4E2]/60">Four steps from signup to earning</p>
            </motion.div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {howItWorks.map((item, i) => (
                <motion.div
                  key={item.step}
                  initial={{ opacity: 0, x: i % 2 === 0 ? -20 : 20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1 }}
                  className="rounded-xl border border-white/10 bg-white/[0.02] backdrop-blur-sm p-6 flex gap-4"
                >
                  <div className={`text-3xl font-bold font-formal flex-shrink-0 ${
                    item.step === '02' ? 'text-[#D4AF37]' : 'text-[#D4AF37]/30'
                  }`}>{item.step}</div>
                  <div>
                    <h3 className="font-formal font-semibold text-white mb-1">{item.title}</h3>
                    <p className="text-sm text-[#E5E4E2]/50">{item.desc}</p>
                    {item.step === '02' && (
                      <span className="inline-block mt-2 px-3 py-1 rounded-full bg-[#D4AF37]/10 text-[#D4AF37] text-xs font-semibold border border-[#D4AF37]/20">
                        🎁 This unlocks your free month
                      </span>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Founding Author Badge */}
        <section className="pb-16 px-4">
          <div className="max-w-3xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="rounded-2xl border border-[#D4AF37]/30 bg-gradient-to-br from-[#D4AF37]/15 to-transparent p-8 md:p-10 text-center backdrop-blur-sm relative overflow-hidden"
            >
              <div className="absolute top-4 right-4 px-3 py-1 rounded-full bg-[#D4AF37]/20 text-[#D4AF37] text-xs font-bold border border-[#D4AF37]/30">
                Limited — First 50 Authors
              </div>
              <Award className="w-12 h-12 text-[#D4AF37] mx-auto mb-4" />
              <h2 className="text-2xl md:text-3xl font-formal font-bold text-white mb-3">
                Founding Author Program
              </h2>
              <p className="text-[#E5E4E2]/70 mb-6 max-w-xl mx-auto">
                Be among the first 50 authors to publish and receive the exclusive <span className="text-[#D4AF37] font-semibold">Founding Author Badge</span> — plus a permanent upgrade to <span className="text-[#D4AF37] font-semibold">60% revenue share for life</span>.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <div className="flex items-center gap-3 px-5 py-3 rounded-xl bg-white/5 border border-white/10">
                  <Gift className="w-5 h-5 text-[#D4AF37]" />
                  <div className="text-left">
                    <div className="text-sm font-semibold text-white">60/40 Revenue Split</div>
                    <div className="text-xs text-[#E5E4E2]/40">vs. standard 50/50</div>
                  </div>
                </div>
                <div className="flex items-center gap-3 px-5 py-3 rounded-xl bg-white/5 border border-white/10">
                  <Star className="w-5 h-5 text-[#D4AF37]" />
                  <div className="text-left">
                    <div className="text-sm font-semibold text-white">Premium Placement</div>
                    <div className="text-xs text-[#E5E4E2]/40">Featured on homepage</div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Comparison */}
        <section className="pb-16 px-4">
          <div className="max-w-3xl mx-auto">
            <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-center mb-10">
              <h2 className="text-2xl font-formal font-bold text-white mb-3">How We Compare</h2>
            </motion.div>
            <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="rounded-xl border border-white/10 overflow-hidden backdrop-blur-sm">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-white/10 bg-white/[0.03]">
                    <th className="text-left p-4 font-formal font-semibold text-[#E5E4E2]/70">Feature</th>
                    <th className="p-4 font-formal font-semibold text-[#D4AF37] text-center">Semona&apos;s Dreams</th>
                    <th className="p-4 font-formal font-semibold text-[#E5E4E2]/50 text-center">Kindle</th>
                    <th className="p-4 font-formal font-semibold text-[#E5E4E2]/50 text-center">Others</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    ['Revenue Share', '50–60%', '35–70%', '25–40%'],
                    ['Cost to Publish', 'Free', 'Free', '$10–50/mo'],
                    ['Free Trial Month', '✓ 30 days', '✗', '✗'],
                    ['Video Adaptations', '✓ AI-generated', '✗', '✗'],
                    ['Author Analytics', '✓ Full dashboard', 'Basic', 'Varies'],
                    ['Copyright Retained', '✓ Always', '✓', 'Varies'],
                  ].map(([feature, sd, kindle, others], i) => (
                    <tr key={feature} className={`border-b border-white/5 ${i % 2 === 0 ? 'bg-white/[0.01]' : ''}`}>
                      <td className="p-4 text-[#E5E4E2]/70 font-medium">{feature}</td>
                      <td className="p-4 text-center text-white font-semibold">{sd}</td>
                      <td className="p-4 text-center text-[#E5E4E2]/40">{kindle}</td>
                      <td className="p-4 text-center text-[#E5E4E2]/40">{others}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </motion.div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="pb-20 px-4">
          <div className="max-w-3xl mx-auto text-center">
            <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
              <Gift className="w-14 h-14 text-[#D4AF37] mx-auto mb-4" />
              <h2 className="text-3xl md:text-4xl font-formal font-bold text-white mb-4">
                Your First Month Is <span className="gradient-text">On Us</span>
              </h2>
              <p className="text-[#E5E4E2]/60 mb-3 max-w-xl mx-auto">
                Sign up, upload your first book, and your free Storyteller month starts immediately. No credit card. No commitment. Just your words becoming cinematic dreams.
              </p>
              <p className="text-sm text-[#E5E4E2]/40 mb-8">
                After 30 days, you choose: subscribe to keep creating, or stay on the free plan and keep earning from reader-created videos.
              </p>
              <Link href="/signup?role=author" className="inline-flex items-center gap-2 px-10 py-4 rounded-xl bg-[#D4AF37] text-black font-formal font-bold text-lg hover:bg-[#E8CC5A] transition-all shadow-lg shadow-[#D4AF37]/20">
                <Gift className="w-5 h-5" /> Get Your Free Month <ArrowRight className="w-5 h-5" />
              </Link>
              <div className="mt-6">
                <a href="https://calendly.com/semonasdreams/demo" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-sm font-formal text-[#E5E4E2]/60 hover:text-[#D4AF37] transition-colors">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                  Prefer a walkthrough? Book a live demo →
                </a>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Footer */}
        <footer className="border-t border-white/5 py-8 px-4">
          <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 relative flex-shrink-0">
                <Image src="/hummingbird-logo.png" alt="Semona's Dreams author page footer logo" fill className="object-contain drop-shadow-[0_0_4px_rgba(212,175,55,0.3)]" sizes="28px" />
              </div>
              <span className="text-sm font-semibold text-white font-formal">Semona&apos;s Dreams</span>
            </div>
            <div className="flex items-center gap-6">
              <Link href="/" className="text-xs font-formal text-[#E5E4E2]/40 hover:text-white/80 transition-colors">Home</Link>
              <Link href="/pricing" className="text-xs font-formal text-[#E5E4E2]/40 hover:text-white/80 transition-colors">Pricing</Link>
              <Link href="/signup?role=author" className="text-xs font-formal text-[#E5E4E2]/40 hover:text-white/80 transition-colors">Sign Up</Link>
              <a href="https://www.instagram.com/semonasdreams/" target="_blank" rel="noopener noreferrer" className="text-[#E5E4E2]/40 hover:text-[#E1306C] transition-colors" aria-label="Follow us on Instagram">
                <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/></svg>
              </a>
            </div>
          </div>
          <div className="max-w-6xl mx-auto mt-4 pt-4 border-t border-white/5">
            <p className="text-xs text-[#E5E4E2]/20 text-center md:text-left">© 2026 Semona&apos;s Dreams. All rights reserved. Patent Pending.</p>
          </div>
        </footer>
      </div>
    </div>
  );
}
