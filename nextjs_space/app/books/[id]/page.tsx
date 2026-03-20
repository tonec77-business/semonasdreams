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

    const title = `${book.title}${book.author ? ` by ${book.author}` : ''} - Semona's Dreams`;
    const description = book.description
      ? book.description.slice(0, 160)
      : `Experience "${book.title}" as a cinematic movie with AI-generated illustrations, narration, and motion on Semona's Dreams.`;
    const images = book.coverImageUrl ? [book.coverImageUrl] : ['/og-image.png'];

    return {
      title,
      description,
      openGraph: {
        title: `${book.title}${book.author ? ` by ${book.author}` : ''}`,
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

export default function BookDetailPage() {
  return <BookDetailContent />;
}
