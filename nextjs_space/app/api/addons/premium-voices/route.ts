import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

// Premium voices - available only after purchasing the Premium Voice Pack add-on
const PREMIUM_VOICES = [
  { name: 'Morgan (Cinematic)', voiceId: 'en-US-DavisNeural', language: 'en-US', languageName: 'English (US)', gender: 'male' as const, style: 'cinematic', premium: true },
  { name: 'Scarlett (Dramatic)', voiceId: 'en-US-JaneNeural', language: 'en-US', languageName: 'English (US)', gender: 'female' as const, style: 'dramatic', premium: true },
  { name: 'James (Documentary)', voiceId: 'en-GB-ThomasNeural', language: 'en-GB', languageName: 'English (UK)', gender: 'male' as const, style: 'documentary', premium: true },
  { name: 'Helena (Ethereal)', voiceId: 'en-GB-MaisieNeural', language: 'en-GB', languageName: 'English (UK)', gender: 'female' as const, style: 'ethereal', premium: true },
  { name: 'Antonio (Epic)', voiceId: 'en-US-TonyNeural', language: 'en-US', languageName: 'English (US)', gender: 'male' as const, style: 'epic', premium: true },
  { name: 'Cate (Narrator)', voiceId: 'en-AU-FreyaNeural', language: 'en-AU', languageName: 'English (Australia)', gender: 'female' as const, style: 'narrator', premium: true },
];

// GET - Return premium voices if user has purchased the pack for a project
export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const user = await prisma.user.findUnique({ where: { email: session.user.email } });
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    const { searchParams } = new URL(req.url);
    const projectId = searchParams.get('projectId');

    // Check if user has premium voice pack for this project
    const hasPurchase = await prisma.addOnPurchase.findFirst({
      where: {
        userId: user.id,
        addonType: 'premium_voice_pack',
        status: 'active',
        ...(projectId ? { projectId } : {}),
      },
    });

    return NextResponse.json({
      hasPremiumVoices: !!hasPurchase,
      premiumVoices: hasPurchase ? PREMIUM_VOICES : [],
    });
  } catch (error: any) {
    console.error('Premium voices error:', error);
    return NextResponse.json({ error: 'Failed to check premium voices' }, { status: 500 });
  }
}
