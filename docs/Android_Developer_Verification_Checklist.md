# Android Developer Verification Checklist

**Semona's Dreams** &nbsp;·&nbsp; `com.semonasdreams.app` &nbsp;·&nbsp; Prepared Apr 17, 2026

---

## Why this matters

Starting **September 2026**, Google requires every Android app installed on certified devices (in select countries) to have its **package name + signing-key fingerprint** registered against a verified developer account. Apps that aren't registered by the deadline will stop being installable on those devices.

On Apr 17, 2026, Google auto-registered all Play-distributed Semona's Dreams apps to the verified developer account **Tonec77**. This checklist walks through confirming that registration and covering the edge cases (sideloaded builds, Play App Signing re-signing key).

---

## Part 1 — What's already verified in the codebase

These items were audited on the TWA project (`/home/ubuntu/semonas-twa/`) and the Next.js assetlinks route. **No action needed** — just for your reference.

| Item | Value | Status |
|---|---|---|
| Package name (build.gradle `applicationId`) | `com.semonasdreams.app` | ✓ consistent |
| Namespace | `com.semonasdreams.app` | ✓ matches |
| Manifest placeholder `hostName` | `semonasdreams.com` | ✓ matches canonical domain |
| Manifest placeholder `defaultUrl` | `https://semonasdreams.com` | ✓ matches |
| Signing config points at | `app/keystore.jks`, alias `semonasdreams` | ✓ exists on disk |
| Keystore validity | Apr 11, 2026 → Aug 27, 2053 | ✓ 27-year window |
| Upload-key SHA-1 | `7A:A7:57:50:14:3A:72:D9:C8:5D:07:27:3A:6A:AF:2E:52:D7:C3:A7` | ✓ recorded |
| Upload-key SHA-256 | `35:50:AC:5F:7F:53:A3:B9:61:37:F0:54:15:66:F8:B0:76:B1:AD:86:98:DE:AA:54:41:3E:77:2D:29:D4:23:06` | ✓ recorded |
| `.env` var `PLAY_STORE_SHA256_FINGERPRINT` | matches upload key | ✓ set |
| `/.well-known/assetlinks.json` on prod | returns correct JSON with SHA-256 | ✓ live |
| Route collision `public/.well-known` vs `app/.well-known` | removed the static duplicate | ✓ fixed today |
| Assetlinks route now supports multiple fingerprints | comma-separated in env var | ✓ upgraded today |

---

## Part 2 — Action items (in order)

### □ Step 1. Confirm the Play Console auto-registration

1. Go to <https://play.google.com/console>.
2. Sign in as **Tonec77@gmail.com**.
3. Click **Home** (top-left nav).
4. Look for a banner titled *“Android developer verification”* or a card under *“App integrity”*.
5. Confirm the Semona's Dreams entry shows:
   - Package name: `com.semonasdreams.app`
   - Status: **Registered ✓** (green check)
6. If you see a draft app that failed to register, open it and set its package name, then resubmit.

---

### □ Step 2. Retrieve the Play App Signing fingerprint

Google Play re-signs uploaded APKs/AABs with its own key (Play App Signing) before distribution. That means the installed app's signature is **different** from your upload key. For assetlinks to verify correctly for Play-installed users, the Play-signed fingerprint must also be listed.

1. Play Console → **Release** → **Setup** → **App integrity** → **App signing** tab.
2. Copy the **SHA-256 certificate fingerprint** under *App signing key certificate*.
3. It will look like: `AB:CD:EF:01:…:FF` (64 hex chars, colon-delimited).

---

### □ Step 3. Add the Play-signed fingerprint to the website

1. Open the project `.env` file (or the Abacus Settings → Env Vars tab).
2. Update `PLAY_STORE_SHA256_FINGERPRINT` to be **comma-separated**:

   ```
   PLAY_STORE_SHA256_FINGERPRINT=35:50:AC:5F:7F:53:A3:B9:61:37:F0:54:15:66:F8:B0:76:B1:AD:86:98:DE:AA:54:41:3E:77:2D:29:D4:23:06,<PASTED-PLAY-FINGERPRINT>
   ```

3. Redeploy the site. The `/.well-known/assetlinks.json` route will now return both fingerprints inside `sha256_cert_fingerprints`.
4. Verify by visiting <https://semonasdreams.com/.well-known/assetlinks.json> — you should see both fingerprints listed.

---

### □ Step 4. (Only if sideloading outside Play) Register the upload key separately

Skip this step if the TWA is **only** distributed through the Play Store.

If you ever hand an `.apk` or `.aab` to a beta tester directly (Firebase App Distribution, email attachment, etc.), that install uses the **upload key** signature, not Google's. In that case:

1. Go to <https://play.google.com/console/developers/android-developer-verification>.
2. Click **Register additional key**.
3. Package: `com.semonasdreams.app`.
4. SHA-256 fingerprint: `35:50:AC:5F:7F:53:A3:B9:61:37:F0:54:15:66:F8:B0:76:B1:AD:86:98:DE:AA:54:41:3E:77:2D:29:D4:23:06`
5. Save.

---

### □ Step 5. Mark the admin TODO complete

A TODO card titled **“Confirm Play Console registration status”** has been added to the admin dashboard (`/admin/todos`, category `compliance`, priority `high`).

Once Steps 1–4 are done, tick it complete.

---

## Part 3 — Reference: where everything lives

| Thing | Path |
|---|---|
| TWA project | `/home/ubuntu/semonas-twa/` |
| TWA Gradle build | `/home/ubuntu/semonas-twa/app/build.gradle` |
| Upload keystore | `/home/ubuntu/semonas-twa/app/keystore.jks` |
| Keystore password | `SemonasDreams2026` (storePass + keyPass) |
| Key alias | `semonasdreams` |
| Assetlinks route | `nextjs_space/app/.well-known/assetlinks.json/route.ts` |
| Assetlinks env var | `PLAY_STORE_SHA256_FINGERPRINT` in `.env` |
| Play Console URL | <https://play.google.com/console> |
| Verification page | <https://play.google.com/console/developers/android-developer-verification> |
| Deadline | **September 2026** |

---

## Part 4 — Commands to regenerate the upload-key fingerprint

If you ever lose the fingerprint, re-extract it with:

```bash
keytool -list -v \
  -keystore /home/ubuntu/semonas-twa/app/keystore.jks \
  -alias semonasdreams \
  -storepass SemonasDreams2026 | grep SHA
```

---

*This checklist was auto-generated alongside the admin TODO and the assetlinks route upgrade on Apr 17, 2026. Keep it stored with the app-store submission artifacts.*
