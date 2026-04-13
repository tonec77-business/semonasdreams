import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Providers } from './providers';
import GoogleAnalytics from './components/google-analytics';

const inter = Inter({ subsets: ['latin'] });

export const dynamic = 'force-dynamic';

const CANONICAL_DOMAIN = 'https://semonasdreams.com';

export const metadata: Metadata = {
  metadataBase: new URL(CANONICAL_DOMAIN),
  alternates: {
    canonical: '/',
  },
  title: {
    default: "Semona's Dreams - Turn Your Books or Thoughts to Movies",
    template: "%s | Semona's Dreams",
  },
  description: "Turn your books or thoughts into beautifully animated movies with AI-generated illustrations, narration, and cinematic storytelling.",
  keywords: ['book to movie', 'AI movie maker', 'book adaptation', 'AI storytelling', 'cinematic books', 'text to video', 'AI narration', 'book visualization'],
  authors: [{ name: "Semona's Dreams" }],
  creator: "Semona's Dreams",
  publisher: "Semona's Dreams",
  icons: { icon: '/favicon.svg', shortcut: '/favicon.svg' },
  openGraph: {
    type: 'website',
    siteName: "Semona's Dreams",
    title: "Semona's Dreams - Turn Your Books or Thoughts to Movies",
    description: "Transform any book or idea into a cinematic movie experience with AI-generated illustrations, professional narration, and stunning motion.",
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: "Semona's Dreams - AI-Powered Book to Movie Platform" }],
    locale: 'en_US',
  },
  twitter: {
    card: 'summary_large_image',
    title: "Semona's Dreams - Turn Books into Movies with AI",
    description: "Transform any book into a cinematic movie experience with AI-generated illustrations and narration.",
    images: ['/og-image.png'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script src="https://apps.abacus.ai/chatllm/appllm-lib.js"></script>
        <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;0,600;0,700;1,400;1,500;1,600;1,700&family=Playfair+Display:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500;1,600;1,700&display=swap" rel="stylesheet" />
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#D4AF37" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="Semona's Dreams" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon-180x180.png" />
        <link rel="apple-touch-icon" sizes="152x152" href="/apple-touch-icon-152x152.png" />
      </head>
      <body className={`${inter.className} bg-[#0a0a0a] text-white min-h-screen`} suppressHydrationWarning>
        <Providers>{children}</Providers>
        <GoogleAnalytics />
      </body>
    </html>
  );
}
