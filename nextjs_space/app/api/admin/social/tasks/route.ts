export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

async function requireAdmin() {
  const session = await getServerSession(authOptions);
  if (!session?.user) return null;
  const user = await prisma.user.findUnique({ where: { email: session.user.email! } });
  if (!user || user.role !== 'admin') return null;
  return user;
}

export async function GET(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });

  const { searchParams } = new URL(req.url);
  const dateStr = searchParams.get('date');
  const all = searchParams.get('all');
  
  // If ?all=true, return all tasks (for calendar view)
  if (all === 'true') {
    const tasks = await prisma.socialTask.findMany({
      orderBy: [{ dueDate: 'desc' }, { priority: 'asc' }],
      take: 500,
    });
    return NextResponse.json(tasks);
  }

  // Default: today's tasks
  const targetDate = dateStr ? new Date(dateStr) : new Date();
  const startOfDay = new Date(targetDate);
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date(targetDate);
  endOfDay.setHours(23, 59, 59, 999);

  const tasks = await prisma.socialTask.findMany({
    where: {
      dueDate: { gte: startOfDay, lte: endOfDay },
    },
    orderBy: [{ isCompleted: 'asc' }, { priority: 'asc' }, { createdAt: 'asc' }],
  });
  return NextResponse.json(tasks);
}

export async function POST(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });

  const body = await req.json();
  const task = await prisma.socialTask.create({
    data: {
      title: body.title,
      description: body.description || '',
      category: body.category || 'engagement',
      priority: body.priority || 'medium',
      dueDate: body.dueDate ? new Date(body.dueDate) : new Date(),
    },
  });
  return NextResponse.json(task);
}

export async function PATCH(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });

  const body = await req.json();
  const { id, ...data } = body;
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });

  if (data.isCompleted === true && !data.completedAt) {
    data.completedAt = new Date();
  } else if (data.isCompleted === false) {
    data.completedAt = null;
  }
  if (data.dueDate) data.dueDate = new Date(data.dueDate);

  const task = await prisma.socialTask.update({ where: { id }, data });
  return NextResponse.json(task);
}

export async function DELETE(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });

  await prisma.socialTask.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
