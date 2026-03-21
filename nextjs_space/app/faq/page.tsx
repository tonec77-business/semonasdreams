import { Metadata } from 'next';
import { FAQContent } from './faq-content';

export const metadata: Metadata = {
  title: 'FAQ - Semona\'s Dreams',
  description: 'Frequently asked questions about Semona\'s Dreams — the AI-powered platform that transforms books into cinematic video experiences.',
  openGraph: {
    title: 'FAQ - Semona\'s Dreams',
    description: 'Everything authors and creators need to know about Semona\'s Dreams.',
    images: ['/og-image.png'],
  },
};

export default function FAQPage() {
  return <FAQContent />;
}
