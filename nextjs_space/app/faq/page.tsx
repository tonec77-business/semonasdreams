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

const faqJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: "What's expected of me as an author?",
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Very little. You upload your book — PDF, TXT, or EPUB — and the platform handles everything else: scene analysis, illustration, narration, and video assembly. You retain full ownership of all your content.',
      },
    },
    {
      '@type': 'Question',
      name: 'How does the process work?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Four steps. Upload your book file with basic info. The AI reads the chapter, breaks it into scenes, and writes cinematic narration. AI generates a unique illustration for every scene and pairs it with text-to-speech narration. Everything gets stitched into a polished video with motion effects, transitions, and narration.',
      },
    },
    {
      '@type': 'Question',
      name: 'How does Semona\'s Dreams make money?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No ads. No commercials. Ever. The model is straightforward subscriptions: Storyteller at $12.99/mo, Visionary at $29.99/mo, and Studio at $59.99/mo. Annual plans save up to $144/year.',
      },
    },
    {
      '@type': 'Question',
      name: 'How do authors earn money on the platform?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Authors earn a 50% revenue share. Every time a reader creates a video from one of your chapters, you earn 50% of the credit value they spend. Track earnings through your Author Analytics dashboard.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is there a free trial for authors?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. When you sign up as an author and upload your first book, you get a full month of Storyteller — completely free. No credit card required.',
      },
    },
    {
      '@type': 'Question',
      name: "What's the production timeline?",
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'A single chapter video typically generates in 3 to 8 minutes depending on scene count and complexity. No multi-day queue.',
      },
    },
    {
      '@type': 'Question',
      name: 'Who owns the content I create?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: "You do. You retain full ownership of all content created on the platform — AI-generated books, videos, images, and audio narrations. Semona's Dreams claims no ownership rights over your creations.",
      },
    },
    {
      '@type': 'Question',
      name: "How is Semona's Dreams different from competitors?",
      acceptedAnswer: {
        '@type': 'Answer',
        text: "Purpose-built for authors and storytellers. Flat subscription pricing instead of pay-per-minute costs, 50% author revenue share, free first month for authors, Director Suite for deep character control, 10+ visual aesthetics, and Full Movie Mode for Studio tier.",
      },
    },
    {
      '@type': 'Question',
      name: 'What is Full Movie Mode?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Full Movie Mode is a Studio-tier exclusive feature that lets you chain up to 12 chapter videos into a single cohesive film. Each chapter uses 1 video from your monthly subscription quota, plus a flat 100-credit assembly fee.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I use this for faith-based or ministry content?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: "Absolutely. Many features are ideal for faith-based creators: cinematic adaptations of devotional chapters, sermon illustrations, biblical story visualizations, and shareable ministry clips. The Director Suite lets you design characters with specific visual characteristics.",
      },
    },
  ],
};

export default function FAQPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <FAQContent />
    </>
  );
}
