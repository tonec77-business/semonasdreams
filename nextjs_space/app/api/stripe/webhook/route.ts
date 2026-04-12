import { NextResponse } from 'next/server';
import { stripe } from '@/lib/stripe';
import { prisma } from '@/lib/prisma';
import { headers } from 'next/headers';
import Stripe from 'stripe';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const body = await req.text();
  const headersList = await headers();
  const signature = headersList.get('stripe-signature');

  if (!signature) {
    return NextResponse.json({ error: 'No signature' }, { status: 400 });
  }

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch (err: any) {
    console.error('Webhook signature verification failed:', err.message);
    return NextResponse.json({ error: `Webhook Error: ${err.message}` }, { status: 400 });
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        const metadata = session.metadata;

        if (!metadata?.userId) {
          console.error('No userId in session metadata');
          break;
        }

        if (metadata.type === 'credits') {
          // Add credits to user
          const credits = parseInt(metadata.credits || '0');
          await prisma.user.update({
            where: { id: metadata.userId },
            data: {
              credits: { increment: credits },
            },
          });
          console.log(`Added ${credits} credits to user ${metadata.userId}`);
        } else if (metadata.type === 'addon') {
          // Activate add-on purchase
          const purchaseId = metadata.purchaseId;
          if (purchaseId) {
            await prisma.addOnPurchase.update({
              where: { id: purchaseId },
              data: {
                status: 'active',
                stripeSessionId: session.id,
              },
            });
            console.log(`Activated add-on ${metadata.addonId} (purchase: ${purchaseId}) for user ${metadata.userId}`);
          }
        } else if (metadata.type === 'snap') {
          // Activate snap project and trigger generation
          const snapId = metadata.snapId;
          if (snapId) {
            await prisma.snapProject.update({
              where: { id: snapId },
              data: {
                status: 'paid',
                stripeSessionId: session.id,
              },
            });
            console.log(`Activated snap ${snapId} for user ${metadata.userId}`);
            // Trigger async video generation
            const baseUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000';
            fetch(`${baseUrl}/api/snap/${snapId}/generate`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
            }).catch(err => console.error('Snap generate trigger error:', err));
          }
        } else if (metadata.type === 'subscription') {
          // Update user subscription
          await prisma.user.update({
            where: { id: metadata.userId },
            data: {
              subscriptionPlan: metadata.planId,
              subscriptionStatus: 'active',
              stripeSubscriptionId: session.subscription as string,
              billingInterval: metadata.billingInterval || 'monthly',
            },
          });
          console.log(`Activated ${metadata.planId} (${metadata.billingInterval || 'monthly'}) subscription for user ${metadata.userId}`);
          
          // Process referral reward if applicable
          try {
            const response = await fetch(`${process.env.NEXTAUTH_URL}/api/referral/reward`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                userId: metadata.userId,
                newPlan: metadata.planId,
              }),
            });
            if (response.ok) {
              const rewardData = await response.json();
              console.log(`Referral reward processed: ${JSON.stringify(rewardData)}`);
            }
          } catch (rewardError) {
            console.error('Referral reward processing error:', rewardError);
          }
        }
        break;
      }

      case 'customer.subscription.updated': {
        const subscription = event.data.object as Stripe.Subscription;
        const customerId = subscription.customer as string;

        const user = await prisma.user.findFirst({
          where: { stripeCustomerId: customerId },
        });

        if (user) {
          await prisma.user.update({
            where: { id: user.id },
            data: {
              subscriptionStatus: subscription.status,
            },
          });
          console.log(`Updated subscription status for user ${user.id}: ${subscription.status}`);
        }
        break;
      }

      case 'customer.subscription.deleted': {
        const subscription = event.data.object as Stripe.Subscription;
        const customerId = subscription.customer as string;

        const user = await prisma.user.findFirst({
          where: { stripeCustomerId: customerId },
        });

        if (user) {
          await prisma.user.update({
            where: { id: user.id },
            data: {
              subscriptionPlan: 'dreamer',
              subscriptionStatus: 'cancelled',
              stripeSubscriptionId: null,
            },
          });
          console.log(`Cancelled subscription for user ${user.id}`);
        }
        break;
      }

      case 'invoice.payment_failed': {
        const invoice = event.data.object as Stripe.Invoice;
        const customerId = invoice.customer as string;

        const user = await prisma.user.findFirst({
          where: { stripeCustomerId: customerId },
        });

        if (user) {
          await prisma.user.update({
            where: { id: user.id },
            data: {
              subscriptionStatus: 'past_due',
            },
          });
          console.log(`Payment failed for user ${user.id}`);
        }
        break;
      }

      default:
        console.log(`Unhandled event type: ${event.type}`);
    }

    return NextResponse.json({ received: true });
  } catch (error: any) {
    console.error('Webhook handler error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
