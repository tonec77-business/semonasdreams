import { Metadata } from 'next';
import ComicReader from './comic-reader';

export const metadata: Metadata = {
  title: 'NEXUS PROTOCOL: Guardians of Portland — Comic Book | Semona\'s Dreams',
  description: 'An AI-generated 5-chapter superhero comic book. Five heroes must save Portland, Oregon from a rogue AI threat. Experience dynamic action, cinematic panels, and an immersive reading experience.',
  openGraph: {
    title: 'NEXUS PROTOCOL: Guardians of Portland',
    description: 'AI-generated superhero comic — 5 chapters of explosive action in Portland, OR',
    images: ['/comic/cover.jpg'],
  },
};

export default function PortlandHeroesPage() {
  return <ComicReader />;
}
