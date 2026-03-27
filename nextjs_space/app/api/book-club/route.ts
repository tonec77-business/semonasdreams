import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

const GENRES = [
  'kids',
  'fantasy',
  'romance',
  'mystery',
  'sci-fi',
  'horror',
  'adventure',
];

function getWeekNumber(date: Date): number {
  const startOfYear = new Date(date.getFullYear(), 0, 1);
  const diff = date.getTime() - startOfYear.getTime();
  const oneWeek = 1000 * 60 * 60 * 24 * 7;
  return Math.ceil(diff / oneWeek);
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const filter = searchParams.get('filter') || 'current'; // current, completed, all
    const genre = searchParams.get('genre');

    const now = new Date();
    const currentWeek = getWeekNumber(now);
    const currentYear = now.getFullYear();

    let whereClause: Record<string, unknown> = {};

    if (filter === 'current') {
      whereClause = { weekNumber: currentWeek, year: currentYear };
    } else if (filter === 'completed') {
      whereClause = { status: 'completed' };
    }

    if (genre) {
      whereClause.genre = genre;
    }

    const books = await prisma.communityBook.findMany({
      where: whereClause,
      include: {
        chapters: {
          orderBy: { chapterNumber: 'asc' },
          select: {
            id: true,
            chapterNumber: true,
            title: true,
            authorName: true,
            isAIGenerated: true,
            likes: true,
            createdAt: true,
          },
        },
        _count: { select: { chapters: true } },
      },
      orderBy: [{ year: 'desc' }, { weekNumber: 'desc' }],
    });

    return NextResponse.json({
      books,
      currentWeek,
      currentYear,
      genres: GENRES,
    });
  } catch (error) {
    console.error('Book club fetch error:', error);
    return NextResponse.json({ error: 'Failed to fetch book club data' }, { status: 500 });
  }
}

// Start new week's books (can be triggered manually or via scheduled task)
export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check if user is admin
    const userRole = (session.user as { role?: string })?.role;
    if (userRole !== 'admin') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    const now = new Date();
    const currentWeek = getWeekNumber(now);
    const currentYear = now.getFullYear();

    // Check if books already exist for this week
    const existingBooks = await prisma.communityBook.findMany({
      where: { weekNumber: currentWeek, year: currentYear },
    });

    if (existingBooks.length > 0) {
      return NextResponse.json(
        { message: 'Books already exist for this week', books: existingBooks },
        { status: 200 }
      );
    }

    // Create a book for each genre with AI-generated starter
    const createdBooks: any[] = [];

    for (const genre of GENRES) {
      const bookData = await generateAIStarter(genre, currentWeek, currentYear);
      
      const book = await prisma.communityBook.create({
        data: {
          title: bookData.title,
          genre,
          weekNumber: currentWeek,
          year: currentYear,
          status: 'active',
          synopsis: bookData.synopsis,
          coverImageUrl: bookData.coverImageUrl,
          totalChapters: 1,
          aiStarterText: bookData.starterText,
          chapters: {
            create: {
              chapterNumber: 1,
              title: 'Chapter 1: The Beginning',
              content: bookData.starterText,
              authorName: 'AI',
              isAIGenerated: true,
            },
          },
        },
      });

      createdBooks.push(book);
    }

    return NextResponse.json({ success: true, books: createdBooks });
  } catch (error) {
    console.error('Start week error:', error);
    return NextResponse.json({ error: 'Failed to start new week' }, { status: 500 });
  }
}

async function generateAIStarter(genre: string, week: number, year: number) {
  const LLM_API_URL = 'https://routellm.abacus.ai/v1/chat/completions';

  const genrePrompts: Record<string, string> = {
    kids: 'a magical adventure for children aged 6-10 with wonder, friendship, and gentle lessons',
    fantasy: 'an epic fantasy with magic, quests, and mythical creatures',
    romance: 'a heartwarming romance with emotional depth and compelling chemistry',
    mystery: 'a gripping mystery with suspense, clues, and unexpected twists',
    'sci-fi': 'a thought-provoking science fiction story with futuristic concepts',
    horror: 'an atmospheric horror story with building tension and psychological depth',
    adventure: 'an action-packed adventure with brave heroes and high stakes',
  };

  const prompt = `You are creating a collaborative community story for Week ${week} of ${year}.

Genre: ${genre.toUpperCase()}
Theme: ${genrePrompts[genre] || genrePrompts.fantasy}

Create:
1. A compelling title
2. A brief synopsis (2-3 sentences)
3. Chapter 1 opening (400-600 words) that hooks readers and leaves an open ending for community members to continue

The opening should introduce interesting characters and a situation that begs to be continued.

Respond ONLY with valid JSON:
{
  "title": "...",
  "synopsis": "...",
  "chapter1": "..."
}`;

  try {
    const response = await fetch(LLM_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.ABACUSAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'gpt-4.1',
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 2000,
      }),
    });

    if (!response.ok) throw new Error('LLM request failed');

    const data = await response.json();
    const content = data?.choices?.[0]?.message?.content ?? '{}';
    const match = content.match(/\{[\s\S]*\}/);
    const parsed = JSON.parse(match?.[0] ?? '{}');

    // Generate cover image
    let coverImageUrl = '';
    try {
      const coverRes = await fetch(LLM_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${process.env.ABACUSAI_API_KEY}`,
        },
        body: JSON.stringify({
          model: 'gpt-5.1',
          modalities: ['image'],
          messages: [{
            role: 'user',
            content: `Book cover art for "${parsed.title}": ${parsed.synopsis}. ${genre} genre, professional book cover design.`,
          }],
          image_config: { size: '1024x1536', quality: 'hd' },
        }),
      });

      if (coverRes.ok) {
        const coverData = await coverRes.json();
        coverImageUrl = coverData?.choices?.[0]?.message?.image_urls?.[0] ?? '';
      }
    } catch (e) {
      console.error('Cover generation failed:', e);
    }

    return {
      title: parsed.title || `Week ${week} ${genre.charAt(0).toUpperCase() + genre.slice(1)} Story`,
      synopsis: parsed.synopsis || 'A community-written story waiting to unfold...',
      starterText: parsed.chapter1 || 'Once upon a time, in a world not too different from our own...',
      coverImageUrl,
    };
  } catch (error) {
    console.error('AI generation error:', error);
    return {
      title: `Week ${week} ${genre.charAt(0).toUpperCase() + genre.slice(1)} Story`,
      synopsis: 'A community-written story waiting to unfold...',
      starterText: 'The story begins here. What happens next is up to you...',
      coverImageUrl: '',
    };
  }
}
