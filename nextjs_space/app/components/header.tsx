"use client";
import { signOut, useSession } from 'next-auth/react';
import Link from 'next/link';
import Image from 'next/image';
import { LogOut, BookOpen, LayoutDashboard, User, Sparkles, Users, MessageCircle, Gift, Film, Layers, GitBranch, Menu, X, DollarSign, Library, Trophy, ChevronDown, Wand2, Shield, Heart, Clapperboard, HelpCircle, ArrowLeftRight, Camera, PenLine, Compass } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import { useSiteSettings } from '@/hooks/use-site-settings';

const primaryLinks = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, color: 'text-platinum-400' },
  { href: '/create', label: 'Create', icon: Sparkles, color: 'text-gold-400' },
  { href: '/books', label: 'My Books', icon: BookOpen, color: 'text-platinum-400' },
  { href: '/site-library', label: 'Library', icon: Library, color: 'text-purple-400' },
];

/* Explore dropdown — grouped by category */
const exploreGroups = [
  {
    label: 'Create',
    items: [
      { href: '/director', label: 'Director Studio', icon: Film, color: 'text-platinum-400', settingKey: null },
      { href: '/snap', label: 'Snap-a-Page', icon: Camera, color: 'text-[#D4AF37]', settingKey: 'feature_snap' },
      { href: '/full-movie', label: 'Full Movies', icon: Film, color: 'text-amber-400', settingKey: 'feature_full_movie' },
      { href: '/animated', label: 'Animated Stories', icon: Wand2, color: 'text-pink-400', settingKey: 'feature_animated' },
    ],
  },
  {
    label: 'Discover',
    items: [
      { href: '/showcase', label: 'Showcase', icon: Clapperboard, color: 'text-[#D4AF37]', settingKey: 'feature_showcase' },
      { href: '/what-if', label: 'What If', icon: GitBranch, color: 'text-purple-400', settingKey: 'feature_what_if' },
      { href: '/challenges', label: 'Challenges', icon: Trophy, color: 'text-gold-400', settingKey: 'feature_challenges' },
    ],
  },
  {
    label: 'Community',
    items: [
      { href: '/book-club', label: 'Book Club', icon: Users, color: 'text-platinum-400', settingKey: 'feature_book_club' },
      { href: '/workspace', label: 'Collab Studio', icon: Layers, color: 'text-platinum-400', settingKey: 'feature_collab' },
      { href: '/friends', label: 'Friends', icon: MessageCircle, color: 'text-platinum-400', settingKey: 'feature_friends' },
    ],
  },
  {
    label: 'Info',
    items: [
      { href: '/blog', label: 'Blog', icon: PenLine, color: 'text-platinum-400', settingKey: 'feature_blog' },
      { href: '/faq', label: 'FAQ', icon: HelpCircle, color: 'text-platinum-400', settingKey: 'feature_faq' },
      { href: '/compare', label: 'Compare', icon: ArrowLeftRight, color: 'text-platinum-400', settingKey: 'feature_compare' },
      { href: '/pricing', label: 'Pricing', icon: DollarSign, color: 'text-platinum-400', settingKey: 'pricing_page_enabled' },
    ],
  },
];

