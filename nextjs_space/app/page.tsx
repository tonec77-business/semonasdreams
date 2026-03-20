import { LandingContent } from './components/landing-content';

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: "Semona's Dreams",
  url: 'https://semonasdreams.com',
  description: 'Turn your books or thoughts into beautifully animated movies with AI-generated illustrations, narration, and cinematic storytelling.',
  applicationCategory: 'MultimediaApplication',
  operatingSystem: 'Web',
  offers: {
    '@type': 'AggregateOffer',
    priceCurrency: 'USD',
    lowPrice: '9.99',
    highPrice: '49.99',
    offerCount: '3',
  },
  creator: {
    '@type': 'Organization',
    name: "Semona's Dreams",
    url: 'https://semonasdreams.com',
  },
};

export default function HomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <LandingContent />
    </>
  );
}
