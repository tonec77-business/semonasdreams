"use client";
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { ArrowRight, Upload, BarChart3, DollarSign, Shield, Star, Zap, BookOpen, TrendingUp, Award, Gift, Users } from 'lucide-react';
import { CloudBackground } from '../components/cloud-background';
import { HummingbirdBackground } from '../components/hummingbird-bg';

const benefits = [
  {
    icon: DollarSign,
    title: '70% Revenue Share',
    desc: 'Every time a reader creates a video from your chapter, you earn 70% of the credit value. We keep only 30% as a platform fee.',
  },
  {
    icon: Upload,
    title: 'Free to Upload',
    desc: 'Publishing your books on Semona\'s Dreams costs nothing. Zero upfront fees, zero monthly charges for authors.',
  },
  {
    icon: BarChart3,
    title: 'Author Analytics',
    desc: 'Track downloads, video conversions, trending chapters, and reader engagement through your dedicated Author Dashboard.',
  },
  {
    icon: Shield,
    title: 'You Own Your Work',
    desc: 'Your copyright remains yours. We never claim ownership of your content. You can remove your books anytime.',
  },
  {
    icon: Zap,
    title: 'New Revenue Stream',
    desc: 'Your words become cinematic experiences. Readers pay to transform chapters into videos — and you earn from every conversion.',
  },
  {
    icon: Users,
    title: 'Reach New Audiences',
    desc: 'Video adaptations of your work spread on social media, introducing your writing to readers who discover through visuals first.',
  },
];

