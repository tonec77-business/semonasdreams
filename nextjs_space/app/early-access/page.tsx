import type { Metadata } from 'next';
import { EarlyAccessContent } from './early-access-content';

export const metadata: Metadata = {
  title: "Request Early Access | Semona's Dreams",
  description: 'Join the waitlist for Semona\'s Dreams — the AI platform that transforms your books into cinematic movie experiences. Be among the first authors to bring your stories to life.',
  openGraph: {
    title: "Request Early Access | Semona's Dreams",
    description: 'Join the waitlist for Semona\'s Dreams — the AI platform that transforms your books into cinematic movie experiences.',
    type: 'website',
  },
};

export default function EarlyAccessPage() {
  return <EarlyAccessContent />;
}
