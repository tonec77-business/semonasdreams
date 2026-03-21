import { Metadata } from 'next';
import { FullMovieDetailContent } from './full-movie-detail-content';

export const metadata: Metadata = {
  title: 'Full Movie - Semona\'s Dreams',
  description: 'Watch and manage your full-length AI movie adaptation.',
};

export default function FullMovieDetailPage() {
  return <FullMovieDetailContent />;
}
