import { Suspense } from 'react';
import { ProjectContent } from './project-content';

export default function ProjectPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center min-h-screen bg-[#0a0a0a]"><div className="w-8 h-8 border-2 border-gold-400 border-t-transparent rounded-full animate-spin" /></div>}>
      <ProjectContent />
    </Suspense>
  );
}