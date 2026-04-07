import type { Metadata } from 'next';
import { ShowcaseContent } from './showcase-content';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: "Showcase - See Books Come to Life",
  description: "Watch classic literature transformed into cinematic movie experiences with AI-generated illustrations, narration, and motion. From Edgar Allan Poe to Washington Irving — see what's possible.",
  openGraph: {
    title: "Showcase | Semona's Dreams",
    description: 'Watch classic literature transformed into cinematic movies with AI. See The Tell-Tale Heart, Sleepy Hollow, and more brought to life.',
    images: [{ url: '/api/og?page=showcase', width: 1200, height: 630, alt: "Semona's Dreams Showcase" }],
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: "Showcase | Semona's Dreams",
    description: 'Watch classic literature transformed into cinematic movies with AI.',
    images: ['/api/og?page=showcase'],
  },
};

export default async function ShowcasePage() {
  let videoJsonLd: object[] = [];
  try {
    const projects = await prisma.project.findMany({
      where: { isFeatured: true, status: 'completed', videoUrl: { not: null } },
      select: {
        id: true, title: true, videoUrl: true, thumbnailUrl: true, updatedAt: true,
        book: { select: { title: true, author: true, description: true, coverImageUrl: true } },
      },
      take: 20,
    });

    videoJsonLd = projects.filter(p => p.videoUrl).map((p) => ({
      '@context': 'https://schema.org',
      '@type': 'VideoObject',
      name: p.title || `${p.book?.title || 'Book'} - AI Cinematic Movie`,
      description: p.book?.description?.slice(0, 200) || `Watch "${p.book?.title || 'this book'}" transformed into a cinematic AI movie with illustrations and narration.`,
      thumbnailUrl: p.thumbnailUrl || p.book?.coverImageUrl || 'https://semonasdreams.com/og-image.png',
      contentUrl: p.videoUrl,
      uploadDate: p.updatedAt.toISOString(),
      publisher: { '@type': 'Organization', name: "Semona's Dreams", url: 'https://semonasdreams.com' },
    }));
  } catch {
    // Skip if DB fails
  }

  return (
    <>
      {videoJsonLd.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(videoJsonLd) }}
        />
      )}
      <ShowcaseContent />
    </>
  );
}
