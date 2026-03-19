import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { stripe, PLANS, CREDIT_PACKS, ADDONS } from '@/lib/stripe';
import { prisma } from '@/lib/prisma';
import { headers } from 'next/headers';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { planId, creditPack, billingInterval = 'monthly', addonId, bookId, projectId } = await req.json();
    const headersList = await headers();
    const origin = headersList.get('origin') || process.env.NEXTAUTH_URL;

    // Get or create Stripe customer
    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    let customerId = user.stripeCustomerId;

    if (!customerId) {
      const customer = await stripe.customers.create({
        email: session.user.email,
        name: user.name || undefined,
        metadata: {
          userId: user.id,
        },
      });
      customerId = customer.id;

      // Save customer ID to user
      await prisma.user.update({
        where: { id: user.id },
        data: { stripeCustomerId: customerId },
      });
    }

    let sessionConfig: any;

    if (creditPack) {
      // One-time credit pack purchase
      const pack = CREDIT_PACKS[creditPack as keyof typeof CREDIT_PACKS];
      if (!pack) {
        return NextResponse.json({ error: 'Invalid credit pack' }, { status: 400 });
      }

      sessionConfig = {
        customer: customerId,
        payment_method_types: ['card'],
        line_items: [
          {
            price: pack.priceId,
            quantity: 1,
          },
        ],
        mode: 'payment' as const,
        success_url: `${origin}/dashboard?payment=success&credits=${pack.credits}`,
        cancel_url: `${origin}/pricing?payment=cancelled`,
        metadata: {
          userId: user.id,
          type: 'credits',
          credits: pack.credits.toString(),
        },
      };
    } else if (planId && planId !== 'dreamer') {
      // Subscription
      const plan = PLANS[planId as keyof typeof PLANS];
      if (!plan || !('priceAmount' in plan)) {
        return NextResponse.json({ error: 'Invalid plan' }, { status: 400 });
      }

      const isAnnual = billingInterval === 'annual';
      const priceId = isAnnual ? (plan as any).annualPriceId : (plan as any).priceId;

      if (!priceId) {
        return NextResponse.json({ error: 'Price not configured for this plan' }, { status: 400 });
      }

      sessionConfig = {
        customer: customerId,
        payment_method_types: ['card'],
        line_items: [
          {
            price: priceId,
            quantity: 1,
          },
        ],
        mode: 'subscription' as const,
        success_url: `${origin}/dashboard?payment=success&plan=${planId}&interval=${billingInterval}`,
        cancel_url: `${origin}/pricing?payment=cancelled`,
        metadata: {
          userId: user.id,
          type: 'subscription',
          planId: planId,
          billingInterval: billingInterval,
        },
      };
    } else if (addonId) {
      // Add-on purchase (AI Book Trailer, Commercial License, Premium Voice Pack)
      const addon = ADDONS[addonId as keyof typeof ADDONS];
      if (!addon) {
        return NextResponse.json({ error: 'Invalid add-on' }, { status: 400 });
      }

      // Create pending purchase record
      const purchase = await prisma.addOnPurchase.create({
        data: {
          userId: user.id,
          addonType: addon.id,
          bookId: addon.scope === 'book' ? bookId : null,
          projectId: addon.scope === 'project' ? projectId : null,
          status: 'pending',
        },
      });

      const returnPath = addon.scope === 'book' && bookId
        ? `/books/${bookId}?addon=success&type=${addon.id}`
        : projectId
          ? `/projects/${projectId}?addon=success&type=${addon.id}`
          : `/dashboard?addon=success&type=${addon.id}`;

      sessionConfig = {
        customer: customerId,
        payment_method_types: ['card'],
        line_items: [
          {
            price: addon.priceId,
            quantity: 1,
          },
        ],
        mode: 'payment' as const,
        success_url: `${origin}${returnPath}`,
        cancel_url: `${origin}/pricing?payment=cancelled`,
        metadata: {
          userId: user.id,
          type: 'addon',
          addonId: addon.id,
          purchaseId: purchase.id,
          bookId: bookId || '',
          projectId: projectId || '',
        },
      };
    } else {
      return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
    }

    const checkoutSession = await stripe.checkout.sessions.create(sessionConfig);

    return NextResponse.json({ url: checkoutSession.url });
  } catch (error: any) {
    console.error('Stripe checkout error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to create checkout session' },
      { status: 500 }
    );
  }
}
