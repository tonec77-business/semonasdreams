import { PrismaClient } from '@prisma/client';
const p = new PrismaClient();
async function run() {
  const existing = await p.adminTodo.findFirst({
    where: { title: { contains: 'Play Console registration' } }
  });
  if (existing) {
    console.log('Already exists:', existing.id, '-', existing.title, '| completed:', existing.completed);
    return;
  }
  const max = await p.adminTodo.findFirst({ orderBy: { sortOrder: 'desc' } });
  const next = (max?.sortOrder ?? 0) + 1;
  const todo = await p.adminTodo.create({
    data: {
      title: 'Confirm Play Console registration status',
      description:
        'Google auto-registered Semona\u2019s Dreams Play apps to the verified developer account (Tonec77) per the Android developer verification requirement (deadline: Sept 2026).\n\nAction items:\n1. Open Play Console \u2192 Home and confirm com.semonasdreams.app shows \u201cRegistered \u2713\u201d.\n2. Pull the Play App Signing SHA-256 from Release \u2192 Setup \u2192 App integrity \u2192 App signing.\n3. Append that fingerprint (comma-separated) to PLAY_STORE_SHA256_FINGERPRINT in .env so both upload-key and Play-key are in assetlinks.json.\n4. If sideloading an APK outside Play, register the upload key SHA-256 (35:50:AC:5F:\u2026:D4:23:06) on the Android Developer Verification page.\n5. Mark this TODO complete once Play Console shows \u201cRegistered \u2713\u201d for every package.',
      category: 'compliance',
      priority: 'high',
      sortOrder: next,
    },
  });
  console.log('Created TODO', todo.id, '-', todo.title);
}
run().catch(e => { console.error(e); process.exit(1); }).finally(() => p.$disconnect());
