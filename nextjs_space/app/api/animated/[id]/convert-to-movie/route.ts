import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';
import { checkPaidAccess } from '@/lib/usage-limits';
import { mapArtStyleToEngine } from '@/lib/aesthetic-engines';

export const dynamic = 'force-dynamic';

// POST /api/animated/:id/convert-to-movie
// Creates a Book from the animated story text, then creates a Project (movie) from it
export async function POST(req: Request, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const user = await prisma.user.findUnique({ where: { email: session.user.email } });
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    // Check paid access
    const accessCheck = await checkPaidAccess(user.id);
    if (!accessCheck.allowed) {
      return NextResponse.json({ error: accessCheck.reason, limitReached: true }, { status: 403 });
    }

    // Fetch the animated project
    const animated = await prisma.animatedProject.findFirst({
      where: { id: params.id, userId: user.id },
      include: { characters: true },
    });
    if (!animated) return NextResponse.json({ error: 'Animated project not found' }, { status: 404 });
    if (animated.status !== 'completed' || !animated.storyText) {
      return NextResponse.json({ error: 'This animated story must be completed before converting to a movie' }, { status: 400 });
    }

    // Parse scene data for chapter content
    let scenes: Array<{ title: string; description: string; narration: string }> = [];
    try {
      if (animated.sceneData) scenes = JSON.parse(animated.sceneData);
    } catch { /* ignore */ }

    // Build chapter data from scenes (or use story text as single chapter)
    const chapters = scenes.length > 0
      ? scenes.map((scene, idx) => ({
          title: scene.title || `Scene ${idx + 1}`,
          text: scene.narration || scene.description || '',
        }))
      : [{ title: 'Chapter 1', text: animated.storyText }];

    const chapterData = JSON.stringify(chapters);

    // Map animated art style → aesthetic engine for visual consistency
    const aestheticEngine = mapArtStyleToEngine(animated.artStyle) || null;

    // Create a Book from the animated story
    const book = await prisma.book.create({
      data: {
        title: animated.title,
        author: user.name || 'Unknown',
        fileName: `animated-${animated.id}.txt`,
        fileType: 'text',
        extractedText: animated.storyText,
        totalChapters: chapters.length,
        chapterData,
        genre: animated.genre,
        coverImageUrl: animated.coverImageUrl || null,
        description: `Converted from animated story: ${animated.title}`,
        isAIGenerated: true,
        userId: user.id,
        aestheticEngine,
      },
    });

    // Create a Project (movie) from the first chapter
    const firstChapter = chapters[0];
    const project = await prisma.project.create({
      data: {
        title: `${animated.title} - Movie`,
        chapterIndex: 0,
        chapterTitle: firstChapter.title,
        chapterText: firstChapter.text,
        voiceStyle: 'dramatic',
        userId: user.id,
        bookId: book.id,
        status: 'draft',
        aestheticEngine,
      },
    });

    return NextResponse.json({
      success: true,
      projectId: project.id,
      bookId: book.id,
      message: 'Animated story converted to movie project',
    });
  } catch (error) {
    console.error('Convert to movie failed:', error);
    return NextResponse.json({ error: 'Failed to convert. Please try again.' }, { status: 500 });
  }
}
