export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';

export async function POST() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const user = session.user as { id?: string; role?: string };
    if (user.role !== 'admin') return NextResponse.json({ error: 'Admin only' }, { status: 403 });

    const genres = [
      'Gothic Horror', 'Fantasy', 'Science Fiction', 'Romance', 'Mystery',
      'Historical Fiction', 'Dystopian', 'Literary Fiction', 'Adventure',
      'Mythology', 'Thriller', 'Dark Fantasy', 'Steampunk', 'Fairy Tale Retelling',
      'Magical Realism', 'Post-Apocalyptic', 'Classic Literature', 'Noir',
    ];
    const difficulties = ['beginner', 'intermediate', 'advanced'];
    const randomGenre = genres[Math.floor(Math.random() * genres.length)];
    const randomDifficulty = difficulties[Math.floor(Math.random() * difficulties.length)];

    const now = new Date();
    const startsAt = new Date(now.getTime() + 24 * 60 * 60 * 1000); // tomorrow
    const endsAt = new Date(startsAt.getTime() + 7 * 24 * 60 * 60 * 1000); // 1 week

    const prompt = `You are a creative director for Semona's Dreams, a platform that transforms books into AI-generated cinematic movies. Generate a unique, exciting weekly challenge for authors/creators on this platform.

The challenge should:
- Be themed around the genre: ${randomGenre}
- Difficulty level: ${randomDifficulty}
- Encourage users to adapt a book scene into a cinematic vision
- Be creative, inspiring, and specific enough to guide participants
- Have a catchy, evocative title (5-8 words max)

Respond in this exact JSON format (no markdown, no code fences):
{
  "title": "catchy challenge title",
  "description": "2-3 sentence description of the challenge, what participants should create, and any special rules or themes to follow",
  "bookGenre": "${randomGenre}",
  "difficulty": "${randomDifficulty}"
}`;

    const apiKey = process.env.ABACUSAI_API_KEY;
    if (!apiKey) return NextResponse.json({ error: 'LLM API not configured' }, { status: 500 });

    const resp = await fetch('https://apps.abacus.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4.1-mini',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.9,
        max_tokens: 500,
      }),
    });

    if (!resp.ok) {
      console.error('LLM API error:', resp.status);
      return NextResponse.json({ error: 'AI generation failed' }, { status: 500 });
    }

    const data = await resp.json();
    const raw = data.choices?.[0]?.message?.content || '';

    // Parse JSON from LLM response (handle potential markdown fences)
    let cleaned = raw.trim();
    if (cleaned.startsWith('```')) {
      cleaned = cleaned.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');
    }

    let generated;
    try {
      generated = JSON.parse(cleaned);
    } catch {
      console.error('Failed to parse AI response:', raw);
      return NextResponse.json({ error: 'AI generated invalid response, please try again' }, { status: 500 });
    }

    // Format dates for datetime-local input
    const formatForInput = (d: Date) => {
      const pad = (n: number) => n.toString().padStart(2, '0');
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    };

    return NextResponse.json({
      challenge: {
        title: generated.title || 'Untitled Challenge',
        description: generated.description || '',
        bookGenre: generated.bookGenre || randomGenre,
        difficulty: generated.difficulty || randomDifficulty,
        startsAt: formatForInput(startsAt),
        endsAt: formatForInput(endsAt),
      },
    });
  } catch (err) {
    console.error('AI challenge generation error:', err);
    return NextResponse.json({ error: 'Failed to generate challenge' }, { status: 500 });
  }
}
