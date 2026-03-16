export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { sendNotificationEmail, newSignupEmail } from '@/lib/notifications';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email, password, name } = body ?? {};
    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 });
    }
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json({ error: 'An account with this email already exists' }, { status: 409 });
    }
    const hashed = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: { email, password: hashed, name: name ?? email?.split?.('@')?.[0] ?? 'User' },
    });

    // Notify admin of new signup (non-blocking)
    if (process.env.NOTIF_ID_NEW_USER_SIGNUP) {
      const displayName = user.name || email.split('@')[0];
      const tpl = newSignupEmail(displayName, email);
      sendNotificationEmail({
        notificationId: process.env.NOTIF_ID_NEW_USER_SIGNUP,
        recipientEmail: 'aclement@dochomeimprovements.com',
        ...tpl,
      }).catch(() => {});
    }

    return NextResponse.json({ id: user.id, email: user.email, name: user.name }, { status: 201 });
  } catch (err: unknown) {
    console.error('Signup error:', err);
    return NextResponse.json({ error: 'Something went wrong' }, { status: 500 });
  }
}