export function Header() {
  const { data: session } = useSession() || {};
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const moreRef = useRef<HTMLDivElement>(null);
  const siteSettings = useSiteSettings();

  /* Filter explore items based on feature flags from site settings */
  const filteredExploreGroups = exploreGroups.map((group) => ({
    ...group,
    items: group.items.filter((item) => {
      if (!item.settingKey) return true; // no flag = always visible
      return siteSettings[item.settingKey] !== false; // default visible unless explicitly disabled
    }),
  })).filter((group) => group.items.length > 0);

  /* Flat list for mobile nav */
  const allExploreItems = filteredExploreGroups.flatMap((g) => g.items);

  useEffect(() => {
    function handle(e: MouseEvent) {
      if (menuRef?.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
      if (moreRef?.current && !moreRef.current.contains(e.target as Node)) setMoreOpen(false);
    }
    document.addEventListener('mousedown', handle);
    return () => document.removeEventListener('mousedown', handle);
  }, []);

  // Lock body scroll when mobile nav is open
  useEffect(() => {
    if (mobileNavOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [mobileNavOpen]);

  return (
    <>
    <header className="sticky top-0 z-50 bg-[#0a0a0a]/95 backdrop-blur-xl border-b border-white/5">
      {/* Increased mobile height: h-14 → h-16 on mobile, stays h-16 on desktop */}
      <div className="max-w-6xl mx-auto px-3 sm:px-4 h-16 flex items-center justify-between gap-2">
        {/* Mobile hamburger — larger touch target */}
        <button
          onClick={() => setMobileNavOpen(!mobileNavOpen)}
          className="md:hidden flex items-center justify-center w-12 h-12 rounded-xl hover:bg-white/10 active:bg-white/15 transition-all flex-shrink-0"
          aria-label="Toggle navigation"
        >
          {mobileNavOpen ? (
            <X className="w-7 h-7 text-gold-400" />
          ) : (
            <Menu className="w-7 h-7 text-platinum-200" />
          )}
        </button>

        {/* Brand with hover effect */}
        <Link href="/dashboard" className="flex items-center gap-2 sm:gap-2.5 header-brand-hover group flex-shrink-0 min-w-0">
          <div className="w-9 h-9 sm:w-9 sm:h-9 relative flex-shrink-0 header-logo transition-all duration-300 group-hover:scale-110">
            <Image 
              src="/hummingbird-logo.png" 
              alt="Semona's Dreams hummingbird logo" 
              fill 
              className="object-contain drop-shadow-[0_0_6px_rgba(212,175,55,0.4)] group-hover:drop-shadow-[0_0_12px_rgba(212,175,55,0.8)]" 
              sizes="36px" 
            />
          </div>
          <span className="text-lg sm:text-xl font-semibold text-white tracking-wide font-formal header-brand-text transition-all duration-300 truncate">
            Semona&apos;s Dreams
          </span>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-0.5 flex-1 justify-center min-w-0">
          {primaryLinks.map((link) => (
            <Link 
              key={link.href}
              href={link.href} 
              className={`flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-formal font-medium ${link.color} header-link-shimmer header-gold-hover whitespace-nowrap`}
            >
              <link.icon className="w-3.5 h-3.5 transition-all duration-300" /> {link.label}
            </Link>
          ))}
          {/* Explore dropdown — grouped */}
          <div className="relative" ref={moreRef}>
            <button
              onClick={() => setMoreOpen(!moreOpen)}
              className="flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-formal font-medium text-platinum-400 header-link-shimmer header-gold-hover whitespace-nowrap"
            >
              <Compass className="w-3.5 h-3.5" /> Explore <ChevronDown className={`w-3 h-3 transition-transform ${moreOpen ? 'rotate-180' : ''}`} />
            </button>
            {moreOpen && (
              <div className="absolute right-0 md:left-0 top-10 w-64 bg-[#111111] rounded-xl shadow-2xl border border-white/10 py-2 animate-fade-in z-[60] max-h-[75vh] overflow-y-auto">
                {filteredExploreGroups.map((group, gi) => (
                  <div key={group.label}>
                    {gi > 0 && <div className="border-t border-white/5 my-1" />}
                    <p className="px-4 pt-2 pb-1 text-[10px] font-bold uppercase tracking-widest text-platinum-600">{group.label}</p>
                    {group.items.map((link) => (
                      <Link
                        key={link.href}
                        href={link.href}
                        onClick={() => setMoreOpen(false)}
                        className={`flex items-center gap-3 px-4 py-2.5 text-sm font-formal font-medium ${link.color} hover:bg-white/5 hover:text-gold-400 transition-all`}
                      >
                        <link.icon className="w-4 h-4" /> {link.label}
                      </Link>
                    ))}
                  </div>
                ))}
              </div>
            )}
          </div>
        </nav>

        {/* User menu — larger touch area on mobile */}
        <div className="relative flex-shrink-0" ref={menuRef}>
          <button 
            onClick={() => setMenuOpen(!menuOpen)} 
            className="flex items-center gap-2 px-2 sm:px-3 py-1.5 rounded-xl hover:bg-white/10 active:bg-white/15 transition-all group min-h-[44px]"
          >
            <div className="w-10 h-10 sm:w-8 sm:h-8 rounded-full bg-gradient-to-br from-gold-400 to-gold-600 flex items-center justify-center avatar-gold-hover ring-2 ring-gold-400/30">
              <User className="w-5 h-5 sm:w-4 sm:h-4 text-black" />
            </div>
            <div className="hidden md:flex flex-col items-start">
              <span className="text-sm text-platinum-300 font-formal font-medium group-hover:text-gold-400 transition-colors leading-tight">
                {session?.user?.name ?? session?.user?.email ?? 'Account'}
              </span>
              <span className="text-[10px] text-gold-400/60 font-formal tracking-wider uppercase leading-tight">Profile</span>
            </div>
          </button>

          {menuOpen && (
            <div className="absolute right-0 top-14 w-72 sm:w-60 bg-[#111111] rounded-xl shadow-2xl border border-white/10 py-2 animate-fade-in z-[60]">
              {/* User info header */}
              <div className="px-4 py-3 border-b border-white/5">
                <p className="text-base font-medium text-white font-formal">{session?.user?.name ?? 'User'}</p>
                <p className="text-sm text-platinum-500 truncate font-formal">{session?.user?.email ?? ''}</p>
              </div>

              <Link 
                href="/profile" 
                onClick={() => setMenuOpen(false)} 
                className="flex items-center gap-3 px-4 py-3.5 text-base font-formal font-medium text-platinum-400 dropdown-gold-item"
              >
                <User className="w-5 h-5 transition-all" /> My Profile
              </Link>
              <Link 
                href="/profile#referrals" 
                onClick={() => setMenuOpen(false)} 
                className="flex items-center gap-3 px-4 py-3.5 text-base font-formal font-medium text-platinum-400 dropdown-gold-item"
              >
                <Gift className="w-5 h-5 transition-all" /> Referrals & Rewards
              </Link>

              {/* Admin link — only for admin role */}
              {(session?.user as { role?: string })?.role === 'admin' && (
                <Link 
                  href="/admin/users" 
                  onClick={() => setMenuOpen(false)} 
                  className="flex items-center gap-3 px-4 py-3.5 text-base font-formal font-medium text-red-400 dropdown-gold-item"
                >
                  <Shield className="w-5 h-5 transition-all" /> Admin Panel
                </Link>
              )}

              {/* Sign out */}
              <div className="border-t border-white/5 mt-1 pt-1">
                <button 
                  onClick={() => signOut({ callbackUrl: '/' })} 
                  className="flex items-center gap-3 px-4 py-3.5 text-base font-formal font-medium text-red-400 hover:bg-red-500/10 w-full transition-all"
                >
                  <LogOut className="w-5 h-5" /> Sign Out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

    </header>

    {/* Mobile slide-out navigation — OUTSIDE header to avoid stacking context trap */}
    {mobileNavOpen && (
      <div className="md:hidden fixed inset-0 top-16 z-[999] bg-black/60 backdrop-blur-sm" onClick={() => setMobileNavOpen(false)}>
        <nav 
          className="bg-[#0a0a0a] border-r border-white/10 w-[85vw] max-w-[320px] h-full overflow-y-auto py-4 shadow-2xl animate-slide-in-left"
          onClick={(e) => e.stopPropagation()}
        >
          {/* User card at top of mobile nav */}
          <div className="px-5 pb-4 mb-3 border-b border-white/10">
            <Link
              href="/profile"
              onClick={() => setMobileNavOpen(false)}
              className="flex items-center gap-3 py-2"
            >
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-gold-400 to-gold-600 flex items-center justify-center ring-2 ring-gold-400/40 flex-shrink-0">
                <User className="w-6 h-6 text-black" />
              </div>
              <div className="min-w-0">
                <p className="text-base font-semibold text-white font-formal truncate">{session?.user?.name ?? 'User'}</p>
                <p className="text-sm text-gold-400 font-formal">View Profile →</p>
              </div>
            </Link>
          </div>

          {/* Primary links */}
          {primaryLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setMobileNavOpen(false)}
              className="flex items-center gap-4 px-5 py-4 text-[17px] font-formal font-medium text-platinum-200 hover:bg-white/5 hover:text-gold-400 transition-all active:bg-white/10"
            >
              <link.icon className="w-6 h-6 text-gold-400/70 flex-shrink-0" />
              <span>{link.label}</span>
            </Link>
          ))}

          {/* Explore section */}
          <div className="mt-2 pt-2 border-t border-white/10">
            <p className="px-5 pt-3 pb-1 text-[11px] font-bold uppercase tracking-widest text-platinum-600">Explore</p>
          </div>
          {filteredExploreGroups.map((group) => (
            <div key={group.label}>
              <p className="px-5 pt-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-gold-400/50">{group.label}</p>
              {group.items.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileNavOpen(false)}
                  className="flex items-center gap-4 px-5 py-3.5 text-[16px] font-formal font-medium text-platinum-300 hover:bg-white/5 hover:text-gold-400 transition-all active:bg-white/10"
                >
                  <link.icon className="w-5 h-5 text-gold-400/50 flex-shrink-0" />
                  <span>{link.label}</span>
                </Link>
              ))}
            </div>
          ))}

          <div className="mt-4 pt-4 border-t border-white/10 px-5">
            <Link
              href="/profile#referrals"
              onClick={() => setMobileNavOpen(false)}
              className="flex items-center gap-4 py-4 text-[17px] font-formal font-medium text-platinum-200 hover:text-gold-400 transition-all"
            >
              <Gift className="w-6 h-6 text-gold-400/70 flex-shrink-0" />
              <span>Referrals & Rewards</span>
            </Link>
            {(session?.user as { role?: string })?.role === 'admin' && (
              <Link
                href="/admin/users"
                onClick={() => setMobileNavOpen(false)}
                className="flex items-center gap-4 py-4 text-[17px] font-formal font-medium text-red-400 hover:text-gold-400 transition-all"
              >
                <Shield className="w-6 h-6 text-red-400/70 flex-shrink-0" />
                <span>Admin Panel</span>
              </Link>
            )}
            <button
              onClick={() => { setMobileNavOpen(false); signOut({ callbackUrl: '/' }); }}
              className="flex items-center gap-4 py-4 text-[17px] font-formal font-medium text-red-400 hover:text-red-300 transition-all w-full"
            >
              <LogOut className="w-6 h-6 flex-shrink-0" />
              <span>Sign Out</span>
            </button>
          </div>
        </nav>
      </div>
    )}
    </>
  );
}