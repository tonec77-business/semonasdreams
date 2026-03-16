import { Suspense } from 'react';
import { ChallengeDetailContent } from './challenge-detail-content';

export default function ChallengeDetailPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-obsidian-950 flex items-center justify-center"><div className="w-8 h-8 border-2 border-gold-400 border-t-transparent rounded-full animate-spin" /></div>}>
      <ChallengeDetailContent />
    </Suspense>
  );
}
