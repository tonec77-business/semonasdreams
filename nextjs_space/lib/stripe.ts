import Stripe from 'stripe';
import { loadStripe, Stripe as StripeClient } from '@stripe/stripe-js';

// Server-side Stripe instance
export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2023-10-16' as any,
  typescript: true,
});

// Client-side Stripe promise (singleton pattern)
let stripePromise: Promise<StripeClient | null>;
export const getStripe = () => {
  if (!stripePromise) {
    stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!);
  }
  return stripePromise;
};

// Price IDs - these will be created in Stripe Dashboard
// For now, use price lookup keys or create prices programmatically
export const PRICE_IDS = {
  // Subscriptions
  storyteller_monthly: 'price_storyteller_monthly',
  visionary_monthly: 'price_visionary_monthly',
  studio_monthly: 'price_studio_monthly',
  // Credit packs (one-time)
  credits_5: 'price_credits_5',
  credits_15: 'price_credits_15',
  credits_50: 'price_credits_50',
};

// Plan configurations
export const PLANS = {
  dreamer: {
    name: 'Dreamer',
    priceId: null, // Free tier
    projectsPerMonth: 1,
    maxScenes: 10,
    resolution: '720p',
    watermark: true,
  },
  storyteller: {
    name: 'Storyteller',
    priceId: PRICE_IDS.storyteller_monthly,
    priceAmount: 999, // $9.99 in cents
    projectsPerMonth: 5,
    maxScenes: 15,
    resolution: '1080p',
    watermark: false,
  },
  visionary: {
    name: 'Visionary',
    priceId: PRICE_IDS.visionary_monthly,
    priceAmount: 2499, // $24.99 in cents
    projectsPerMonth: 20,
    maxScenes: 20,
    resolution: '1080p',
    watermark: false,
  },
  studio: {
    name: 'Studio',
    priceId: PRICE_IDS.studio_monthly,
    priceAmount: 4999, // $49.99 in cents
    projectsPerMonth: -1, // Unlimited
    maxScenes: 30,
    resolution: '4K',
    watermark: false,
  },
};

export const CREDIT_PACKS = {
  pack_5: { credits: 5, priceAmount: 799 },
  pack_15: { credits: 15, priceAmount: 1999 },
  pack_50: { credits: 50, priceAmount: 4999 },
};
