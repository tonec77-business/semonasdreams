import type { Metadata } from 'next';
import { getBlogPost, getAllBlogPosts } from '@/lib/blog-data';
import { notFound } from 'next/navigation';
import { BlogArticleContent } from './blog-article-content';

interface Props {
  params: { slug: string };
}

export function generateStaticParams() {
  const posts = getAllBlogPosts();
  return posts.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = getBlogPost(params.slug);

  if (!post) {
    return { title: "Article Not Found - Semona's Dreams" };
  }

  return {
    title: `${post.title} - Semona's Dreams`,
    description: post.description,
    keywords: post.tags,
    authors: [{ name: post.author }],
    openGraph: {
      title: post.title,
      description: post.description,
      type: 'article',
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt,
      authors: [post.author],
      tags: post.tags,
      images: ['/og-image.png'],
      siteName: "Semona's Dreams",
    },
    twitter: {
      card: 'summary_large_image',
      title: post.title,
      description: post.description,
      images: ['/og-image.png'],
    },
  };
}

export default function BlogArticlePage({ params }: Props) {
  const post = getBlogPost(params.slug);

  if (!post) {
    notFound();
  }

  const allPosts = getAllBlogPosts();
  const relatedPosts = allPosts
    .filter((p) => p.slug !== post.slug)
    .slice(0, 2);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.description,
    image: post.coverImage.startsWith('http')
      ? post.coverImage
      : `https://i.ytimg.com/vi/7Uuoeci7hBU/hqdefault.jpg`,
    author: {
      '@type': 'Organization',
      name: "Semona's Dreams",
      url: 'https://semonasdreams.com',
    },
    publisher: {
      '@type': 'Organization',
      name: "Semona's Dreams",
      logo: {
        '@type': 'ImageObject',
        url: 'https://semonasdreams.com/hummingbird-logo.png',
      },
    },
    datePublished: post.publishedAt,
    dateModified: post.updatedAt,
    mainEntityOfPage: `https://semonasdreams.com/blog/${post.slug}`,
    keywords: post.tags.join(', '),
    inLanguage: 'en-US',
    isPartOf: {
      '@type': 'Blog',
      name: "Semona's Dreams Blog",
      url: 'https://semonasdreams.com/blog',
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <BlogArticleContent post={post} relatedPosts={relatedPosts} />
    </>
  );
}