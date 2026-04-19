import { NextResponse } from 'next/server';
import { getAllBlogPosts } from '@/lib/blog-data';

export const dynamic = 'force-dynamic';

export async function GET() {
  const siteUrl = 'https://semonasdreams.com';
  const blogPosts = getAllBlogPosts();

  const blogSection = blogPosts
    .map((p) => `- [${p.title}](${siteUrl}/blog/${p.slug}): ${p.description}`)
    .join('\n');

  const content = `# Semona's Dreams

> Semona's Dreams is an AI-powered platform that transforms books and written stories into cinematic movie experiences. Authors upload their manuscripts (PDF, TXT, or EPUB), and the platform automatically analyzes the text, generates unique AI illustrations for each scene, creates professional narration, and assembles polished videos with cinematic motion effects. The platform offers subscription tiers (Storyteller at $12.99/mo, Visionary at $29.99/mo, Studio at $59.99/mo), a 50% author revenue share program, and a free first month for new authors. It supports 10+ visual aesthetics, 6 voice styles, Full Movie Mode, a Director Suite for character customization, and a library of 100+ public domain classics.

## Key Pages

- [Home](${siteUrl}): Main landing page — overview of the platform, features, pricing summary, and author onboarding.
- [Pricing](${siteUrl}/pricing): Detailed subscription tiers (Storyteller, Visionary, Studio), annual plans, feature comparison, and credit system.
- [For Authors](${siteUrl}/for-authors): Author-focused page — 50% revenue share, free first month, author analytics dashboard, and how the author program works.
- [FAQ](${siteUrl}/faq): Frequently asked questions covering getting started, pricing, output quality, creative control, rights, and platform details.
- [Compare](${siteUrl}/compare): Side-by-side comparison of Semona's Dreams vs competitors (Lumen5, Creatorwood, etc.) on pricing, features, and output quality.
- [Site Library](${siteUrl}/site-library): Browse 100+ public domain classic books available for free video generation by any user.
- [Showcase](${siteUrl}/showcase): Gallery of AI-generated book-to-movie videos created on the platform.
- [Full Movie Mode](${siteUrl}/full-movie): Studio-tier feature that chains up to 12 chapter videos into a single cohesive film.
- [Blog](${siteUrl}/blog): Articles about AI storytelling, book marketing, author branding, and platform guides.

## Blog Posts

${blogSection}

## About

Semona's Dreams was founded by Antonio Villanueva and inspired by his fiancée Semona — a passionate reader who dreamed of seeing books come alive visually. The golden hummingbird logo represents her spirit: small but powerful, always seeking beauty. The platform is built for authors, storytellers, faith-based creators, educators, and anyone who wants to transform written words into cinematic experiences.

## Contact

- Website: ${siteUrl}
- Support: Available through the platform
`;

  return new NextResponse(content, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=86400, s-maxage=86400',
    },
  });
}
