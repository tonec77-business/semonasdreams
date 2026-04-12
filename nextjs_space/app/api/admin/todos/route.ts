import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

interface SessionUser { id?: string; role?: string; }

// GET all admin todos
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    const role = (session?.user as SessionUser)?.role;
    if (role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    const todos = await prisma.adminTodo.findMany({
      orderBy: [{ completed: 'asc' }, { priority: 'asc' }, { sortOrder: 'asc' }, { createdAt: 'desc' }],
    });
    return NextResponse.json(todos);
  } catch (error) {
    console.error('Error fetching admin todos:', error);
    return NextResponse.json({ error: 'Failed to fetch todos' }, { status: 500 });
  }
}

// POST create a new todo
export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    const role = (session?.user as SessionUser)?.role;
    if (role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    const body = await request.json();
    const { title, description, category, priority } = body;
    if (!title) {
      return NextResponse.json({ error: 'Title is required' }, { status: 400 });
    }
    const todo = await prisma.adminTodo.create({
      data: {
        title,
        description: description || null,
        category: category || 'general',
        priority: priority || 'medium',
      },
    });
    return NextResponse.json(todo);
  } catch (error) {
    console.error('Error creating admin todo:', error);
    return NextResponse.json({ error: 'Failed to create todo' }, { status: 500 });
  }
}
