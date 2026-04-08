import { withAuth } from 'next-auth/middleware';
import { NextResponse, NextRequest } from 'next/server';
import { getToken } from 'next-auth/jwt';

// Paths that are always public (no auth required)
const PUBLIC_BOOK_DETAIL = /^\/books\/[^/]+$/; // /books/[id] — individual book pages for SEO

export default async function middleware(req: NextRequest) {
  const path = req.nextUrl.pathname;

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
  matcher: ['/dashboard/:path*', '/books/:path*', '/projects/:path*', '/author/:path*'],
};
