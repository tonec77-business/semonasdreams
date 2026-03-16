import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function POST(req: Request, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const user = await prisma.user.findUnique({ where: { email: session.user.email } });
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    const project = await prisma.project.findFirst({ where: { id: params.id, userId: user.id } });
    if (!project) return NextResponse.json({ error: 'Project not found' }, { status: 404 });

    const { revealDate, capsuleMessage } = await req.json();

    if (!revealDate) return NextResponse.json({ error: 'Reveal date is required' }, { status: 400 });

    const reveal = new Date(revealDate);
    if (reveal <= new Date()) return NextResponse.json({ error: 'Reveal date must be in the future' }, { status: 400 });

    await prisma.project.update({
      where: { id: project.id },
      data: { isTimeCapsule: true, revealDate: reveal, capsuleMessage: capsuleMessage || null },
    });

    return NextResponse.json({ success: true, revealDate: reveal.toISOString() });
  } catch (err) {
    console.error('Time capsule error:', err);
    return NextResponse.json({ error: 'Failed to set time capsule' }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const user = await prisma.user.findUnique({ where: { email: session.user.email } });
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    const project = await prisma.project.findFirst({ where: { id: params.id, userId: user.id } });
    if (!project) return NextResponse.json({ error: 'Project not found' }, { status: 404 });

    await prisma.project.update({
      where: { id: project.id },
      data: { isTimeCapsule: false, revealDate: null, capsuleMessage: null },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('Remove time capsule error:', err);
    return NextResponse.json({ error: 'Failed to remove time capsule' }, { status: 500 });
  }
}
