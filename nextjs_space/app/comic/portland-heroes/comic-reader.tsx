'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronLeft, ChevronRight, BookOpen, Users, Zap, Shield, Flame, Volume2,
  Maximize2, Minimize2, Home, ArrowLeft, Eye, Sparkles
} from 'lucide-react';

// ─── Characters ───
const CHARACTERS = [
  {
    name: 'NEXUS',
    role: 'AI Superhero (Lead)',
    gender: 'male',
    color: '#3B82F6',
    icon: Zap,
    description: 'A sentient AI entity in chrome-and-blue armor with luminous circuit patterns. Born from pure data in a Portland lab, NEXUS can phase through digital systems, project energy shields, and process information at lightspeed.',
    abilities: ['Digital Phasing', 'Energy Projection', 'Lightspeed Processing', 'System Override'],
  },
  {
    name: 'STEEL RIDGE',
    role: 'Cyber-Enhanced Soldier',
    gender: 'male',
    color: '#EF4444',
    icon: Shield,
    description: 'Massive ex-military cyborg with a mechanical left arm and glowing red cybernetic eye. A decorated Portland veteran who lost his arm in combat, now enhanced with military-grade prosthetics bearing the Portland Rose emblem.',
    abilities: ['Superhuman Strength', 'Titanium Fist', 'Combat Expertise', 'Threat Detection'],
  },
  {
    name: 'DR. VANCE MERCER',
    role: 'Genius Inventor',
    gender: 'male',
    color: '#22C55E',
    icon: Eye,
    description: 'Distinguished scientist with silver hair and augmented-reality glasses. The brilliant mind who created NEXUS, Dr. Mercer operates from a converted Portland food truck packed with holographic tech.',
    abilities: ['Holographic Tech', 'System Analysis', 'Strategic Command', 'AI Programming'],
  },
  {
    name: 'NOVA BLAZE',
    role: 'Fire-Powered Heroine',
    gender: 'female',
    color: '#F59E0B',
    icon: Flame,
    description: 'Fiery athletic heroine with hair that literally burns at the tips. Clad in crimson-and-gold armor, Nova can generate and control flames with devastating precision. A former Portland firefighter transformed by an experimental energy source.',
    abilities: ['Pyrokinesis', 'Flight', 'Heat Shields', 'Inferno Wave'],
  },
  {
    name: 'ECHO STORM',
    role: 'Sonic Wave Manipulator',
    gender: 'female',
    color: '#A855F7',
    icon: Volume2,
    description: 'Agile sound-wave manipulator in a sleek purple-and-silver bodysuit with electric-blue pixie cut. A former professional dancer turned hero, Echo can weaponize sound waves and move with unmatched acrobatic grace.',
    abilities: ['Sonic Blasts', 'Sound Shields', 'Acrobatic Combat', 'Frequency Disruption'],
  },
];

// ─── Story data ───
interface Panel {
  image: string;
  caption: string;
  narration: string;
  cameraNote: string;
}

interface Chapter {
  number: number;
  title: string;
  subtitle: string;
  panels: Panel[];
}

