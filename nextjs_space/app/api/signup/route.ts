export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { notifyAdminNewAuthor, sendWelcomeEmail } from '@/lib/notifications';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email, password, name, role } = body ?? {};
    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 });
    }
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json({ error: 'An account with this email already exists' }, { status: 409 });
    }
    const hashed = await bcrypt.hash(password, 10);
    const isAuthor = role === 'author';
    const user = await prisma.user.create({
      data: {
        email,
        password: hashed,
        name: name ?? email?.split?.('@')?.[0] ?? 'User',
        ...(isAuthor ? { role: 'author' } : {}),
      },
    });

    // Send welcome email to all new users
    sendWelcomeEmail(user.name ?? 'there', user.email ?? '').catch(() => {});

    // Fire admin notification for new author signups
    if (isAuthor) {
      notifyAdminNewAuthor(user.name ?? 'Unknown', user.email ?? '').catch(() => {});
    }

    return NextResponse.json({ id: user.id, email: user.email, name: user.name }, { status: 201 });
  } catch (err: unknown) {
    console.error('Signup error:', err);
    return NextResponse.json({ error: 'Something went wrong' }, { status: 500 });
  }
}
