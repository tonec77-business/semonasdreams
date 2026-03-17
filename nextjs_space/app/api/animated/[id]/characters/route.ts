import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

// POST /api/animated/:id/characters - add a character
export async function POST(req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const user = await prisma.user.findUnique({ where: { email: session.user.email } });
  if (!user) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const project = await prisma.animatedProject.findFirst({ where: { id: params.id, userId: user.id } });
  if (!project) return NextResponse.json({ error: 'Project not found' }, { status: 404 });

  const body = await req.json();
  const { name, role, appearance, outfit, age, personality, backstory } = body;
  if (!name) return NextResponse.json({ error: 'Name is required' }, { status: 400 });

  // Build visual prompt from traits
  const traits = [appearance, outfit, age ? `${age} years old` : null].filter(Boolean);
  const visualPrompt = traits.length > 0 ? traits.join(', ') : null;

  const character = await prisma.animatedCharacter.create({
    data: {
      projectId: params.id,
      userId: user.id,
      name,
      role: role || 'main',
      appearance: appearance || null,
      outfit: outfit || null,
      age: age || null,
      personality: personality || null,
      backstory: backstory || null,
      visualPrompt,
    },
  });
  return NextResponse.json(character, { status: 201 });
}

// DELETE /api/animated/:id/characters?charId=xxx
export async function DELETE(req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const user = await prisma.user.findUnique({ where: { email: session.user.email } });
  if (!user) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const url = new URL(req.url);
  const charId = url.searchParams.get('charId');
  if (!charId) return NextResponse.json({ error: 'charId required' }, { status: 400 });

  const char = await prisma.animatedCharacter.findFirst({ where: { id: charId, projectId: params.id, userId: user.id } });
  if (!char) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  await prisma.animatedCharacter.delete({ where: { id: charId } });
  return NextResponse.json({ success: true });
}
