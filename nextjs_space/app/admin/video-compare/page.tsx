'use client';

import { useState } from 'react';
import { Play, Maximize2, ArrowLeft, Crown, Zap } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';

export default function VideoComparePage() {
  const [activeVideo, setActiveVideo] = useState<'higgsfield' | 'luma' | null>(null);

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white">
      {/* Header */}
      <div className="border-b border-white/10 bg-black/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center gap-4">
          <Link href="/admin/social" className="text-white/60 hover:text-white transition">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-lg font-bold text-[#D4AF37]">Video Provider Comparison</h1>
            <p className="text-xs text-white/50">Same scene, different AI providers — tap to play fullscreen</p>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 py-6 space-y-8">
        {/* Source Image */}
        <div className="rounded-xl border border-white/10 bg-white/5 p-4">
          <h3 className="text-sm font-medium text-white/70 mb-3 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-blue-400" />
            Source Image — Fall of the House of Usher
          </h3>
          <div className="relative aspect-video rounded-lg overflow-hidden bg-black">
            <Image
              src="https://abacusai-apps-457629d6e8b1bd5f26699030-us-west-2.s3.us-west-2.amazonaws.com/30368/public/uploads/1773815791867-scene_cmmvo2odt000wmb08ygbylyov_0.png"
              alt="Fall of the House of Usher — dark forest path scene used as source for AI video generation"
              fill
              className="object-cover"
            />
          </div>
          <p className="text-xs text-white/40 mt-2">
            Prompt: &quot;A slow cinematic push-in through a dark crumbling gothic mansion. Dust particles drift in amber candlelight as shadows dance on decaying walls. Atmospheric fog rolls across the stone floor.&quot;
          </p>
        </div>

        {/* Video Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Higgsfield */}
          <div className="rounded-xl border border-white/10 bg-white/5 overflow-hidden">
            <div className="p-4 border-b border-white/10 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-[#D4AF37] flex items-center gap-2">
                  <Zap className="w-4 h-4" />
                  Higgsfield AI
                </h3>
                <p className="text-xs text-white/50 mt-0.5">via Segmind · dop-preview model</p>
              </div>
              <span className="text-xs bg-amber-500/20 text-amber-300 px-2 py-1 rounded-full">
                ~$0.16–$0.70
              </span>
            </div>
            <div className="relative aspect-video bg-black">
              <video
                src="/higgsfield_test.mp4"
                controls
                playsInline
                preload="metadata"
                poster="https://abacusai-apps-457629d6e8b1bd5f26699030-us-west-2.s3.us-west-2.amazonaws.com/30368/public/uploads/1773815791867-scene_cmmvo2odt000wmb08ygbylyov_0.png"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="p-3 text-xs text-white/50 space-y-1">
              <p>⏱ Generation time: ~150 seconds</p>
              <p>📐 Re-interprets scene creatively</p>
              <p>🎬 Smooth cinematic motion</p>
            </div>
          </div>

          {/* Luma */}
          <div className="rounded-xl border border-white/10 bg-white/5 overflow-hidden">
            <div className="p-4 border-b border-white/10 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-purple-400 flex items-center gap-2">
                  <Crown className="w-4 h-4" />
                  Luma AI
                </h3>
                <p className="text-xs text-white/50 mt-0.5">ray-flash-2 model</p>
              </div>
              <span className="text-xs bg-purple-500/20 text-purple-300 px-2 py-1 rounded-full">
                ~$0.24
              </span>
            </div>
            <div className="relative aspect-video bg-black flex items-center justify-center">
              {typeof window !== 'undefined' && document.querySelector('video[src="/luma_test.mp4"]') ? null : null}
              <video
                src="/luma_test.mp4"
                controls
                playsInline
                preload="metadata"
                poster="https://abacusai-apps-457629d6e8b1bd5f26699030-us-west-2.s3.us-west-2.amazonaws.com/30368/public/uploads/1773815791867-scene_cmmvo2odt000wmb08ygbylyov_0.png"
                className="w-full h-full object-contain"
                onError={(e) => {
                  const target = e.currentTarget;
                  const parent = target.parentElement;
                  if (parent) {
                    const msg = parent.querySelector('.luma-pending');
                    if (msg) (msg as HTMLElement).style.display = 'flex';
                  }
                }}
              />
              <div className="luma-pending absolute inset-0 flex-col items-center justify-center gap-3 text-white/50 hidden" style={{ display: 'none' }}>
                <div className="animate-spin w-8 h-8 border-2 border-purple-400/30 border-t-purple-400 rounded-full" />
                <p className="text-sm">Luma video generating...</p>
                <p className="text-xs text-white/30">Takes ~60-90 seconds. Refresh page to check.</p>
              </div>
            </div>
            <div className="p-3 text-xs text-white/50 space-y-1">
              <p>⏱ Generation time: ~60–90 seconds</p>
              <p>📐 Animates the actual source image</p>
              <p>🎬 Faithful to original scene</p>
            </div>
          </div>
        </div>

        {/* Decision Guide */}
        <div className="rounded-xl border border-[#D4AF37]/30 bg-[#D4AF37]/5 p-6">
          <h3 className="font-bold text-[#D4AF37] mb-3">💡 What to Look For</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm text-white/70">
            <div>
              <p className="font-medium text-white mb-1">Higgsfield Strengths</p>
              <ul className="space-y-1 text-xs">
                <li>• More creative / dramatic interpretation</li>
                <li>• Great for social media & marketing</li>
                <li>• Can produce unexpected cinematic results</li>
              </ul>
            </div>
            <div>
              <p className="font-medium text-white mb-1">Luma Strengths</p>
              <ul className="space-y-1 text-xs">
                <li>• Faithfully animates the source image</li>
                <li>• Faster generation (~60s vs ~150s)</li>
                <li>• More predictable, cheaper ($0.24)</li>
              </ul>
            </div>
          </div>
          <p className="text-xs text-white/40 mt-4">
            Current order: Luma → Higgsfield → Kling. If you prefer Higgsfield quality, I can swap them.
          </p>
        </div>
      </div>
    </div>
  );
}
