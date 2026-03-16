import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { VOICE_LIBRARY, getAvailableLanguages, getVoicesForLanguage } from '@/lib/voices';

export const dynamic = 'force-dynamic';

// GET - Get available voices
export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const language = searchParams.get('language');

    if (language) {
      // Return voices for specific language
      const voices = getVoicesForLanguage(language);
      return NextResponse.json({ voices });
    }

    // Return all languages and full voice library
    const languages = getAvailableLanguages();
    return NextResponse.json({
      languages,
      voices: VOICE_LIBRARY,
    });
  } catch (error) {
    console.error('Failed to fetch voices:', error);
    return NextResponse.json({ error: 'Failed to fetch voices' }, { status: 500 });
  }
}
