import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  // SHA-256 fingerprint from your Play Store signing certificate
  // Set PLAY_STORE_SHA256_FINGERPRINT in .env after generating your TWA signing key
  const sha256Fingerprint = process.env.PLAY_STORE_SHA256_FINGERPRINT || '';
  const packageName = 'com.semonasdreams.app';

  const assetlinks = [
    {
      relation: ['delegate_permission/common.handle_all_urls'],
      target: {
        namespace: 'android_app',
        package_name: packageName,
        sha256_cert_fingerprints: sha256Fingerprint
          ? [sha256Fingerprint]
          : [],
      },
    },
  ];

  return NextResponse.json(assetlinks, {
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'public, max-age=86400',
    },
  });
}
