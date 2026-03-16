import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const testHash = await bcrypt.hash('johndoe123', 10);
  await prisma.user.upsert({
    where: { email: 'john@doe.com' },
    update: {},
    create: { email: 'john@doe.com', name: 'John Doe', password: testHash, role: 'admin' },
  });

  const adminHash = await bcrypt.hash('Admin@2024!', 10);
  await prisma.user.upsert({
    where: { email: 'atone1977@yahoo.com' },
    update: {},
    create: { email: 'atone1977@yahoo.com', name: 'Admin', password: adminHash, role: 'admin' },
  });

  const authorHash = await bcrypt.hash('Author@2024!', 10);
  await prisma.user.upsert({
    where: { email: 'author@semonasdreams.com' },
    update: { role: 'author' },
    create: { email: 'author@semonasdreams.com', name: 'Semona Author', password: authorHash, role: 'author' },
  });

  const familyHash = await bcrypt.hash('Family@2024!', 10);
  await prisma.user.upsert({
    where: { email: 'lovebnjoy805@gmail.com' },
    update: { isVIP: true, vipType: 'forever', vipReason: 'Family - lifetime free access', vipGrantedBy: 'admin' },
    create: { email: 'lovebnjoy805@gmail.com', name: 'Semona Family', password: familyHash, role: 'USER', isVIP: true, vipType: 'forever', vipReason: 'Family - lifetime free access', vipGrantedBy: 'admin' },
  });

  // Sample book for VIP family user
  const familyUser = await prisma.user.findUnique({ where: { email: 'lovebnjoy805@gmail.com' } });
  if (familyUser) {
    const existingBook = await prisma.book.findFirst({ where: { userId: familyUser.id, title: 'The Secret Garden of Dreams' } });
    if (!existingBook) {
      await prisma.book.create({
        data: {
          title: 'The Secret Garden of Dreams',
          author: 'Frances Hodgson Burnett (Adapted)',
          fileName: 'secret-garden-of-dreams.pdf',
          fileType: 'application/pdf',
          status: 'active',
          description: 'A magical retelling where a lonely girl discovers a hidden garden that brings cinematic visions to life.',
          genre: 'Fantasy / Drama',
          totalChapters: 3,
          chapterData: JSON.stringify([
            { index: 0, title: 'The Forgotten Key', content: 'Mary Lennox arrived at Misselthwaite Manor on a winter evening...' },
            { index: 1, title: 'The Garden Awakens', content: 'Spring came slowly to the moors, but when it arrived, it transformed everything...' },
            { index: 2, title: 'Dreams Take Flight', content: 'The garden revealed its true magic on the night of the first full moon of summer...' },
          ]),
          extractedText: 'The Secret Garden of Dreams - A cinematic adaptation...',
          userId: familyUser.id,
        },
      });
      console.log('Created sample book for VIP family user');
    }
  }

  console.log('Seeded users successfully');
}

main().catch(console.error).finally(() => prisma.$disconnect());
