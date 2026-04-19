import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

// Public endpoint to check specific feature flags (no auth required)
export async function GET() {
  try {
    const pricingSetting = await prisma.siteSetting.findUnique({
      where: { key: 'pricing_page_enabled' },
    });
    return NextResponse.json({
      pricing_page_enabled: pricingSetting?.value === 'true',
    });
  } catch (e) {
    console.error('Public site-settings error', e);
    // Default to hiding pricing if DB fails
    return NextResponse.json({ pricing_page_enabled: false });
  }
}
