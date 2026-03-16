import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { stripe, PLANS, CREDIT_PACKS } from '@/lib/stripe';
import { prisma } from '@/lib/prisma';
import { headers } from 'next/headers';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { planId, creditPack, billingInterval = 'monthly' } = await req.json();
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
            price_data: {
              currency: 'usd',
              product_data: {
                name: `${pack.credits} Credits Pack`,
                description: `${pack.credits} video generation credits for Semona's Dreams`,
              },
              unit_amount: pack.priceAmount,
            },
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
      const unitAmount = isAnnual ? plan.annualPriceAmount : plan.priceAmount;
      const interval = isAnnual ? 'year' : 'month';
      const intervalLabel = isAnnual ? 'Annual' : 'Monthly';

      sessionConfig = {
        customer: customerId,
        payment_method_types: ['card'],
        line_items: [
          {
            price_data: {
              currency: 'usd',
              product_data: {
                name: `${plan.name} Plan (${intervalLabel})`,
                description: `Semona's Dreams ${plan.name} ${intervalLabel.toLowerCase()} subscription`,
              },
              unit_amount: unitAmount,
              recurring: {
                interval: interval as 'month' | 'year',
              },
            },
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
