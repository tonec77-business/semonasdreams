import type { Metadata } from 'next';
import { PricingContent } from './pricing-content';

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

export default function PricingPage() {
  return <PricingContent />;
}