const howItWorks = [
  { step: '01', title: 'Sign Up as an Author', desc: 'Create your free author account and access your dedicated Author Portal.' },
  { step: '02', title: 'Upload Your Books', desc: 'Upload PDF, TXT, or EPUB files with title, genre, and description metadata.' },
  { step: '03', title: 'Readers Discover & Create', desc: 'Readers find your books, choose chapters, and transform them into cinematic videos.' },
  { step: '04', title: 'You Earn 70%', desc: 'For every credit spent on your content, 70% flows directly to your author account.' },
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
                <Link href="/signup" className="px-5 py-2 rounded-lg text-sm font-formal font-medium border border-white/20 text-white hover:bg-white hover:text-black transition-all">Become an Author</Link>
              )}
            </div>
          </div>
        </header>

        {/* Hero */}
        <section className="pt-20 pb-16 px-4">
          <div className="max-w-4xl mx-auto text-center">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
              <span className="inline-block px-4 py-1.5 rounded-full text-xs font-medium bg-[#D4AF37]/10 text-[#D4AF37] border border-[#D4AF37]/20 mb-6">
                ✍️ Author Program
              </span>
              <h1 className="text-4xl md:text-6xl font-formal font-bold text-white mb-6 leading-tight">
                Your Words Become <br />
                <span className="gradient-text">Cinematic Dreams</span>
              </h1>
              <p className="text-lg text-[#E5E4E2]/70 max-w-2xl mx-auto mb-8">
                Upload your books for free. Earn <span className="text-[#D4AF37] font-semibold">70% of every credit</span> spent when readers transform your chapters into stunning AI-generated videos. Zero risk. Zero cost. Pure upside.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <Link href="/signup" className="inline-flex items-center gap-2 px-8 py-3.5 rounded-xl bg-[#D4AF37] text-black font-formal font-semibold hover:bg-[#E8CC5A] transition-all text-lg">
                  Start Publishing Free <ArrowRight className="w-5 h-5" />
                </Link>
                <Link href="/pricing" className="inline-flex items-center gap-2 px-8 py-3.5 rounded-xl border border-white/20 text-white font-formal font-medium hover:bg-white/5 transition-all">
                  View Pricing
                </Link>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Revenue Highlight */}
        <section className="pb-16 px-4">
          <div className="max-w-4xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="rounded-2xl border border-[#D4AF37]/20 bg-gradient-to-r from-[#D4AF37]/10 via-[#D4AF37]/5 to-transparent p-8 md:p-10 backdrop-blur-sm"
            >
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
                <div>
                  <div className="text-4xl font-bold text-[#D4AF37] mb-2">70%</div>
                  <div className="text-sm text-[#E5E4E2]/60">Revenue Share</div>
                  <div className="text-xs text-[#E5E4E2]/40 mt-1">Industry-leading for creators</div>
                </div>
                <div>
                  <div className="text-4xl font-bold text-white mb-2">$0</div>
                  <div className="text-sm text-[#E5E4E2]/60">Cost to Publish</div>
                  <div className="text-xs text-[#E5E4E2]/40 mt-1">Free forever for authors</div>
                </div>
                <div>
                  <div className="text-4xl font-bold text-white mb-2">100%</div>
                  <div className="text-sm text-[#E5E4E2]/60">Your Copyright</div>
                  <div className="text-xs text-[#E5E4E2]/40 mt-1">We never claim your work</div>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Benefits Grid */}
        <section className="pb-16 px-4">
          <div className="max-w-5xl mx-auto">
            <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-center mb-12">
              <h2 className="text-3xl font-formal font-bold text-white mb-3">Why Authors Love Us</h2>
              <p className="text-[#E5E4E2]/60">A platform built with authors in mind, not as an afterthought</p>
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
        <section className="pb-16 px-4">
          <div className="max-w-4xl mx-auto">
            <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-center mb-12">
              <h2 className="text-3xl font-formal font-bold text-white mb-3">How It Works</h2>
              <p className="text-[#E5E4E2]/60">Four simple steps to start earning from your books</p>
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
                  <div className="text-3xl font-bold text-[#D4AF37]/30 font-formal flex-shrink-0">{item.step}</div>
                  <div>
                    <h3 className="font-formal font-semibold text-white mb-1">{item.title}</h3>
                    <p className="text-sm text-[#E5E4E2]/50">{item.desc}</p>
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
                Be among the first 50 authors to publish on Semona&apos;s Dreams and receive the exclusive <span className="text-[#D4AF37] font-semibold">Founding Author Badge</span> — plus a permanent upgrade to <span className="text-[#D4AF37] font-semibold">80% revenue share for life</span>.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <div className="flex items-center gap-3 px-5 py-3 rounded-xl bg-white/5 border border-white/10">
                  <Gift className="w-5 h-5 text-[#D4AF37]" />
                  <div className="text-left">
                    <div className="text-sm font-semibold text-white">80/20 Revenue Split</div>
                    <div className="text-xs text-[#E5E4E2]/40">vs. standard 70/30</div>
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
              <Link href="/signup" className="inline-flex items-center gap-2 px-8 py-3.5 rounded-xl bg-[#D4AF37] text-black font-formal font-semibold hover:bg-[#E8CC5A] transition-all mt-8">
                Claim Your Founding Spot <ArrowRight className="w-5 h-5" />
              </Link>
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
                    ['Revenue Share', '70–80%', '35–70%', '50–60%'],
                    ['Cost to Publish', 'Free', 'Free', '$10–50/mo'],
                    ['Video Adaptations', '✓ AI-generated', '✗', '✗'],
                    ['Author Analytics', '✓ Full dashboard', 'Basic', 'Varies'],
                    ['Copyright Retained', '✓ Always', '✓', 'Varies'],
                    ['New Revenue Channel', '✓ Video credits', '✗', '✗'],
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
              <h2 className="text-3xl md:text-4xl font-formal font-bold text-white mb-4">
                Ready to Let Your Stories <span className="gradient-text">Take Flight</span>?
              </h2>
              <p className="text-[#E5E4E2]/60 mb-8 max-w-xl mx-auto">
                Join the first platform where authors earn from AI-powered cinematic adaptations of their work. No cost to start. No risk. Just rewards.
              </p>
              <Link href="/signup" className="inline-flex items-center gap-2 px-10 py-4 rounded-xl bg-[#D4AF37] text-black font-formal font-bold text-lg hover:bg-[#E8CC5A] transition-all">
                Start Publishing Free <ArrowRight className="w-5 h-5" />
              </Link>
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
              <Link href="/signup" className="text-xs font-formal text-[#E5E4E2]/40 hover:text-white/80 transition-colors">Sign Up</Link>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
