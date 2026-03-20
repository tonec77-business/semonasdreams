import type { Metadata } from 'next';
import { ForAuthorsContent } from './for-authors-content';

export const metadata: Metadata = {
  title: "For Authors - Semona's Dreams",
  description: 'Transform your book into a cinematic movie experience with AI. Upload your manuscript, and we\'ll create stunning visuals, narration, and motion — free for your first month.',
  openGraph: {
    title: "For Authors | Semona's Dreams",
    description: 'See your book come to life as a movie. AI-powered illustrations, narration, and cinematic storytelling. Try free for 30 days.',
    images: ['/og-image.png'],
  },
  twitter: {
    card: 'summary_large_image',
    title: "For Authors | Semona's Dreams",
    description: 'See your book come to life as a movie. Try free for 30 days.',
    images: ['/og-image.png'],
  },
};

export default function ForAuthorsPage() {
  return <ForAuthorsContent />;
}
