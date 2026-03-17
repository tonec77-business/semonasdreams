import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

// GET /api/animated - List user's animated projects
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const user = await prisma.user.findUnique({ where: { email: session.user.email } });
  if (!user) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const projects = await prisma.animatedProject.findMany({
    where: { userId: user.id },
    include: { characters: true },
    orderBy: { updatedAt: 'desc' },
  });
  return NextResponse.json(projects);
}

// POST /api/animated - Create a new animated project
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const user = await prisma.user.findUnique({ where: { email: session.user.email } });
  if (!user) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const body = await req.json();
  const { title, genre, mode, plotSummary, setting, timePeriod, mood, targetAudience, artStyle, colorPalette } = body;

  if (!title || !genre) {
    return NextResponse.json({ error: 'Title and genre are required' }, { status: 400 });
  }

  const project = await prisma.animatedProject.create({
    data: {
      userId: user.id,
      title,
      genre,
      mode: mode || 'custom',
      plotSummary: plotSummary || null,
      setting: setting || null,
      timePeriod: timePeriod || null,
      mood: mood || null,
      targetAudience: targetAudience || null,
      artStyle: artStyle || 'anime',
      colorPalette: colorPalette || null,
    },
  });
  return NextResponse.json(project, { status: 201 });
}
