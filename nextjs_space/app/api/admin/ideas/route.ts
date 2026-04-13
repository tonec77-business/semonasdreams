export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const user = session.user as { role?: string };
    if (user.role !== 'admin') return NextResponse.json({ error: 'Admin only' }, { status: 403 });

    const ideas = await prisma.adminIdea.findMany({ orderBy: { createdAt: 'desc' } });
    return NextResponse.json({ ideas });
  } catch (err) {
    console.error('Error fetching ideas:', err);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const user = session.user as { role?: string };
    if (user.role !== 'admin') return NextResponse.json({ error: 'Admin only' }, { status: 403 });

    const body = await request.json();
    const { title, description, category, priority } = body;
    if (!title) return NextResponse.json({ error: 'Title is required' }, { status: 400 });

    const idea = await prisma.adminIdea.create({
      data: {
        title,
        description: description || null,
        category: category || 'feature',
        priority: priority || 'medium',
      },
    });
    return NextResponse.json({ idea });
  } catch (err) {
    console.error('Error creating idea:', err);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}
