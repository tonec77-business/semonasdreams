import type { Metadata } from 'next';
import { getAllBlogPosts } from '@/lib/blog-data';
import { BlogListContent } from './blog-list-content';

export const metadata: Metadata = {
  title: "Blog - Semona's Dreams",
  description: 'Explore articles about AI filmmaking, book-to-movie technology, storytelling tips, and the future of creative AI. Learn how to transform books into cinematic experiences.',
  openGraph: {
    title: "Blog - Semona's Dreams",
    description: 'Articles about AI filmmaking, book-to-movie technology, and the future of creative storytelling.',
    type: 'website',
    images: ['/og-image.png'],
  },
  twitter: {
    card: 'summary_large_image',
    title: "Blog - Semona's Dreams",
    description: 'Articles about AI filmmaking, book-to-movie technology, and the future of creative storytelling.',
  },
};

export default function BlogPage() {
  const posts = getAllBlogPosts();
  return <BlogListContent posts={posts} />;
}
