"use client";
import { signOut, useSession } from 'next-auth/react';
import Link from 'next/link';
import { Film, LogOut, BookOpen, LayoutDashboard, User } from 'lucide-react';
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
    <header className="sticky top-0 z-50 glass-card border-b border-purple-500/10">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link href="/dashboard" className="flex items-center gap-2">
          <Film className="w-7 h-7 text-purple-400" />
          <span className="text-xl font-bold gradient-text">BookToMovie</span>
        </Link>
        <nav className="hidden md:flex items-center gap-1">
          <Link href="/dashboard" className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm text-gray-300 hover:text-white hover:bg-white/5 transition-all">
            <LayoutDashboard className="w-4 h-4" /> Dashboard
          </Link>
          <Link href="/books" className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm text-gray-300 hover:text-white hover:bg-white/5 transition-all">
            <BookOpen className="w-4 h-4" /> My Books
          </Link>
        </nav>
        <div className="relative" ref={menuRef}>
          <button onClick={() => setMenuOpen(!menuOpen)} className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-white/5 transition-all">
            <div className="w-8 h-8 rounded-full bg-purple-600 flex items-center justify-center">
              <User className="w-4 h-4 text-white" />
            </div>
            <span className="text-sm text-gray-300 hidden md:block">{session?.user?.name ?? session?.user?.email ?? 'Account'}</span>
          </button>
          {menuOpen && (
            <div className="absolute right-0 top-12 w-56 glass-card rounded-xl shadow-2xl border border-purple-500/20 py-2 animate-fade-in">
              <div className="px-4 py-2 border-b border-gray-700/50">
                <p className="text-sm font-medium">{session?.user?.name ?? 'User'}</p>
                <p className="text-xs text-gray-500 truncate">{session?.user?.email ?? ''}</p>
              </div>
              <Link href="/dashboard" onClick={() => setMenuOpen(false)} className="flex items-center gap-2 px-4 py-2 text-sm text-gray-300 hover:bg-white/5 md:hidden">
                <LayoutDashboard className="w-4 h-4" /> Dashboard
              </Link>
              <Link href="/books" onClick={() => setMenuOpen(false)} className="flex items-center gap-2 px-4 py-2 text-sm text-gray-300 hover:bg-white/5 md:hidden">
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
