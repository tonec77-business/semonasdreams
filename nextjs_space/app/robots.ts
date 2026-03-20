import { MetadataRoute } from 'next';
import { headers } from 'next/headers';

export const dynamic = 'force-dynamic';

export default function robots(): MetadataRoute.Robots {
  const headersList = headers();
  const host = headersList.get('x-forwarded-host') || 'semonasdreams.com';
  const protocol = 'https';
  const siteUrl = `${protocol}://${host}`;

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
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
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
