import type { Metadata } from 'next';
import { SiteLibraryContent } from './site-library-content';

export const metadata: Metadata = {
  title: "Classic Library - Semona's Dreams",
  description: 'Browse 100+ public domain classics ready to be transformed into cinematic movies. From Pride and Prejudice to The Great Gatsby — watch literature come alive.',
  openGraph: {
    title: "Classic Book Library | Semona's Dreams",
    description: 'Explore 100+ timeless classics ready for AI-powered cinematic transformation.',
    images: ['/og-image.png'],
  },
  twitter: {
    card: 'summary_large_image',
    title: "Classic Book Library | Semona's Dreams",
    description: 'Explore 100+ timeless classics ready for AI-powered cinematic transformation.',
    images: ['/og-image.png'],
  },
};

export default function SiteLibraryPage() {
  return <SiteLibraryContent />;
}
