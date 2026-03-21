import { Metadata } from 'next';
import { FullMovieListContent } from './full-movie-list-content';

export const metadata: Metadata = {
  title: 'Full Movies - Semona\'s Dreams',
  description: 'Your full-length AI movie adaptations — studio-tier exclusive feature.',
};

export default function FullMoviePage() {
  return <FullMovieListContent />;
}
