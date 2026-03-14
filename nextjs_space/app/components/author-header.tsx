"use client";
import { signOut, useSession } from 'next-auth/react';
import Link from 'next/link';
import Image from 'next/image';
import { LogOut, BookOpen, LayoutDashboard, User, PenTool } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';

export function AuthorHeader() {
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
    <header className="sticky top-0 z-50 bg-[#0a0a0a]/90 backdrop-blur-xl border-b border-gold-500/20">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link href="/author" className="flex items-center gap-2.5">
          <div className="w-9 h-9 relative flex-shrink-0">
            <Image src="/hummingbird-logo.png" alt="Semona's Dreams hummingbird logo" fill className="object-contain drop-shadow-[0_0_6px_rgba(212,175,55,0.4)]" sizes="36px" />
          </div>
          <div className="flex flex-col">
            <span className="text-lg font-semibold text-white tracking-wide font-formal leading-tight">Semona&apos;s Dreams</span>
            <span className="text-[10px] uppercase tracking-[0.2em] text-gold-400 font-formal font-medium">Author Portal</span>
          </div>
        </Link>
        <nav className="hidden md:flex items-center gap-1">
          <Link href="/author" className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-formal font-medium text-platinum-400 hover:text-white hover:bg-white/5 transition-all">
            <LayoutDashboard className="w-4 h-4" /> Dashboard
          </Link>
          <Link href="/author/books" className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-formal font-medium text-platinum-400 hover:text-white hover:bg-white/5 transition-all">
            <BookOpen className="w-4 h-4" /> My Books
          </Link>
          <Link href="/author/upload" className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-formal font-medium text-platinum-400 hover:text-white hover:bg-white/5 transition-all">
            <PenTool className="w-4 h-4" /> Upload New
          </Link>
        </nav>
        <div className="relative" ref={menuRef}>
          <button onClick={() => setMenuOpen(!menuOpen)} className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-white/5 transition-all">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-gold-400 to-gold-600 flex items-center justify-center">
              <User className="w-4 h-4 text-black" />
            </div>
            <span className="text-sm text-platinum-300 hidden md:block font-formal font-medium">{session?.user?.name ?? session?.user?.email ?? 'Author'}</span>
          </button>
          {menuOpen && (
            <div className="absolute right-0 top-12 w-56 bg-[#111111] rounded-xl shadow-2xl border border-white/10 py-2 animate-fade-in">
              <div className="px-4 py-2 border-b border-white/5">
                <p className="text-sm font-medium text-white font-formal">{session?.user?.name ?? 'Author'}</p>
                <p className="text-xs text-platinum-500 truncate font-formal">{session?.user?.email ?? ''}</p>
                <span className="inline-block mt-1 px-2 py-0.5 rounded text-[10px] uppercase tracking-wider bg-gold-500/20 text-gold-400 font-formal font-semibold">Author</span>
              </div>
              <Link href="/author" onClick={() => setMenuOpen(false)} className="flex items-center gap-2 px-4 py-2 text-sm font-formal font-medium text-platinum-400 hover:bg-white/5 md:hidden">
                <LayoutDashboard className="w-4 h-4" /> Dashboard
              </Link>
              <Link href="/author/books" onClick={() => setMenuOpen(false)} className="flex items-center gap-2 px-4 py-2 text-sm font-formal font-medium text-platinum-400 hover:bg-white/5 md:hidden">
                <BookOpen className="w-4 h-4" /> My Books
              </Link>
              <Link href="/author/upload" onClick={() => setMenuOpen(false)} className="flex items-center gap-2 px-4 py-2 text-sm font-formal font-medium text-platinum-400 hover:bg-white/5 md:hidden">
                <PenTool className="w-4 h-4" /> Upload New
              </Link>
              <button onClick={() => signOut({ callbackUrl: '/' })} className="flex items-center gap-2 px-4 py-2 text-sm font-formal font-medium text-red-400 hover:bg-red-500/10 w-full">
                <LogOut className="w-4 h-4" /> Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
