export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { headers } from 'next/headers';

export async function GET() {
  try {
    const headersList = headers();
    const host = headersList.get('x-forwarded-host') || 'semonasdreams.com';
    const siteUrl = `https://${host}`;

    // Fetch all featured/completed projects with videos
    const projects = await prisma.project.findMany({
      where: {
        isFeatured: true,
        status: 'completed',
        videoUrl: { not: null },
      },
      select: {
        id: true,
        title: true,
        videoUrl: true,
        thumbnailUrl: true,
        updatedAt: true,
        createdAt: true,
        book: {
          select: {
            title: true,
            author: true,
            description: true,
            coverImageUrl: true,
            genre: true,
          },
        },
      },
      orderBy: { updatedAt: 'desc' },
      take: 100,
    });

    const videoEntries = projects
      .filter((p) => p.videoUrl)
      .map((p) => {
        const videoTitle = p.title || `${p.book?.title || 'Book'} — AI Cinematic Movie`;
        const description = p.book?.description?.slice(0, 2048) ||
          `Watch "${p.book?.title || 'this story'}" by ${p.book?.author || 'unknown author'} transformed into a cinematic AI movie experience with illustrations and narration by Semona's Dreams.`;
        const thumbnail = p.thumbnailUrl || p.book?.coverImageUrl || `${siteUrl}/og-image.png`;
        const pageUrl = `${siteUrl}/showcase`;

        return `
    <url>
      <loc>${escapeXml(pageUrl)}</loc>
      <video:video>
        <video:thumbnail_loc>${escapeXml(thumbnail)}</video:thumbnail_loc>
        <video:title>${escapeXml(videoTitle)}</video:title>
        <video:description>${escapeXml(description)}</video:description>
        <video:content_loc>${escapeXml(p.videoUrl!)}</video:content_loc>
        <video:publication_date>${p.updatedAt.toISOString()}</video:publication_date>
        <video:family_friendly>yes</video:family_friendly>
        <video:requires_subscription>no</video:requires_subscription>
        <video:live>no</video:live>
        <video:tag>AI movie</video:tag>
        <video:tag>book to movie</video:tag>
        <video:tag>${escapeXml(p.book?.genre || 'literature')}</video:tag>
        <video:tag>${escapeXml(p.book?.author || 'classic')}</video:tag>
        <video:category>Entertainment</video:category>
      </video:video>
    </url>`;
      })
      .join('\n');

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">
${videoEntries}
</urlset>`;

    return new NextResponse(xml, {
      headers: {
        'Content-Type': 'application/xml',
        'Cache-Control': 'public, max-age=3600, s-maxage=3600',
      },
    });
  } catch (err) {
    console.error('Video sitemap error:', err);
    return new NextResponse('<?xml version="1.0"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>', {
      headers: { 'Content-Type': 'application/xml' },
    });
  }
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}
