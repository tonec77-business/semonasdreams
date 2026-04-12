import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';
import { stripe } from '@/lib/stripe';
import { headers } from 'next/headers';

export const dynamic = 'force-dynamic';

interface SessionUser { id?: string; role?: string; subscriptionPlan?: string; isVIP?: boolean; }

// POST - Create a snap project and Stripe checkout session
export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    const userId = (session?.user as SessionUser)?.id;
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { sourceText } = body;

    if (!sourceText || sourceText.trim().length < 20) {
      return NextResponse.json(
        { error: 'Please provide at least a few sentences of text to visualize.' },
        { status: 400 }
      );
    }

    if (sourceText.length > 15000) {
      return NextResponse.json(
        { error: 'Text is too long. Please limit to ~3 pages.' },
        { status: 400 }
      );
    }

    // Check if user is VIP, admin, or has a paid plan — give them free snaps
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      return NextResponse.json({ error: 'Account not found. Please log out and log back in.' }, { status: 401 });
    }
    const isVIP = user.isVIP;
    const isAdmin = user.role?.toLowerCase() === 'admin';
    const isPaid = user.subscriptionPlan && user.subscriptionPlan !== 'dreamer';
    const freeSnap = isVIP || isAdmin || isPaid;

    // Create the snap project
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 72);

    const snap = await prisma.snapProject.create({
      data: {
        userId,
        sourceText: sourceText.trim(),
        status: freeSnap ? 'paid' : 'pending',
        expiresAt,
      },
    });

    if (freeSnap) {
      // Skip payment, go straight to processing
      // Trigger async processing
      const baseUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000';
      fetch(`${baseUrl}/api/snap/${snap.id}/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      }).catch(err => console.error('Snap generate trigger error:', err));

      return NextResponse.json({ snapId: snap.id, free: true });
    }

    // Create Stripe checkout
    const headersList = await headers();
    const origin = headersList.get('origin') || process.env.NEXTAUTH_URL;

    let customerId = user?.stripeCustomerId;
    if (!customerId) {
      const customer = await stripe.customers.create({
        email: session?.user?.email || undefined,
        name: user?.name || undefined,
        metadata: { userId },
      });
      customerId = customer.id;
      await prisma.user.update({
        where: { id: userId },
        data: { stripeCustomerId: customerId },
      });
    }

    const checkoutSession = await stripe.checkout.sessions.create({
      customer: customerId,
      payment_method_types: ['card'],
      line_items: [
        {
          price_data: {
            currency: 'usd',
            product_data: {
              name: 'Snap-a-Page — Instant Scene Visualization',
              description: 'AI cinematic visualization of your book page. Available for 72 hours.',
            },
            unit_amount: 199, // $1.99
          },
          quantity: 1,
        },
      ],
      mode: 'payment' as const,
      success_url: `${origin}/snap/${snap.id}?payment=success`,
      cancel_url: `${origin}/snap?payment=cancelled`,
      metadata: {
        userId,
        type: 'snap',
        snapId: snap.id,
      },
    });

    // Store session ID
    await prisma.snapProject.update({
      where: { id: snap.id },
      data: { stripeSessionId: checkoutSession.id },
    });

    return NextResponse.json({ snapId: snap.id, checkoutUrl: checkoutSession.url });
  } catch (error: any) {
    console.error('Snap creation error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to create snap' },
      { status: 500 }
    );
  }
}

// GET - List user's snap projects
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    const userId = (session?.user as SessionUser)?.id;
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const snaps = await prisma.snapProject.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });

    return NextResponse.json(snaps);
  } catch (error) {
    console.error('Error fetching snaps:', error);
    return NextResponse.json({ error: 'Failed to fetch snaps' }, { status: 500 });
  }
}
