import { Metadata } from 'next';
import { CompareContent } from './compare-content';

export const metadata: Metadata = {
  title: 'Compare - Semona\'s Dreams vs. Competitors',
  description: 'See how Semona\'s Dreams compares to Creatorwood, LTX Studio, Story.com, Lore Machine, Runway, and other AI video platforms. Side-by-side feature and pricing comparison.',
  openGraph: {
    title: 'Compare - Semona\'s Dreams vs. Competitors',
    description: 'Side-by-side comparison of AI book-to-video platforms for authors and creators.',
    images: ['/og-image.png'],
  },
};

export default function ComparePage() {
  return <CompareContent />;
}
