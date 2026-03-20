export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// GET /api/showcase - Public endpoint, no auth required
export async function GET() {
  try {
    const projects = await prisma.project.findMany({
      where: {
        isFeatured: true,
        status: 'completed',
        videoUrl: { not: null },
      },
      orderBy: { updatedAt: 'desc' },
      select: {
        id: true,
        title: true,
        videoUrl: true,
        thumbnailUrl: true,
        chapterTitle: true,
        videoQuality: true,
        updatedAt: true,
        book: {
          select: {
            id: true,
            title: true,
            author: true,
            genre: true,
            coverImageUrl: true,
            description: true,
          },
        },
        scenes: {
          select: {
            id: true,
            title: true,
            imageUrl: true,
            description: true,
          },
          orderBy: { orderIndex: 'asc' },
          take: 6,
        },
      },
    });

    return NextResponse.json({ projects });
  } catch (error) {
    console.error('Showcase fetch error:', error);
    return NextResponse.json({ error: 'Failed to fetch showcase' }, { status: 500 });
  }
}
