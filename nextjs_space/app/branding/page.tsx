'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, Download } from 'lucide-react';

export default function BrandingPage() {
  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = '/hummingbird-logo.png';
    link.download = 'semonas-dreams-logo.png';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white">
      {/* Header */}
      <header className="border-b border-[#D4AF37]/20 bg-[#0a0a0a]/95 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3 hover:opacity-80 transition-opacity">
            <ArrowLeft className="w-5 h-5 text-[#D4AF37]" />
            <span className="font-formal text-lg text-[#D4AF37]">Back to Home</span>
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-6 py-16">
        <div className="text-center mb-12">
          <h1 className="font-formal text-4xl md:text-5xl text-[#D4AF37] mb-4">Brand Assets</h1>
          <p className="text-[#E5E4E2]/70 text-lg">Download official Semona's Dreams branding materials</p>
        </div>

        {/* Logo Card */}
        <div className="bg-gradient-to-br from-[#1a1a1a] to-[#0d0d0d] border border-[#D4AF37]/30 rounded-2xl p-8 md:p-12">
          <div className="flex flex-col items-center">
            {/* Logo Preview */}
            <div className="relative w-64 h-64 md:w-80 md:h-80 mb-8">
              <div className="absolute inset-0 bg-[#D4AF37]/10 rounded-full blur-3xl" />
              <Image
                src="/hummingbird-logo.png"
                alt="Semona's Dreams Logo"
                fill
                className="object-contain relative z-10"
                priority
              />
            </div>

            {/* Logo Info */}
            <h2 className="font-formal text-2xl text-[#D4AF37] mb-2">Primary Logo</h2>
            <p className="text-[#E5E4E2]/60 mb-6 text-center max-w-md">
              Golden hummingbird with book - the official Semona's Dreams logo
            </p>

            {/* Download Button */}
            <button
              onClick={handleDownload}
              className="flex items-center gap-3 px-8 py-4 bg-gradient-to-r from-[#D4AF37] to-[#B8960C] text-black font-semibold rounded-xl hover:from-[#E5C048] hover:to-[#D4AF37] transition-all transform hover:scale-105 shadow-lg shadow-[#D4AF37]/20"
            >
              <Download className="w-5 h-5" />
              Download Logo (PNG)
            </button>

            {/* Specs */}
            <div className="mt-8 pt-8 border-t border-[#D4AF37]/20 w-full">
              <h3 className="font-formal text-lg text-[#D4AF37] mb-4 text-center">Specifications</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                <div>
                  <p className="text-[#E5E4E2]/50 text-sm">Format</p>
                  <p className="text-white font-medium">PNG</p>
                </div>
                <div>
                  <p className="text-[#E5E4E2]/50 text-sm">Size</p>
                  <p className="text-white font-medium">1024 × 1024</p>
                </div>
                <div>
                  <p className="text-[#E5E4E2]/50 text-sm">Background</p>
                  <p className="text-white font-medium">Black (#0a0a0a)</p>
                </div>
                <div>
                  <p className="text-[#E5E4E2]/50 text-sm">Primary Color</p>
                  <p className="text-white font-medium">Gold (#D4AF37)</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Brand Colors */}
        <div className="mt-12 bg-gradient-to-br from-[#1a1a1a] to-[#0d0d0d] border border-[#D4AF37]/30 rounded-2xl p-8">
          <h3 className="font-formal text-xl text-[#D4AF37] mb-6 text-center">Brand Colors</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <div className="w-full h-20 rounded-lg bg-[#D4AF37] mb-2" />
              <p className="text-white font-medium">Gold</p>
              <p className="text-[#E5E4E2]/50 text-sm">#D4AF37</p>
            </div>
            <div className="text-center">
              <div className="w-full h-20 rounded-lg bg-[#E5E4E2] mb-2" />
              <p className="text-white font-medium">Platinum</p>
              <p className="text-[#E5E4E2]/50 text-sm">#E5E4E2</p>
            </div>
            <div className="text-center">
              <div className="w-full h-20 rounded-lg bg-[#0a0a0a] border border-[#D4AF37]/30 mb-2" />
              <p className="text-white font-medium">Deep Black</p>
              <p className="text-[#E5E4E2]/50 text-sm">#0a0a0a</p>
            </div>
            <div className="text-center">
              <div className="w-full h-20 rounded-lg bg-[#1a1a1a] border border-[#D4AF37]/30 mb-2" />
              <p className="text-white font-medium">Card Black</p>
              <p className="text-[#E5E4E2]/50 text-sm">#1a1a1a</p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
