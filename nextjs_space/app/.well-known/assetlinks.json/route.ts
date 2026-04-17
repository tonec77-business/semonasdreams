import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/**
 * Digital Asset Links for the Semona's Dreams TWA (Trusted Web Activity).
 *
 * Android verifies that this origin owns the installed app by matching
 * the package_name + SHA-256 cert fingerprint against what the APK was signed with.
 *
 * Supports TWO fingerprints (comma-separated in the env var) because apps
 * distributed via Google Play get re-signed by Play App Signing — the upload
 * key and the Play-signed key have DIFFERENT fingerprints, and both should be
 * listed so the app verifies whether installed from Play or sideloaded.
 *
 *   PLAY_STORE_SHA256_FINGERPRINT=AA:BB:...,CC:DD:...
 *
 * Current known keys:
 *   - Upload key (keystore.jks from the TWA Gradle project):
 *     35:50:AC:5F:7F:53:A3:B9:61:37:F0:54:15:66:F8:B0:76:B1:AD:86:98:DE:AA:54:41:3E:77:2D:29:D4:23:06
 *   - Play App Signing key: fetch from Play Console -> Release -> Setup -> App integrity -> App signing
 */
export async function GET() {
  const raw = process.env.PLAY_STORE_SHA256_FINGERPRINT || '';
  const packageName = 'com.semonasdreams.app';

  const fingerprints = raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const assetlinks = [
    {
      relation: ['delegate_permission/common.handle_all_urls'],
      target: {
        namespace: 'android_app',
        package_name: packageName,
        sha256_cert_fingerprints: fingerprints,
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
