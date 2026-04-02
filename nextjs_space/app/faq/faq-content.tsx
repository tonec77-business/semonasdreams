"use client";
import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, ArrowRight, BookOpen, DollarSign, Film, Shield, Palette, Mic, Clock, Users, Sparkles, HelpCircle, Clapperboard } from 'lucide-react';
import { CloudBackground } from '../components/cloud-background';
import { HummingbirdBackground } from '../components/hummingbird-bg';

interface FAQItem {
  question: string;
  answer: string;
  icon: React.ElementType;
}

const faqCategories: { title: string; id: string; items: FAQItem[] }[] = [
  {
    title: 'Getting Started',
    id: 'getting-started',
    items: [
      {
        question: "What\u2019s expected of me as an author?",
        answer: "Very little. You upload your book \u2014 PDF, TXT, or EPUB \u2014 and the platform handles everything else: scene analysis, illustration, narration, and video assembly. You retain full ownership of all your content. We never claim rights over your work. You can remove your books at any time, no questions asked. There are no exclusivity clauses \u2014 you\u2019re free to publish and distribute anywhere else simultaneously.",
        icon: BookOpen,
      },
      {
        question: 'How does the process work?',
        answer: "Four steps. First, upload your book file with basic info \u2014 title, author name, genre. Second, the AI reads the chapter you select, breaks it into scenes, and writes cinematic narration tailored to the voice style, pacing, and scene count you choose. Third, AI generates a unique illustration for every scene and pairs it with professional text-to-speech narration. Fourth, everything gets stitched into a polished video with motion effects, transitions, and narration. Download it, share it, or showcase it on the platform.",
        icon: Film,
      },
      {
        question: 'Do I need any technical skills or editing experience?',
        answer: "None at all. The platform is designed for authors and storytellers, not video editors. You upload your book, choose your preferences (voice style, pacing, visual aesthetic), and the AI handles all the production. The Director Suite offers deeper control for those who want it, but it\u2019s entirely optional.",
        icon: Sparkles,
      },
      {
        question: 'What file formats can I upload?',
        answer: "We accept PDF, TXT, and EPUB files. Just upload your manuscript with basic metadata (title, author, genre) and the platform extracts the text, splits it into chapters, and makes each one available for video generation.",
        icon: BookOpen,
      },
    ],
  },
  {
    title: 'Pricing & Revenue',
    id: 'pricing',
    items: [
      {
        question: 'How does Semona\u2019s Dreams make money? Ads? Commercials?',
        answer: "No ads. No commercials. Ever. The model is straightforward subscriptions: Storyteller at $12.99/mo (5 projects, 1080p HD, cinematic Ken Burns), Visionary at $29.99/mo (20 projects, 10 AI motion videos, commercial rights), and Studio at $59.99/mo (unlimited projects, unlimited AI motion, 4K output, API access). Annual plans save up to $144/year. Clean, subscription-driven \u2014 no ads cluttering anyone\u2019s experience.",
        icon: DollarSign,
      },
      {
        question: 'How do authors earn money on the platform?',
        answer: "Authors earn a 50% revenue share. Every time a reader creates a video from one of your chapters, you earn 50% of the credit value they spend. It\u2019s passive income that grows as your books get discovered. You can track earnings, video conversions, and reader engagement through your Author Analytics dashboard.",
        icon: DollarSign,
      },
      {
        question: 'Is there a free trial for authors?',
        answer: "Yes. When you sign up as an author and upload your first book, you get a full month of Storyteller \u2014 completely free. No credit card required. No strings attached. Create videos from your own chapters, explore every feature, and see the platform in action before committing.",
        icon: Sparkles,
      },
      {
        question: 'What\u2019s included in each subscription tier?',
        answer: "Storyteller ($12.99/mo) includes 5 projects per month, 1080p HD output, cinematic Ken Burns motion, no watermark, all voice styles, and up to 15 scenes per project. Visionary ($29.99/mo) adds 20 projects, 10 AI motion videos/month, up to 20 scenes, custom voice tones, and commercial usage rights. Studio ($59.99/mo) gives unlimited projects, unlimited AI motion videos, 4K output when available, Full Movie Mode, API access, bulk processing, and white-label exports.",
        icon: DollarSign,
      },
    ],
  },
  {
    title: 'Output & Quality',
    id: 'output',
    items: [
      {
        question: 'What\u2019s the production timeline?',
        answer: "Fast. A single chapter video typically generates in 3 to 8 minutes depending on scene count and complexity. You select your settings, hit generate, and the AI handles scene analysis, image generation, narration, and video assembly in one continuous pipeline. No multi-day queue \u2014 you could turn a chapter into a video during a coffee break.",
        icon: Clock,
      },
      {
        question: 'What\u2019s the output quality? What resolution?',
        answer: "Videos render at 1080p HD on Storyteller and Visionary tiers. Studio tier supports 4K when available. The AI generates unique, original scene illustrations \u2014 not stock images \u2014 paired with professional-grade text-to-speech narration. Each scene is individually crafted to match the tone and content of your chapter.",
        icon: Film,
      },
      {
        question: 'Can the AI understand camera panning, pulling back, or dolly shots?',
        answer: "Yes. The Cinematic tier (Storyteller and Visionary) uses Ken Burns-style motion \u2014 slow zooms, pans left and right, diagonal drifts, vertical reveals \u2014 automatically varied scene-to-scene. The AI Motion tier (Studio), powered by Luma AI, generates true AI motion video with prompts like \u2018slow camera push forward with parallax depth,\u2019 \u2018smooth pan with cinematic depth of field,\u2019 \u2018slow dolly shot with soft focus transition,\u2019 and \u2018ethereal slow motion with gentle wind.\u2019 The system varies them so no two moments feel the same.",
        icon: Film,
      },
      {
        question: 'What voice styles are available for narration?',
        answer: "Six distinct voice styles: Dramatic (cinematic depth and emotional intensity), Warm (gentle, inviting tone), Mysterious (suspenseful and intriguing), Epic (grand, sweeping narration), Gentle (soft and contemplative), and Noir (moody, atmospheric). You can also adjust pacing \u2014 slow for atmospheric builds, balanced for natural flow, or fast for action-driven chapters.",
        icon: Mic,
      },
      {
        question: 'What is Full Movie Mode and how much does it cost?',
        answer: "Full Movie Mode is a Studio-tier exclusive feature that lets you chain up to 12 chapter videos together into a single cohesive film. Each chapter uses 1 video from your monthly subscription quota (Studio gets 20/month), plus a flat 100-credit assembly fee to stitch everything together. For example, a 10-chapter movie costs 10 of your monthly videos + 100 credits \u2014 roughly $150 total versus $600\u2013$2,000+ on competitors like Creatorwood. You select your chapters, configure voice style and aesthetic once, and the system generates each chapter with 6 scenes, AI motion, and cinematic narration before assembling the final film.",
        icon: Clapperboard,
      },
    ],
  },
  {
    title: 'Creative Control',
    id: 'creative',
    items: [
      {
        question: 'Can character presentation be adjusted?',
        answer: "Absolutely. The Director Suite lets you define face description, hair (color, style, length), body type and height, age and skin tone, default outfit, and detailed style notes for each character. You can also use Face Casting \u2014 upload a reference photo and the AI analyzes it to keep that character\u2019s look consistent across every scene. Characters can be locked for consistency across chapters or adjusted per project.",
        icon: Users,
      },
      {
        question: 'What visual styles can I choose from?',
        answer: "Over 10 visual aesthetics: Cinematic Default (rich, dramatic lighting), Watercolor (soft, painterly feel), Anime (Japanese animation style), Gothic (dark, atmospheric), Vintage (retro, sepia tones), Fantasy (magical, vibrant worlds), Storybook (classic illustration style), and more. Each style transforms how your scenes are illustrated while keeping the narrative intact.",
        icon: Palette,
      },
      {
        question: 'How many scenes can I have per video?',
        answer: "Scene count is customizable. You can choose from compact formats (3\u20134 scenes for quick trailers), standard formats (6\u20138 scenes for balanced storytelling), or extended formats (10\u201320 scenes for detailed chapter adaptations). The right count depends on the chapter length and the kind of experience you want to create.",
        icon: Film,
      },
      {
        question: 'Can I use the videos for commercial purposes?',
        answer: "Yes \u2014 on Visionary and Studio tiers. The Visionary plan includes commercial usage rights, meaning you can use your generated videos for marketing, social media campaigns, book trailers, paid content, or any revenue-generating purpose. Studio adds white-label exports so you can remove all Semona\u2019s Dreams branding entirely.",
        icon: Shield,
      },
    ],
  },
  {
    title: 'Rights & Legal',
    id: 'rights',
    items: [
      {
        question: 'Who owns the content I create?',
        answer: "You do. You retain full ownership of all content created on the platform \u2014 AI-generated books, videos, images, and audio narrations. Semona\u2019s Dreams claims no ownership rights over your creations. This applies to all paid subscription tiers. You are free to use, distribute, sell, modify, and commercialize your content without restriction.",
        icon: Shield,
      },
      {
        question: 'Can I upload books I didn\u2019t write?',
        answer: "You may only upload content you own or have the necessary rights to use. If you upload a book, you represent and warrant that you hold the necessary permissions for video generation. We reserve the right to remove content that infringes on third-party rights. The Site Library offers 100+ public domain classics that anyone can use.",
        icon: BookOpen,
      },
      {
        question: 'What happens if I cancel my subscription?',
        answer: "You keep access to everything you\u2019ve already created and downloaded. Your account remains active but reverts to limited access. You can cancel at any time from your account settings, and the cancellation takes effect at the end of your current billing cycle. You can always re-subscribe to regain full access.",
        icon: DollarSign,
      },
    ],
  },
  {
    title: 'About the Platform',
    id: 'about',
    items: [
      {
        question: "Who\u2019s Semona?",
        answer: "Semona is the founder\u2019s fianc\u00e9e and the love of his life \u2014 a passionate reader who inspired the entire platform. The name \u201cSemona\u2019s Dreams\u201d reflects that founding vision: bridging the written word and the visual world. The golden hummingbird in our logo represents that spirit and is also one of her favorite animals \u2014 small but powerful, fast-moving, always seeking beauty. It\u2019s a personal brand with a creative soul, not a faceless tech company.",
        icon: HelpCircle,
      },
      {
        question: 'Is this only for fiction authors?',
        answer: "Not at all. The platform works beautifully for devotional content, faith-based storytelling, non-fiction narratives, poetry collections, children\u2019s stories, educational material, memoir chapters, and more. Any written content with a narrative arc or visual potential can be transformed into a cinematic experience.",
        icon: BookOpen,
      },
      {
        question: 'How is Semona\u2019s Dreams different from competitors?',
        answer: "We\u2019re purpose-built for authors and storytellers. We offer flat subscription pricing instead of pay-per-minute costs, a 50% author revenue share, a free first month for authors, the Director Suite for deep character control, 10+ visual aesthetics, and chapter-level videos designed for social media, book trailers, ministry content, and marketing. Plus, our Studio tier includes Full Movie Mode \u2014 chain up to 12 chapters into a cohesive film for just a 100-credit assembly fee on top of your monthly subscription. That\u2019s roughly $150 for a full movie versus $600\u2013$2,000+ elsewhere. See our full comparison page for a detailed side-by-side breakdown.",
        icon: Sparkles,
      },
      {
        question: 'Can I use this for faith-based or ministry content?',
        answer: "Absolutely. Many of our features are ideal for faith-based creators: cinematic adaptations of devotional chapters, sermon illustrations, biblical story visualizations, and shareable ministry clips. The Director Suite lets you design characters with specific, intentional visual characteristics \u2014 perfect for consistent biblical character portrayals throughout a book adaptation.",
        icon: BookOpen,
      },
    ],
  },
];

