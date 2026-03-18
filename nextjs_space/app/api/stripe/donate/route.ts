export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { stripe } from '@/lib/stripe';

// POST /api/stripe/donate - Create a Stripe Checkout session for one-time donation
export async function POST(request: Request) {
  try {
    const { amount } = await request.json();

    // Validate amount (in dollars) - minimum $1, maximum $500
    const amountCents = Math.round(Number(amount) * 100);
    if (!amountCents || amountCents < 100 || amountCents > 50000) {
      return NextResponse.json(
        { error: 'Please enter an amount between $1 and $500' },
        { status: 400 }
      );
    }

    const baseUrl = process.env.NEXTAUTH_URL || 'https://semonasdreams.com';

    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      line_items: [
        {
          price_data: {
            currency: 'usd',
            product_data: {
              name: "Support Semona's Dreams ✨",
              description: 'Thank you for supporting our mission to bring books to life through cinematic AI.',
              images: [`${baseUrl}/hummingbird-logo.png`],
            },
            unit_amount: amountCents,
          },
          quantity: 1,
        },
      ],
      success_url: `${baseUrl}/donate/thank-you?amount=${amount}`,
      cancel_url: `${baseUrl}/donate`,
      submit_type: 'donate',
    });

    return NextResponse.json({ url: session.url });
  } catch (err) {
    console.error('Donation checkout error:', err);
    return NextResponse.json({ error: 'Failed to create donation session' }, { status: 500 });
  }
}
