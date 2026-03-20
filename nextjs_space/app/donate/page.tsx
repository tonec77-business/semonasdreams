import type { Metadata } from 'next';
import DonateContent from './donate-content';

export const metadata: Metadata = {
  title: "Support Us - Semona's Dreams",
  description: 'Help us keep building the future of AI-powered storytelling. Your support keeps the dream alive.',
  openGraph: {
    title: "Support Semona's Dreams",
    description: 'Help us keep building the future of AI-powered storytelling.',
    images: ['/og-image.png'],
  },
};

export default function DonatePage() {
  return <DonateContent />;
}
