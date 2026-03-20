import type { Metadata } from 'next';
import { ShowcaseContent } from './showcase-content';

export const metadata: Metadata = {
  title: "Showcase - See Books Come to Life",
  description: "Watch classic literature transformed into cinematic movie experiences with AI-generated illustrations, narration, and motion. From Edgar Allan Poe to Washington Irving — see what's possible.",
  openGraph: {
    title: "Showcase | Semona's Dreams",
    description: 'Watch classic literature transformed into cinematic movies with AI. See The Tell-Tale Heart, Sleepy Hollow, and more brought to life.',
    images: ['/og-image.png'],
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: "Showcase | Semona's Dreams",
    description: 'Watch classic literature transformed into cinematic movies with AI.',
    images: ['/og-image.png'],
  },
};

export default function ShowcasePage() {
  return <ShowcaseContent />;
}
