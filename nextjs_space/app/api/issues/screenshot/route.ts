import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { getFileUrl } from '@/lib/s3';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const url = new URL(req.url);
    const path = url.searchParams.get('path');
    if (!path) {
      return NextResponse.json({ error: 'Missing path' }, { status: 400 });
    }

    const signedUrl = await getFileUrl(path, false);
    return NextResponse.redirect(signedUrl);
  } catch (error) {
    console.error('Screenshot fetch error:', error);
    return NextResponse.json({ error: 'Failed to get screenshot' }, { status: 500 });
  }
}
