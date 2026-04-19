import { MetadataRoute } from 'next';

export const dynamic = 'force-dynamic';

export default function robots(): MetadataRoute.Robots {
  const siteUrl = 'https://semonasdreams.com';

  const publicAllow = ['/', '/api/og', '/api/video-sitemap'];
  const privateDisallow = [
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
  ];

  // AI crawler user agents that should be explicitly allowed
  const aiCrawlers = [
    'GPTBot',
    'ChatGPT-User',
    'ClaudeBot',
    'anthropic-ai',
    'PerplexityBot',
    'Google-Extended',
    'Applebot-Extended',
    'Amazonbot',
    'Bytespider',
    'CCBot',
    'cohere-ai',
  ];

  return {
    rules: [
      // Explicit allow for AI crawlers (public pages only)
      ...aiCrawlers.map((bot) => ({
        userAgent: bot,
        allow: publicAllow,
        disallow: privateDisallow,
      })),
      // Default rule for all other crawlers
      {
        userAgent: '*',
        allow: publicAllow,
        disallow: privateDisallow,
      },
    ],
    sitemap: [`${siteUrl}/sitemap.xml`, `${siteUrl}/api/video-sitemap`],
  };
}
