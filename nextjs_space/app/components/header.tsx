"use client";
import { signOut, useSession } from 'next-auth/react';
import Link from 'next/link';
import { LogOut, BookOpen, LayoutDashboard, User } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';

export function Header() {
  const { data: session } = useSession() || {};
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handle(e: MouseEvent) {
      if (menuRef?.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    }
    document.addEventListener('mousedown', handle);
    return () => document.removeEventListener('mousedown', handle);
  }, []);

  return (
    <header className="sticky top-0 z-50 bg-[#0a0a0a]/90 backdrop-blur-xl border-b border-white/5">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link href="/dashboard" className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-gold-400 to-gold-600 flex items-center justify-center">
            <span className="text-black font-bold text-sm">S</span>
          </div>
          <span className="text-lg font-semibold text-white tracking-tight">Semona&apos;s Dreams</span>
        </Link>
        <nav className="hidden md:flex items-center gap-1">
          <Link href="/dashboard" className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm text-platinum-400 hover:text-white hover:bg-white/5 transition-all">
            <LayoutDashboard className="w-4 h-4" /> Dashboard
          </Link>
          <Link href="/books" className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm text-platinum-400 hover:text-white hover:bg-white/5 transition-all">
            <BookOpen className="w-4 h-4" /> My Books
          </Link>
        </nav>
        <div className="relative" ref={menuRef}>
          <button onClick={() => setMenuOpen(!menuOpen)} className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-white/5 transition-all">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-gold-400 to-gold-600 flex items-center justify-center">
              <User className="w-4 h-4 text-black" />
            </div>
            <span className="text-sm text-platinum-300 hidden md:block">{session?.user?.name ?? session?.user?.email ?? 'Account'}</span>
          </button>
          {menuOpen && (
            <div className="absolute right-0 top-12 w-56 bg-[#111111] rounded-xl shadow-2xl border border-white/10 py-2 animate-fade-in">
              <div className="px-4 py-2 border-b border-white/5">
                <p className="text-sm font-medium text-white">{session?.user?.name ?? 'User'}</p>
                <p className="text-xs text-platinum-500 truncate">{session?.user?.email ?? ''}</p>
              </div>
              <Link href="/dashboard" onClick={() => setMenuOpen(false)} className="flex items-center gap-2 px-4 py-2 text-sm text-platinum-400 hover:bg-white/5 md:hidden">
                <LayoutDashboard className="w-4 h-4" /> Dashboard
              </Link>
              <Link href="/books" onClick={() => setMenuOpen(false)} className="flex items-center gap-2 px-4 py-2 text-sm text-platinum-400 hover:bg-white/5 md:hidden">
                <BookOpen className="w-4 h-4" /> My Books
              </Link>
              <button onClick={() => signOut({ callbackUrl: '/' })} className="flex items-center gap-2 px-4 py-2 text-sm text-red-400 hover:bg-red-500/10 w-full">
                <LogOut className="w-4 h-4" /> Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
