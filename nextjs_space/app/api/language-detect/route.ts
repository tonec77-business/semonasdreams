import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { detectLanguage, getAvailableLanguages } from '@/lib/language-detect';

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { text } = body;

    if (!text || typeof text !== 'string') {
      return NextResponse.json({ error: 'Text is required' }, { status: 400 });
    }

    const result = detectLanguage(text);
    
    return NextResponse.json({
      ...result,
      availableLanguages: getAvailableLanguages(),
    });
  } catch (err) {
    console.error('Language detection error:', err);
    return NextResponse.json({ error: 'Detection failed' }, { status: 500 });
  }
}

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  return NextResponse.json({
    languages: getAvailableLanguages(),
  });
}