function FAQAccordion({ item, isOpen, toggle }: { item: FAQItem; isOpen: boolean; toggle: () => void }) {
  const Icon = item.icon;
  return (
    <div className={`border rounded-xl transition-all duration-300 ${
      isOpen ? 'border-[#D4AF37]/40 bg-[#D4AF37]/[0.03]' : 'border-white/[0.06] bg-white/[0.01] hover:border-white/10'
    }`}>
      <button
        onClick={toggle}
        className="w-full flex items-center gap-4 px-5 py-4 text-left group"
      >
        <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 transition-colors ${
          isOpen ? 'bg-[#D4AF37]/20' : 'bg-white/[0.04] group-hover:bg-white/[0.08]'
        }`}>
          <Icon className={`w-4 h-4 transition-colors ${
            isOpen ? 'text-[#D4AF37]' : 'text-platinum-400'
          }`} />
        </div>
        <span className={`flex-1 text-[15px] font-formal font-medium transition-colors ${
          isOpen ? 'text-white' : 'text-platinum-300 group-hover:text-white'
        }`}>
          {item.question}
        </span>
        <ChevronDown className={`w-5 h-5 text-platinum-500 transition-transform duration-300 flex-shrink-0 ${
          isOpen ? 'rotate-180 text-[#D4AF37]' : ''
        }`} />
      </button>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: 'easeInOut' }}
            className="overflow-hidden"
          >
            <div className="px-5 pb-5 pl-[72px]">
              <p className="text-sm text-platinum-400 leading-relaxed font-formal">{item.answer}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function FAQContent() {
  const [openItems, setOpenItems] = useState<Record<string, boolean>>({});
  const [activeCategory, setActiveCategory] = useState('getting-started');

  const toggleItem = (key: string) => {
    setOpenItems(prev => ({ ...prev, [key]: !prev[key] }));
  };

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
              <Link href="/compare" className="text-sm font-formal font-medium text-platinum-400 hover:text-white transition-colors">Compare</Link>
              <Link href="/pricing" className="text-sm font-formal font-medium text-platinum-400 hover:text-white transition-colors">Pricing</Link>
              <Link href="/for-authors" className="text-sm font-formal font-medium text-[#D4AF37] hover:text-[#E8CC5A] transition-colors">For Authors</Link>
              <Link href="/signup" className="px-5 py-2 rounded-lg text-sm font-formal font-medium border border-white/20 text-white hover:bg-white hover:text-black transition-all">Get Started</Link>
            </div>
          </div>
        </header>

        {/* Hero */}
        <section className="pt-16 pb-10 px-4">
          <div className="max-w-3xl mx-auto text-center">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
              <span className="inline-block px-4 py-1.5 rounded-full text-xs font-medium bg-[#D4AF37]/10 text-[#D4AF37] border border-[#D4AF37]/20 mb-6">
                \u2753 Frequently Asked Questions
              </span>
              <h1 className="text-4xl md:text-5xl font-formal font-bold text-white mb-4 leading-tight">
                Everything You Need <br />
                <span className="gradient-text">to Know</span>
              </h1>
              <p className="text-lg text-[#E5E4E2]/60 max-w-xl mx-auto">
                From pricing to creative control \u2014 answers for authors, creators, and storytellers exploring Semona&apos;s Dreams.
              </p>
            </motion.div>
          </div>
        </section>

        {/* Category Navigation */}
        <div className="max-w-3xl mx-auto px-4 mb-8">
          <div className="flex flex-wrap gap-2 justify-center">
            {faqCategories.map(cat => (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={`px-4 py-2 rounded-full text-xs font-formal font-medium transition-all ${
                  activeCategory === cat.id
                    ? 'bg-[#D4AF37]/20 text-[#D4AF37] border border-[#D4AF37]/40'
                    : 'bg-white/[0.03] text-platinum-400 border border-white/[0.06] hover:border-white/15 hover:text-white'
                }`}
              >
                {cat.title}
              </button>
            ))}
          </div>
        </div>

        {/* FAQ Sections */}
        <div className="max-w-3xl mx-auto px-4 pb-20">
          {faqCategories
            .filter(cat => cat.id === activeCategory)
            .map(category => (
              <motion.div
                key={category.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                className="space-y-3"
              >
                <h2 className="text-xl font-formal font-semibold text-white mb-4">{category.title}</h2>
                {category.items.map((item, idx) => {
                  const key = `${category.id}-${idx}`;
                  return (
                    <FAQAccordion
                      key={key}
                      item={item}
                      isOpen={!!openItems[key]}
                      toggle={() => toggleItem(key)}
                    />
                  );
                })}
              </motion.div>
            ))}

          {/* CTA */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="mt-16 text-center"
          >
            <div className="bg-gradient-to-br from-[#D4AF37]/10 to-transparent border border-[#D4AF37]/20 rounded-2xl p-8">
              <h3 className="text-2xl font-formal font-bold text-white mb-3">Still have questions?</h3>
              <p className="text-platinum-400 mb-6 font-formal">See how we stack up against the competition, or start your free author trial today.</p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <Link href="/compare" className="inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-white/20 text-white font-formal font-medium hover:bg-white/5 transition-all">
                  See Comparisons <ArrowRight className="w-4 h-4" />
                </Link>
                <Link href="/signup?role=author" className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#D4AF37] text-black font-formal font-semibold hover:bg-[#E8CC5A] transition-all">
                  Start Free Author Trial <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
