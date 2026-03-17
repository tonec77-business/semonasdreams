import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { getFileUrl } from '@/lib/s3';

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { cloud_storage_path, isPublic } = await req.json();
    if (!cloud_storage_path) {
      return NextResponse.json({ error: 'Missing cloud_storage_path' }, { status: 400 });
    }

    const url = await getFileUrl(cloud_storage_path, isPublic ?? false);
    return NextResponse.json({ url });
  } catch (error) {
    console.error('Get URL error:', error);
    return NextResponse.json({ error: 'Failed to get file URL' }, { status: 500 });
  }
}
