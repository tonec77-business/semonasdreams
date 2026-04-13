import { MetadataRoute } from 'next';

export const dynamic = 'force-dynamic';

export default function robots(): MetadataRoute.Robots {
  const siteUrl = 'https://semonasdreams.com';

  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/api/og', '/api/video-sitemap'],
        disallow: [
          '/api/',
          '/admin/',
          '/dashboard/',
          '/profile/',
          '/projects/',
          '/create/',
          '/director/',
          '/workspace/',
          '/friends/',
          '/marketing/',
        ],
      },
    ],
    sitemap: [`${siteUrl}/sitemap.xml`, `${siteUrl}/api/video-sitemap`],
  };
}
