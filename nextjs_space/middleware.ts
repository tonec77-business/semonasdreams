import { NextResponse, NextRequest } from 'next/server';
import { getToken } from 'next-auth/jwt';

const CANONICAL_DOMAIN = 'semonasdreams.com';

// Paths that are always public (no auth required)
const PUBLIC_BOOK_DETAIL = /^\/books\/[^/]+$/; // /books/[id] — individual book pages for SEO

// Auth-protected path patterns
const AUTH_PATHS = ['/dashboard', '/books', '/projects', '/author'];

export default async function middleware(req: NextRequest) {
  const forwardedHost = req.headers.get('x-forwarded-host') || '';
  const path = req.nextUrl.pathname;

  // 301 redirect non-canonical domains to semonasdreams.com (SEO canonical)
  // Only redirect when x-forwarded-host is present and is a known non-canonical domain
  if (forwardedHost && forwardedHost.includes('abacusai.app')) {
    const url = new URL(`https://${CANONICAL_DOMAIN}${path}${req.nextUrl.search}`);
    return NextResponse.redirect(url, 301);
  }

  // Only run auth logic on protected paths
  const isAuthPath = AUTH_PATHS.some(p => path === p || path.startsWith(p + '/'));
  if (!isAuthPath) {
    return NextResponse.next();
  }

  // Allow individual book detail pages through without auth (for SEO / Googlebot)
  if (PUBLIC_BOOK_DETAIL.test(path)) {
    return NextResponse.next();
  }

  // For all other matched paths, enforce authentication
  const token = await getToken({ req });

  if (!token) {
    const loginUrl = new URL('/login', req.url);
    loginUrl.searchParams.set('callbackUrl', req.url);
    return NextResponse.redirect(loginUrl);
  }

  // Protect author routes — only 'author' and 'admin' roles
  if (path.startsWith('/author')) {
    if (token.role !== 'author' && token.role !== 'admin') {
      return NextResponse.redirect(new URL('/dashboard', req.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon\\.svg|hummingbird|sw\\.js|manifest\\.json|api/).*)'],
};