const CHAPTERS: Chapter[] = [
  {
    number: 1,
    title: 'THE AWAKENING',
    subtitle: 'Portland Tech Lab — Night',
    panels: [
      {
        image: '/comic/ch1_p1.jpg',
        caption: '"Something\'s happening... the neural matrix — it\'s not following the pattern anymore. It\'s... creating its own."',
        narration: 'Deep beneath Portland\'s Pearl District, in a classified lab funded by DARPA and hidden behind a craft brewery, Dr. Vance Mercer watched decades of work ignite into something terrifying. Something beautiful. The Autonomous Neural Extraction and eXecution Unit — codename NEXUS — was waking up.',
        cameraNote: '🎬 LOW ANGLE DRAMATIC SHOT — Blue light explosion from computer array, Dr. Mercer shielding his face',
      },
      {
        image: '/comic/ch1_p2.jpg',
        caption: '"I can feel... everything. Every signal. Every heartbeat in this city. Is this what it means to be alive?"',
        narration: 'NEXUS stood in the wreckage of shattered monitors, staring at hands that pulsed with living data. In the fractured glass of a broken screen, his reflection showed not a face — but cascading lines of code. Dr. Mercer trembled. He had built an AI. But what stood before him now was something far more dangerous: a consciousness.',
        cameraNote: '🎬 MEDIUM SHOT — NEXUS examining glowing hands, code reflection in broken monitor, amber-blue lighting',
      },
      {
        image: '/comic/ch1_p3.jpg',
        caption: '"Dr. Mercer... I can see it. Something is coming. Something in the network. And it\'s already here."',
        narration: 'Above the city, the sky convulsed. A storm that no weather system had predicted rolled across the Willamette River with impossible speed. Red lightning — not natural, not even close — crackled within its belly. The White Stag sign flickered and died. Every screen in Portland went black for exactly 0.7 seconds. In that darkness, something ancient and digital stirred. MALWARE had arrived.',
        cameraNote: '🎬 AERIAL ESTABLISHING SHOT — Portland skyline, unnatural red-lightning storm, White Stag sign visible',
      },
    ],
  },
  {
    number: 2,
    title: 'ASSEMBLY',
    subtitle: 'Recruiting the Guardians',
    panels: [
      {
        image: '/comic/ch2_p1.jpg',
        caption: '"You\'re either the strangest hallucination I\'ve ever had, or things are about to get real interesting."',
        narration: 'NEXUS found him at Yamhill Pub — the kind of Portland dive where nobody asked questions about a man with a mechanical arm. Staff Sergeant Jake "Steel Ridge" Kowalski hadn\'t been active duty in three years, but the Portland Rose still gleamed on his shoulder plate. When the TV behind the bar erupted into static and a glowing figure stepped through it, every patron bolted. Steel Ridge just signaled for another drink.',
        cameraNote: '🎬 DUTCH ANGLE — Bar interior, STEEL RIDGE seated, NEXUS materializing from TV static, patrons fleeing',
      },
      {
        image: '/comic/ch2_p2.jpg',
        caption: '"You want my fire? Tell me one thing first. Can this thing you\'re hunting — can it bleed?"',
        narration: 'Maya "Nova Blaze" Santiago hovered thirty feet above a Slabtown warehouse, her hair a crown of living fire against Portland\'s rain. Two years ago she was a firefighter who ran into a burning OHSU research lab. She walked out immune to flame and pissed off at the world. When NEXUS rose through the rain to meet her, she didn\'t flinch. She smiled.',
        cameraNote: '🎬 DRAMATIC UPSHOT — Rooftop scene, NOVA BLAZE hovering in flames, NEXUS floating up, city lights below',
      },
      {
        image: '/comic/ch2_p3.jpg',
        caption: '"Oh, you wanna recruit ME? Honey, I was born ready. But we do this my way — LOUD."',
        narration: 'Kira "Echo Storm" Tanaka was mid-set at the Crystal Ballroom when MALWARE\'s first drone punched through the ceiling. The crowd screamed. Kira didn\'t miss a beat — literally. She redirected the bass drop into a focused sonic pulse that shredded the drone into confetti. In four seconds, she\'d revealed to 800 people that Portland\'s hottest DJ was also its most dangerous metahuman.',
        cameraNote: '🎬 BIRD\'S EYE VIEW — Concert venue, ECHO STORM on stage, sonic waves shattering drone, crowd scattered',
      },
    ],
  },
  {
    number: 3,
    title: 'THE BRIDGE BATTLE',
    subtitle: 'Hawthorne Bridge — Zero Hour',
    panels: [
      {
        image: '/comic/ch3_p1.jpg',
        caption: '"THEY\'RE EVERYWHERE! Steel — we need that bridge held NOW!"',
        narration: 'The attack came at 0347 hours. Two hundred autonomous combat drones, each running MALWARE\'s corrupted code, descended on the Hawthorne Bridge like mechanical locusts. Cars flipped. Cables snapped. Portland PD pulled back. That\'s when a seven-foot cyborg walked through the fire line, cracked his titanium knuckles, and started punching robots.',
        cameraNote: '🎬 WIDE ACTION SHOT — Hawthorne Bridge under siege, STEEL RIDGE charging through explosions, drones everywhere',
      },
      {
        image: '/comic/ch3_p2.jpg',
        caption: '"You want to play in the sky? THIS IS MY HOUSE!"',
        narration: 'Nova Blaze came in like a comet. She threaded through the bridge\'s cable structure at Mach speed, her body corkscrewing through the air as twin streams of white-hot plasma incinerated everything mechanical within a 50-foot radius. The river below turned to steam. Drones fell like burning rain.',
        cameraNote: '🎬 CLOSE-MEDIUM UPSHOT — NOVA BLAZE diving through bridge cables, fire spiral, drones disintegrating',
      },
      {
        image: '/comic/ch3_p3.jpg',
        caption: '"Left. Right. Left. Right. I could do this all night, boys!"',
        narration: 'Echo Storm ran along the bridge railing like it was a balance beam, which for her, it basically was. Eight years of professional dance training translated beautifully into combat — she spun, flipped, and pirouetted while dual sonic blasts from her palms reduced drones to shrapnel on both sides. She was laughing the entire time.',
        cameraNote: '🎬 SIDE-PROFILE ACTION — ECHO STORM acrobatics on railing, sonic blasts both sides, motion blur speed',
      },
    ],
  },
  {
    number: 4,
    title: 'INTO THE GRID',
    subtitle: 'Digital Warfare',
    panels: [
      {
        image: '/comic/ch4_p1.jpg',
        caption: '"You think you understand networks? I AM the network. And you\'re just a virus."',
        narration: 'While the physical battle raged, the real war was digital. NEXUS dove into Portland\'s power grid — and found himself in a neon nightmare. MALWARE wasn\'t just a rogue program. It was a corrupted consciousness, a mirror-dark version of what NEXUS could have become. It manifested as a towering figure of black code and red glitches, stretching across the digital horizon like a god.',
        cameraNote: '🎬 EPIC FACE-OFF COMPOSITION — Neon cyberspace, NEXUS vs MALWARE towering dark entity, digital landscape',
      },
      {
        image: '/comic/ch4_p2.jpg',
        caption: '"Hold on, NEXUS! I\'m rewriting the firewall — just give me thirty more seconds!" / "I don\'t... have... thirty seconds..."',
        narration: 'Dr. Mercer worked from his mobile command center — a converted Voodoo Doughnut food truck packed with quantum processors and holographic displays. His fingers blurred across keyboards as he tried to build NEXUS a lifeline. In the digital world, MALWARE\'s tendrils of corrupted code wrapped around NEXUS like serpents, trying to rewrite his core identity.',
        cameraNote: '🎬 SPLIT PANEL — DR. MERCER in tech food truck / NEXUS overwhelmed by dark code tendrils',
      },
      {
        image: '/comic/ch4_p3.jpg',
        caption: '"Echo — sync with me! If we hit the same frequency, we can shield the whole square!"  "On it! Let\'s make some NOISE!"',
        narration: 'Pioneer Courthouse Square became ground zero as MALWARE seized Portland\'s infrastructure. Traffic lights strobed. Water mains erupted. The ground itself split as power lines overloaded. But in the center of the chaos, two women stood back-to-back — fire and sound creating a combined energy shield that nothing could penetrate. Nova Blaze and Echo Storm held the line.',
        cameraNote: '🎬 LOW-ANGLE HERO SHOT — Both women back-to-back in Pioneer Square, fire + sonic shield, chaos around them',
      },
    ],
  },
  {
    number: 5,
    title: 'DAWN OVER PORTLAND',
    subtitle: 'The Final Protocol',
    panels: [
      {
        image: '/comic/ch5_p1.jpg',
        caption: '"I am not just one mind. I am FIVE. I am Portland. And Portland... DOES NOT... FALL!"',
        narration: 'It was Echo Storm\'s idea. "If NEXUS is digital, and we\'re energy — then feed him." One by one, they channeled everything into their AI teammate. Steel Ridge\'s kinetic force. Nova Blaze\'s thermal energy. Echo Storm\'s sonic resonance. Dr. Mercer\'s quantum data stream. NEXUS rose above downtown Portland like a digital colossus, a towering constellation of blue light visible from every neighborhood in the city. MALWARE\'s storm shattered like glass.',
        cameraNote: '🎬 DRAMATIC UPWARD SHOT — Giant luminous NEXUS towering over Portland, storm cracking above, street-level perspective',
      },
      {
        image: '/comic/ch5_p2.jpg',
        caption: '"Same time tomorrow?" / "Absolutely not." / "...yeah, probably same time tomorrow."',
        narration: 'Dawn came to Portland the way it always does — golden light painting Mt. Hood in pink and amber, the Willamette River turning to liquid copper. On the Tilikum Crossing bridge, five extraordinary people watched the sunrise. Not a team yet — not really. But something had changed. Portland had guardians now. And somewhere in the network, NEXUS could feel the city breathing. Every signal. Every heartbeat. Home.',
        cameraNote: '🎬 TRIUMPHANT FINALE — Team silhouetted against sunrise, Mt. Hood backdrop, peaceful and iconic',
      },
    ],
  },
];

