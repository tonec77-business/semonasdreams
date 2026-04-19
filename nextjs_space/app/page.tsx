import { LandingContent } from './components/landing-content';

const webAppJsonLd = {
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
    lowPrice: '12.99',
    highPrice: '59.99',
    offerCount: '3',
  },
  creator: {
    '@type': 'Organization',
    name: "Semona's Dreams",
    url: 'https://semonasdreams.com',
  },
};

const organizationJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: "Semona's Dreams",
  url: 'https://semonasdreams.com',
  logo: 'https://semonasdreams.com/hummingbird-logo.png',
  description: "AI-powered platform that transforms books and written stories into cinematic movie experiences with AI-generated illustrations, professional narration, and motion effects.",
  foundingDate: '2025',
  founder: {
    '@type': 'Person',
    name: 'Antonio Villanueva',
  },
  sameAs: [
    'https://www.instagram.com/semonasdreams/',
    'https://www.tiktok.com/@semonasdreams',
  ],
  contactPoint: {
    '@type': 'ContactPoint',
    contactType: 'customer support',
    url: 'https://semonasdreams.com/faq',
  },
};

export default function HomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(webAppJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
      />
      <LandingContent />
    </>
  );
}
