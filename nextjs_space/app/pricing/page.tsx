import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { PricingContent } from './pricing-content';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: "Pricing - Semona's Dreams",
  description: 'Choose the perfect plan to turn your books into cinematic movies. From Storyteller to Studio, find the right fit for your creative vision.',
  openGraph: {
    title: "Pricing Plans | Semona's Dreams",
    description: 'Affordable plans to transform books into AI-powered cinematic experiences. Start with Storyteller at $12.99/month.',
    images: ['/og-image.png'],
  },
  twitter: {
    card: 'summary_large_image',
    title: "Pricing Plans | Semona's Dreams",
    description: 'Affordable plans to transform books into AI-powered cinematic experiences.',
    images: ['/og-image.png'],
  },
};

export default async function PricingPage() {
  let pricingEnabled = false;
  try {
    const setting = await prisma.siteSetting.findUnique({
      where: { key: 'pricing_page_enabled' },
    });
    pricingEnabled = setting?.value === 'true';
  } catch (e) {
    // If DB fails, keep hidden
  }

  if (!pricingEnabled) {
    redirect('/');
  }

  return <PricingContent />;
}