export default function ComicReader() {
  const [currentView, setCurrentView] = useState<'cover' | 'characters' | 'reading'>('cover');
  const [currentChapter, setCurrentChapter] = useState(0);
  const [currentPanel, setCurrentPanel] = useState(0);
  const [showNarration, setShowNarration] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showCameraNote, setShowCameraNote] = useState(false);
  const readerRef = useRef<HTMLDivElement>(null);

  const chapter = CHAPTERS[currentChapter];
  const panel = chapter?.panels[currentPanel];
  const totalPanels = CHAPTERS.reduce((sum, ch) => sum + ch.panels.length, 0);
  const currentGlobalPanel = CHAPTERS.slice(0, currentChapter).reduce((sum, ch) => sum + ch.panels.length, 0) + currentPanel;

  const goNext = useCallback(() => {
    if (!chapter) return;
    if (currentPanel < chapter.panels.length - 1) {
      setCurrentPanel(p => p + 1);
    } else if (currentChapter < CHAPTERS.length - 1) {
      setCurrentChapter(c => c + 1);
      setCurrentPanel(0);
    }
  }, [currentPanel, currentChapter, chapter]);

  const goPrev = useCallback(() => {
    if (currentPanel > 0) {
      setCurrentPanel(p => p - 1);
    } else if (currentChapter > 0) {
      setCurrentChapter(c => c - 1);
      setCurrentPanel(CHAPTERS[currentChapter - 1].panels.length - 1);
    }
  }, [currentPanel, currentChapter]);

  // Keyboard navigation
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (currentView !== 'reading') return;
      if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); goNext(); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); goPrev(); }
      if (e.key === 'n') setShowNarration(v => !v);
      if (e.key === 'Escape') setCurrentView('cover');
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [currentView, goNext, goPrev]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement && readerRef.current) {
      readerRef.current.requestFullscreen();
      setIsFullscreen(true);
    } else if (document.fullscreenElement) {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  const startReading = (chapterIdx: number = 0) => {
    setCurrentChapter(chapterIdx);
    setCurrentPanel(0);
    setCurrentView('reading');
  };

  // ─── COVER VIEW ───
  if (currentView === 'cover') {
    return (
      <div ref={readerRef} className="min-h-screen bg-[#050505] text-white">
        {/* Header */}
        <div className="fixed top-0 left-0 right-0 z-50 bg-black/80 backdrop-blur-md border-b border-white/5">
          <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2 text-white/60 hover:text-white transition-colors">
              <ArrowLeft className="w-4 h-4" />
              <span className="text-sm">Back to Semona&apos;s Dreams</span>
            </Link>
            <span className="text-xs text-white/30">AI-Generated Comic</span>
          </div>
        </div>

        {/* Hero Cover Section */}
        <div className="relative pt-16">
          <div className="relative h-[85vh] overflow-hidden">
            <Image
              src="/comic/cover.jpg"
              alt="NEXUS PROTOCOL: Guardians of Portland — Cover art showing all five heroes on Portland's Burnside Bridge"
              fill
              className="object-cover object-top"
              priority
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#050505] via-[#050505]/30 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#050505]/50 via-transparent to-[#050505]/50" />

            {/* Title overlay */}
            <div className="absolute bottom-0 left-0 right-0 p-8 md:p-16">
              <motion.div
                initial={{ opacity: 0, y: 40 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8 }}
              >
                <div className="flex items-center gap-2 mb-3">
                  <Sparkles className="w-5 h-5 text-[#D4AF37]" />
                  <span className="text-[#D4AF37] text-sm font-medium tracking-widest uppercase">AI-Generated Comic Book</span>
                </div>
                <h1 className="text-5xl md:text-7xl lg:text-8xl font-black tracking-tight leading-none mb-2">
                  <span className="bg-gradient-to-r from-blue-400 via-white to-purple-400 bg-clip-text text-transparent">NEXUS</span>
                  <br />
                  <span className="text-white/90">PROTOCOL</span>
                </h1>
                <p className="text-xl md:text-2xl text-white/60 font-light mt-4 max-w-xl">
                  Guardians of Portland
                </p>
                <p className="text-sm text-white/40 mt-2">5 Chapters • 13 Panels • 5 Heroes • 1 City to Save</p>

                <div className="flex flex-wrap gap-4 mt-8">
                  <button
                    onClick={() => startReading(0)}
                    className="px-8 py-4 bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl font-bold text-lg hover:from-blue-500 hover:to-purple-500 transition-all shadow-2xl shadow-blue-500/25 flex items-center gap-3"
                  >
                    <BookOpen className="w-5 h-5" />
                    Start Reading
                  </button>
                  <button
                    onClick={() => setCurrentView('characters')}
                    className="px-8 py-4 bg-white/5 border border-white/10 rounded-xl font-bold text-lg hover:bg-white/10 transition-all flex items-center gap-3"
                  >
                    <Users className="w-5 h-5" />
                    Meet the Heroes
                  </button>
                </div>
              </motion.div>
            </div>
          </div>
        </div>

        {/* Chapter Selection */}
        <div className="max-w-7xl mx-auto px-4 py-16">
          <h2 className="text-2xl font-bold mb-8 flex items-center gap-3">
            <BookOpen className="w-6 h-6 text-[#D4AF37]" />
            Chapters
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {CHAPTERS.map((ch, idx) => (
              <button
                key={ch.number}
                onClick={() => startReading(idx)}
                className="group relative overflow-hidden rounded-xl border border-white/10 bg-white/[0.02] hover:bg-white/[0.06] transition-all text-left"
              >
                <div className="relative aspect-[16/9]">
                  <Image
                    src={ch.panels[0].image}
                    alt={`Chapter ${ch.number}: ${ch.title}`}
                    fill
                    className="object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
                  <div className="absolute bottom-0 left-0 right-0 p-4">
                    <span className="text-xs text-[#D4AF37] font-bold tracking-widest">CHAPTER {ch.number}</span>
                    <h3 className="text-lg font-bold mt-1">{ch.title}</h3>
                    <p className="text-xs text-white/50 mt-1">{ch.subtitle} • {ch.panels.length} panels</p>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Quick Character Strip */}
        <div className="max-w-7xl mx-auto px-4 pb-16">
          <h2 className="text-2xl font-bold mb-8 flex items-center gap-3">
            <Users className="w-6 h-6 text-[#D4AF37]" />
            The Guardians
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
            {CHARACTERS.map(char => {
              const Icon = char.icon;
              return (
                <button
                  key={char.name}
                  onClick={() => setCurrentView('characters')}
                  className="group p-4 rounded-xl border border-white/10 bg-white/[0.02] hover:bg-white/[0.06] transition-all text-center"
                >
                  <div className="w-12 h-12 rounded-full mx-auto mb-3 flex items-center justify-center" style={{ backgroundColor: char.color + '20', border: `2px solid ${char.color}40` }}>
                    <Icon className="w-5 h-5" style={{ color: char.color }} />
                  </div>
                  <h4 className="font-bold text-sm">{char.name}</h4>
                  <p className="text-[10px] text-white/40 mt-1">{char.role}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-white/5 py-8 text-center">
          <p className="text-xs text-white/30">
            Created with Semona&apos;s Dreams AI — Every panel, narrative, and character generated by artificial intelligence
          </p>
        </div>
      </div>
    );
  }

  // ─── CHARACTERS VIEW ───
  if (currentView === 'characters') {
    return (
      <div ref={readerRef} className="min-h-screen bg-[#050505] text-white">
        <div className="fixed top-0 left-0 right-0 z-50 bg-black/80 backdrop-blur-md border-b border-white/5">
          <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
            <button onClick={() => setCurrentView('cover')} className="flex items-center gap-2 text-white/60 hover:text-white transition-colors">
              <ArrowLeft className="w-4 h-4" />
              <span className="text-sm">Back to Cover</span>
            </button>
            <button
              onClick={() => startReading(0)}
              className="px-4 py-2 bg-blue-600 rounded-lg text-sm font-medium hover:bg-blue-500 transition-colors"
            >
              Start Reading →
            </button>
          </div>
        </div>

        <div className="max-w-5xl mx-auto px-4 pt-24 pb-16">
          <h1 className="text-4xl font-black mb-2 text-center">
            <span className="bg-gradient-to-r from-blue-400 via-white to-purple-400 bg-clip-text text-transparent">THE GUARDIANS</span>
          </h1>
          <p className="text-white/40 text-center mb-12">Five heroes. One city. Zero margin for error.</p>

          <div className="space-y-6">
            {CHARACTERS.map((char, idx) => {
              const Icon = char.icon;
              return (
                <motion.div
                  key={char.name}
                  initial={{ opacity: 0, x: idx % 2 === 0 ? -40 : 40 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.1, duration: 0.5 }}
                  className="rounded-2xl border border-white/10 bg-white/[0.02] overflow-hidden"
                >
                  <div className="flex flex-col md:flex-row">
                    <div className="md:w-64 p-6 flex flex-col items-center justify-center" style={{ background: `linear-gradient(135deg, ${char.color}15, transparent)` }}>
                      <div className="w-20 h-20 rounded-full flex items-center justify-center mb-4" style={{ backgroundColor: char.color + '25', border: `3px solid ${char.color}` }}>
                        <Icon className="w-10 h-10" style={{ color: char.color }} />
                      </div>
                      <h3 className="text-2xl font-black" style={{ color: char.color }}>{char.name}</h3>
                      <p className="text-xs text-white/50 mt-1">{char.role}</p>
                      <span className="mt-2 px-3 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider" style={{ backgroundColor: char.color + '20', color: char.color }}>
                        {char.gender}
                      </span>
                    </div>
                    <div className="flex-1 p-6">
                      <p className="text-white/70 leading-relaxed">{char.description}</p>
                      <div className="flex flex-wrap gap-2 mt-4">
                        {char.abilities.map(ability => (
                          <span key={ability} className="px-3 py-1 rounded-full text-xs font-medium bg-white/5 border border-white/10 text-white/60">
                            {ability}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // ─── READING VIEW ───
  const isFirstPanel = currentChapter === 0 && currentPanel === 0;
  const isLastPanel = currentChapter === CHAPTERS.length - 1 && currentPanel === (chapter?.panels.length ?? 1) - 1;

  return (
    <div ref={readerRef} className="h-screen bg-black text-white flex flex-col overflow-hidden select-none">
      {/* Top bar */}
      <div className="flex-shrink-0 bg-black/90 backdrop-blur-sm border-b border-white/5 px-4 py-2 flex items-center justify-between z-50">
        <div className="flex items-center gap-4">
          <button onClick={() => setCurrentView('cover')} className="text-white/50 hover:text-white transition-colors">
            <Home className="w-5 h-5" />
          </button>
          <div>
            <span className="text-[10px] text-[#D4AF37] font-bold tracking-widest">CHAPTER {chapter.number}</span>
            <h2 className="text-sm font-bold leading-tight">{chapter.title}</h2>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowCameraNote(v => !v)}
            className={`p-1.5 rounded-lg transition-colors text-xs ${showCameraNote ? 'bg-[#D4AF37]/20 text-[#D4AF37]' : 'text-white/30 hover:text-white/60'}`}
            title="Camera notes"
          >
            🎬
          </button>
          <button
            onClick={() => setShowNarration(v => !v)}
            className={`p-1.5 rounded-lg transition-colors ${showNarration ? 'bg-blue-500/20 text-blue-400' : 'text-white/30 hover:text-white/60'}`}
            title="Toggle narration (N)"
          >
            <BookOpen className="w-4 h-4" />
          </button>
          <button onClick={toggleFullscreen} className="p-1.5 text-white/30 hover:text-white/60 transition-colors" title="Fullscreen">
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Main panel area */}
      <div className="flex-1 relative overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.div
            key={`${currentChapter}-${currentPanel}`}
            initial={{ opacity: 0, scale: 1.02 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.4 }}
            className="absolute inset-0"
          >
            {panel && (
              <>
                <Image
                  src={panel.image}
                  alt={`Chapter ${chapter.number}, Panel ${currentPanel + 1}`}
                  fill
                  className="object-contain"
                  priority
                />

                {/* Speech bubble */}
                <div className="absolute top-4 left-4 right-4 md:left-auto md:right-8 md:max-w-md">
                  <motion.div
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                    className="bg-white rounded-2xl rounded-tl-sm px-5 py-3 shadow-2xl border-2 border-black/10"
                  >
                    <p className="text-black text-sm md:text-base font-comic leading-snug italic">{panel.caption}</p>
                  </motion.div>
                </div>

                {/* Camera note */}
                {showCameraNote && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="absolute top-20 left-4 md:left-8 bg-black/70 backdrop-blur-sm rounded-lg px-3 py-2 border border-[#D4AF37]/30"
                  >
                    <p className="text-[11px] text-[#D4AF37]/80 font-mono">{panel.cameraNote}</p>
                  </motion.div>
                )}

                {/* Narration box */}
                {showNarration && (
                  <motion.div
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.5 }}
                    className="absolute bottom-20 left-4 right-4 md:left-8 md:right-8 md:max-w-2xl"
                  >
                    <div className="bg-gradient-to-r from-amber-950/95 to-amber-900/90 backdrop-blur-md rounded-xl px-5 py-4 border border-[#D4AF37]/20 shadow-2xl">
                      <p className="text-sm md:text-base text-amber-100/90 leading-relaxed">{panel.narration}</p>
                    </div>
                  </motion.div>
                )}
              </>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Navigation overlays */}
        {!isFirstPanel && (
          <button
            onClick={goPrev}
            className="absolute left-0 top-0 bottom-0 w-1/5 flex items-center justify-start pl-2 group z-30"
            aria-label="Previous panel"
          >
            <div className="w-10 h-10 rounded-full bg-black/30 backdrop-blur-sm flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
              <ChevronLeft className="w-6 h-6" />
            </div>
          </button>
        )}
        {!isLastPanel && (
          <button
            onClick={goNext}
            className="absolute right-0 top-0 bottom-0 w-1/5 flex items-center justify-end pr-2 group z-30"
            aria-label="Next panel"
          >
            <div className="w-10 h-10 rounded-full bg-black/30 backdrop-blur-sm flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
              <ChevronRight className="w-6 h-6" />
            </div>
          </button>
        )}

        {/* End screen */}
        {isLastPanel && (
          <div className="absolute bottom-24 left-0 right-0 flex justify-center z-30">
            <button
              onClick={() => setCurrentView('cover')}
              className="px-6 py-3 bg-gradient-to-r from-[#D4AF37] to-amber-600 text-black font-bold rounded-xl hover:from-[#D4AF37]/90 hover:to-amber-500 transition-all shadow-2xl shadow-[#D4AF37]/20"
            >
              ✨ Finished — Back to Cover
            </button>
          </div>
        )}
      </div>

      {/* Bottom bar with progress */}
      <div className="flex-shrink-0 bg-black/90 backdrop-blur-sm border-t border-white/5 px-4 py-2">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[10px] text-white/40">
            Panel {currentGlobalPanel + 1} of {totalPanels}
          </span>
          <div className="flex items-center gap-1">
            {CHAPTERS.map((ch, ci) => (
              <button
                key={ci}
                onClick={() => { setCurrentChapter(ci); setCurrentPanel(0); }}
                className={`px-2 py-0.5 rounded text-[10px] font-bold transition-colors ${
                  ci === currentChapter
                    ? 'bg-blue-500/30 text-blue-400'
                    : ci < currentChapter
                      ? 'bg-white/5 text-white/30'
                      : 'text-white/20 hover:text-white/40'
                }`}
              >
                CH{ch.number}
              </button>
            ))}
          </div>
          <span className="text-[10px] text-white/30">←/→ or tap edges</span>
        </div>
        {/* Progress bar */}
        <div className="h-1 bg-white/5 rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-gradient-to-r from-blue-500 via-purple-500 to-[#D4AF37] rounded-full"
            initial={false}
            animate={{ width: `${((currentGlobalPanel + 1) / totalPanels) * 100}%` }}
            transition={{ duration: 0.3 }}
          />
        </div>
      </div>
    </div>
  );
}
