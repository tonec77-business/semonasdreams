"use client";
import { signOut, useSession } from 'next-auth/react';
import Link from 'next/link';
import Image from 'next/image';
import { LogOut, BookOpen, LayoutDashboard, User, Sparkles, Users, MessageCircle, Gift, Film, Layers, GitBranch, Menu, X, DollarSign, Library, Trophy } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';

const navLinks = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, color: 'text-platinum-400' },
  { href: '/books', label: 'My Books', icon: BookOpen, color: 'text-platinum-400' },
  { href: '/site-library', label: 'Site Library', icon: Library, color: 'text-purple-400' },
  { href: '/book-club', label: 'Book Club', icon: Users, color: 'text-platinum-400' },
  { href: '/create', label: 'Create', icon: Sparkles, color: 'text-gold-400' },
  { href: '/director', label: 'Director', icon: Film, color: 'text-platinum-400' },
  { href: '/what-if', label: 'What If', icon: GitBranch, color: 'text-purple-400' },
  { href: '/workspace', label: 'Collab', icon: Layers, color: 'text-platinum-400' },
  { href: '/challenges', label: 'Challenges', icon: Trophy, color: 'text-gold-400' },
  { href: '/friends', label: 'Friends', icon: MessageCircle, color: 'text-platinum-400' },
  { href: '/pricing', label: 'Pricing', icon: DollarSign, color: 'text-platinum-400' },
];

export function Header() {
  const { data: session } = useSession() || {};
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handle(e: MouseEvent) {
      if (menuRef?.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    }
    document.addEventListener('mousedown', handle);
    return () => document.removeEventListener('mousedown', handle);
  }, []);

  // Close mobile nav on route change
  useEffect(() => {
    if (mobileNavOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [mobileNavOpen]);

  return (
    <header className="sticky top-0 z-50 bg-[#0a0a0a]/90 backdrop-blur-xl border-b border-white/5">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        {/* Mobile hamburger */}
        <button
          onClick={() => setMobileNavOpen(!mobileNavOpen)}
          className="md:hidden flex items-center justify-center w-10 h-10 rounded-lg hover:bg-white/5 transition-all mr-1"
          aria-label="Toggle navigation"
        >
          {mobileNavOpen ? (
            <X className="w-6 h-6 text-gold-400" />
          ) : (
            <Menu className="w-6 h-6 text-platinum-300" />
          )}
        </button>

        {/* Brand with hover effect */}
        <Link href="/dashboard" className="flex items-center gap-2 sm:gap-2.5 header-brand-hover group flex-shrink-0">
          <div className="w-8 h-8 sm:w-9 sm:h-9 relative flex-shrink-0 header-logo transition-all duration-300 group-hover:scale-110">
            <Image 
              src="/hummingbird-logo.png" 
              alt="Semona's Dreams hummingbird logo" 
              fill 
              className="object-contain drop-shadow-[0_0_6px_rgba(212,175,55,0.4)] group-hover:drop-shadow-[0_0_12px_rgba(212,175,55,0.8)]" 
              sizes="36px" 
            />
          </div>
          <span className="text-base sm:text-xl font-semibold text-white tracking-wide font-formal header-brand-text transition-all duration-300">
            Semona&apos;s Dreams
          </span>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-1">
          {navLinks.map((link) => (
            <Link 
              key={link.href}
              href={link.href} 
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-formal font-medium ${link.color} header-link-shimmer header-gold-hover`}
            >
              <link.icon className="w-4 h-4 transition-all duration-300" /> {link.label}
            </Link>
          ))}
        </nav>

        {/* User menu */}
        <div className="relative" ref={menuRef}>
          <button 
            onClick={() => setMenuOpen(!menuOpen)} 
            className="flex items-center gap-2 px-2 sm:px-3 py-2 rounded-lg hover:bg-white/5 transition-all group"
          >
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-gold-400 to-gold-600 flex items-center justify-center avatar-gold-hover">
              <User className="w-4 h-4 text-black" />
            </div>
            <span className="text-sm text-platinum-300 hidden md:block font-formal font-medium group-hover:text-gold-400 transition-colors">
              {session?.user?.name ?? session?.user?.email ?? 'Account'}
            </span>
          </button>

          {menuOpen && (
            <div className="absolute right-0 top-12 w-64 sm:w-56 bg-[#111111] rounded-xl shadow-2xl border border-white/10 py-2 animate-fade-in z-[60]">
              {/* User info header */}
              <div className="px-4 py-3 border-b border-white/5">
                <p className="text-base font-medium text-white font-formal">{session?.user?.name ?? 'User'}</p>
                <p className="text-sm text-platinum-500 truncate font-formal">{session?.user?.email ?? ''}</p>
              </div>

              <Link 
                href="/profile" 
                onClick={() => setMenuOpen(false)} 
                className="flex items-center gap-3 px-4 py-3 text-base font-formal font-medium text-platinum-400 dropdown-gold-item"
              >
                <User className="w-5 h-5 transition-all" /> My Profile
              </Link>
              <Link 
                href="/profile#referrals" 
                onClick={() => setMenuOpen(false)} 
                className="flex items-center gap-3 px-4 py-3 text-base font-formal font-medium text-platinum-400 dropdown-gold-item"
              >
                <Gift className="w-5 h-5 transition-all" /> Referrals & Rewards
              </Link>

              {/* Sign out */}
              <div className="border-t border-white/5 mt-1 pt-1">
                <button 
                  onClick={() => signOut({ callbackUrl: '/' })} 
                  className="flex items-center gap-3 px-4 py-3 text-base font-formal font-medium text-red-400 hover:bg-red-500/10 w-full transition-all"
                >
                  <LogOut className="w-5 h-5" /> Sign Out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Mobile slide-out navigation */}
      {mobileNavOpen && (
        <div className="md:hidden fixed inset-0 top-16 z-[55] bg-black/60 backdrop-blur-sm" onClick={() => setMobileNavOpen(false)}>
          <nav 
            className="bg-[#0a0a0a] border-r border-white/10 w-72 h-full overflow-y-auto py-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 pb-3 mb-2 border-b border-white/5">
              <p className="text-lg font-semibold text-gold-400 font-formal">Navigation</p>
            </div>
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileNavOpen(false)}
                className="flex items-center gap-4 px-5 py-4 text-lg font-formal font-medium text-platinum-300 hover:bg-white/5 hover:text-gold-400 transition-all active:bg-white/10"
              >
                <link.icon className="w-6 h-6 text-gold-400/70 flex-shrink-0" />
                <span>{link.label}</span>
              </Link>
            ))}
            <div className="mt-4 pt-4 border-t border-white/5 px-5">
              <Link
                href="/profile"
                onClick={() => setMobileNavOpen(false)}
                className="flex items-center gap-4 py-4 text-lg font-formal font-medium text-platinum-300 hover:text-gold-400 transition-all"
              >
                <User className="w-6 h-6 text-gold-400/70 flex-shrink-0" />
                <span>My Profile</span>
              </Link>
              <Link
                href="/profile#referrals"
                onClick={() => setMobileNavOpen(false)}
                className="flex items-center gap-4 py-4 text-lg font-formal font-medium text-platinum-300 hover:text-gold-400 transition-all"
              >
                <Gift className="w-6 h-6 text-gold-400/70 flex-shrink-0" />
                <span>Referrals</span>
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
