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
  // Monthly Subscriptions
  storyteller_monthly: 'price_1TCSflELTwvSDzaSLF86PFev',
  visionary_monthly: 'price_1TAZjYELTwvSDzaSrDQNT96c',
  studio_monthly: 'price_1TAZjUELTwvSDzaSvEsCGNIR',
  // Annual Subscriptions (20% discount)
  storyteller_annual: 'price_1TCT23ELTwvSDzaSAjzl7tbi',
  visionary_annual: 'price_1TCT3cELTwvSDzaSGvozPErh',
  studio_annual: 'price_1TCT5QELTwvSDzaSzHehQ3Kg',
  // Credit packs (one-time)
  credits_5: 'price_1TCURnELTwvSDzaS8RIscJts',
  credits_15: 'price_1TCUSFELTwvSDzaSfmqYV5bc',
  credits_50: 'price_1TCUSrELTwvSDzaSqDfCDZcV',
};

export type BillingInterval = 'monthly' | 'annual';

// Plan configurations
export const PLANS = {
  dreamer: {
    name: 'Dreamer',
    priceId: null, // Free tier
    priceAmount: 0,
    annualPriceAmount: 0, // Free tier
    projectsPerMonth: 1,
    maxScenes: 10,
    resolution: '720p',
    watermark: true,
  },
  storyteller: {
    name: 'Storyteller',
    priceId: PRICE_IDS.storyteller_monthly,
    annualPriceId: PRICE_IDS.storyteller_annual,
    priceAmount: 999, // $9.99/mo in cents
    annualPriceAmount: 9588, // $95.88/yr ($7.99/mo × 12) — 20% off
    projectsPerMonth: 5,
    maxScenes: 15,
    resolution: '1080p',
    watermark: false,
  },
  visionary: {
    name: 'Visionary',
    priceId: PRICE_IDS.visionary_monthly,
    annualPriceId: PRICE_IDS.visionary_annual,
    priceAmount: 2499, // $24.99/mo in cents
    annualPriceAmount: 23988, // $239.88/yr ($19.99/mo × 12) — 20% off
    projectsPerMonth: 20,
    maxScenes: 20,
    resolution: '1080p',
    watermark: false,
  },
  studio: {
    name: 'Studio',
    priceId: PRICE_IDS.studio_monthly,
    annualPriceId: PRICE_IDS.studio_annual,
    priceAmount: 4999, // $49.99/mo in cents
    annualPriceAmount: 47988, // $479.88/yr ($39.99/mo × 12) — 20% off
    projectsPerMonth: -1, // Unlimited
    maxScenes: 30,
    resolution: '4K',
    watermark: false,
  },
};

export const CREDIT_PACKS = {
  pack_5: { credits: 5, priceAmount: 799, priceId: PRICE_IDS.credits_5 },
  pack_15: { credits: 15, priceAmount: 1999, priceId: PRICE_IDS.credits_15 },
  pack_50: { credits: 50, priceAmount: 4999, priceId: PRICE_IDS.credits_50 },
};
