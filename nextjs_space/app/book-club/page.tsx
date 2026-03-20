import type { Metadata } from 'next';
import { BookClubContent } from './book-club-content';

export const metadata: Metadata = {
  title: "Book Club - Semona's Dreams",
  description: 'Join community book clubs and experience stories together. Discuss, create, and share cinematic adaptations with fellow book lovers.',
  openGraph: {
    title: "Book Club | Semona's Dreams",
    description: 'Join community book clubs and experience stories together through cinematic AI adaptations.',
    images: ['/og-image.png'],
  },
  twitter: {
    card: 'summary_large_image',
    title: "Book Club | Semona's Dreams",
    description: 'Join community book clubs and experience stories together.',
    images: ['/og-image.png'],
  },
};

export default function BookClubPage() {
  return <BookClubContent />;
}
