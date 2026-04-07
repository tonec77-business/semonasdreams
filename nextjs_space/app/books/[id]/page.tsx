import type { Metadata } from 'next';
import { prisma } from '@/lib/prisma';
import { BookDetailContent } from './book-detail-content';

export const dynamic = 'force-dynamic';

interface Props {
  params: { id: string };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  try {
    const book = await prisma.book.findUnique({
      where: { id: params.id },
      select: { title: true, author: true, description: true, coverImageUrl: true, genre: true },
    });

    if (!book) {
      return {
        title: "Book Not Found - Semona's Dreams",
      };
    }

    const title = `${book.title}${book.author && book.author !== 'Unknown' ? ` by ${book.author}` : ''} | Watch as AI Movie - Semona's Dreams`;
    const genreLabel = book.genre ? ` ${book.genre}` : '';
    const authorLabel = book.author && book.author !== 'Unknown' ? ` by ${book.author}` : '';
    const description = book.description
      ? book.description.slice(0, 160)
      : `Watch "${book.title}"${authorLabel} transformed into a cinematic AI movie.${genreLabel ? ` Genre: ${genreLabel.trim()}.` : ''} Experience AI-generated illustrations, narration & motion on Semona's Dreams.`;
    const images = [{ url: `/api/og?book=${params.id}`, width: 1200, height: 630, alt: `${book.title} - AI Movie` }];

    const keywords = [
      book.title,
      book.author && book.author !== 'Unknown' ? book.author : null,
      book.genre,
      'AI movie',
      'book to movie',
      'AI storytelling',
      'cinematic book',
      "Semona's Dreams",
    ].filter(Boolean) as string[];

    return {
      title,
      description,
      keywords,
      openGraph: {
        title: `${book.title}${book.author && book.author !== 'Unknown' ? ` by ${book.author}` : ''}`,
        description,
        images,
        type: 'article',
      },
      twitter: {
        card: 'summary_large_image',
        title: `${book.title}${book.author ? ` by ${book.author}` : ''}`,
        description,
        images,
      },
    };
  } catch {
    return {
      title: "Semona's Dreams",
    };
  }
}

export default async function BookDetailPage({ params }: Props) {
  let jsonLd: Record<string, any> | null = null;
  try {
    const book = await prisma.book.findUnique({
      where: { id: params.id },
      select: { title: true, author: true, description: true, coverImageUrl: true, genre: true, createdAt: true, updatedAt: true, totalChapters: true },
    });

    if (book) {
      jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'Book',
        name: book.title,
        author: book.author ? { '@type': 'Person', name: book.author } : undefined,
        description: book.description || `Experience "${book.title}" as a cinematic movie with AI-generated illustrations and narration.`,
        genre: book.genre || undefined,
        image: book.coverImageUrl || 'https://semonasdreams.com/og-image.png',
        numberOfPages: book.totalChapters > 1 ? book.totalChapters : undefined,
        url: `https://semonasdreams.com/books/${params.id}`,
        publisher: {
          '@type': 'Organization',
          name: "Semona's Dreams",
          url: 'https://semonasdreams.com',
        },
        datePublished: book.createdAt.toISOString(),
        dateModified: book.updatedAt.toISOString(),
      };
    }
  } catch {
    // Skip JSON-LD if DB fails
  }

  return (
    <>
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      )}
      <BookDetailContent />
    </>
  );
}
