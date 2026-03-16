import { Suspense } from 'react';
import { ChallengesContent } from './challenges-content';

export default function ChallengesPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-obsidian-950 flex items-center justify-center"><div className="w-8 h-8 border-2 border-gold-400 border-t-transparent rounded-full animate-spin" /></div>}>
      <ChallengesContent />
    </Suspense>
  );
}
