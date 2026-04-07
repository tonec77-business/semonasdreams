export const dynamic = 'force-dynamic';

import { ImageResponse } from 'next/og';
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const projectId = searchParams.get('project');
    const bookId = searchParams.get('book');
    const page = searchParams.get('page') || 'home';

    let title = "Semona's Dreams";
    let subtitle = 'Transform Books into Cinematic Movies with AI';
    let bookTitle = '';
    let author = '';
    let genre = '';
    let thumbnailUrl = '';

    if (projectId) {
      const project = await prisma.project.findUnique({
        where: { id: projectId },
        select: {
          title: true,
          thumbnailUrl: true,
          book: { select: { title: true, author: true, genre: true, coverImageUrl: true } },
        },
      });
      if (project) {
        bookTitle = project.book?.title || '';
        author = project.book?.author || '';
        genre = project.book?.genre || '';
        title = project.title || `${bookTitle} — AI Movie`;
        subtitle = `by ${author}`;
        thumbnailUrl = project.thumbnailUrl || project.book?.coverImageUrl || '';
      }
    } else if (bookId) {
      const book = await prisma.book.findUnique({
        where: { id: bookId },
        select: { title: true, author: true, genre: true, coverImageUrl: true },
      });
      if (book) {
        bookTitle = book.title;
        author = book.author || '';
        genre = book.genre || '';
        title = `${bookTitle} — Watch as AI Movie`;
        subtitle = author ? `by ${author}` : 'Transformed into Cinema';
        thumbnailUrl = book.coverImageUrl || '';
      }
    } else if (page === 'showcase') {
      title = 'Showcase — AI Cinematic Movies';
      subtitle = 'Watch classic literature transformed into cinema';
    }

    return new ImageResponse(
      (
        <div
          style={{
            width: '1200',
            height: '630',
            display: 'flex',
            flexDirection: 'row',
            backgroundColor: '#0a0a0a',
            fontFamily: 'system-ui, sans-serif',
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          {/* Background gradient overlay */}
          <div
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: 'radial-gradient(ellipse at 30% 50%, rgba(212,175,55,0.08) 0%, transparent 60%)',
              display: 'flex',
            }}
          />

          {/* Thumbnail side */}
          {thumbnailUrl && (
            <div
              style={{
                width: '420',
                height: '630',
                display: 'flex',
                position: 'relative',
                flexShrink: 0,
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={thumbnailUrl}
                alt=""
                width={420}
                height={630}
                style={{
                  width: '420px',
                  height: '630px',
                  objectFit: 'cover',
                }}
              />
              {/* Gradient overlay on thumbnail */}
              <div
                style={{
                  position: 'absolute',
                  top: 0,
                  right: 0,
                  width: '150',
                  height: '630',
                  background: 'linear-gradient(to left, #0a0a0a, transparent)',
                  display: 'flex',
                }}
              />
            </div>
          )}

          {/* Text content side */}
          <div
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              padding: '60px 50px 60px 40px',
            }}
          >
            {/* Genre badge */}
            {genre && (
              <div
                style={{
                  display: 'flex',
                  marginBottom: '16',
                }}
              >
                <span
                  style={{
                    fontSize: '14',
                    fontWeight: 600,
                    color: '#D4AF37',
                    textTransform: 'uppercase',
                    letterSpacing: '2px',
                    padding: '6px 16px',
                    border: '1px solid rgba(212,175,55,0.3)',
                    borderRadius: '20px',
                  }}
                >
                  {genre}
                </span>
              </div>
            )}

            {/* Title */}
            <h1
              style={{
                fontSize: thumbnailUrl ? '42' : '52',
                fontWeight: 800,
                color: 'white',
                lineHeight: 1.15,
                margin: '0 0 12px 0',
                maxWidth: '650',
              }}
            >
              {title}
            </h1>

            {/* Subtitle */}
            <p
              style={{
                fontSize: '22',
                color: '#9CA3AF',
                margin: '0 0 32px 0',
                lineHeight: 1.4,
              }}
            >
              {subtitle}
            </p>

            {/* Brand footer */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12',
                marginTop: 'auto',
              }}
            >
              <div
                style={{
                  width: '3',
                  height: '40',
                  backgroundColor: '#D4AF37',
                  borderRadius: '2',
                  display: 'flex',
                }}
              />
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span
                  style={{
                    fontSize: '16',
                    fontWeight: 700,
                    color: '#D4AF37',
                    letterSpacing: '1px',
                  }}
                >
                  SEMONA&apos;S DREAMS
                </span>
                <span
                  style={{
                    fontSize: '12',
                    color: '#6B7280',
                    letterSpacing: '0.5px',
                  }}
                >
                  semonasdreams.com
                </span>
              </div>
            </div>
          </div>

          {/* Gold border */}
          <div
            style={{
              position: 'absolute',
              top: '8',
              left: '8',
              right: '8',
              bottom: '8',
              border: '1px solid rgba(212,175,55,0.15)',
              borderRadius: '8',
              display: 'flex',
            }}
          />
        </div>
      ),
      {
        width: 1200,
        height: 630,
      }
    );
  } catch (e) {
    console.error('OG Image error:', e);
    return new Response('Failed to generate image', { status: 500 });
  }
}
