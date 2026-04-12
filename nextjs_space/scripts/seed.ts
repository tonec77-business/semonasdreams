import { PrismaClient } from '@prisma/client';
import { publicDomainBooks as allPublicBooksData } from './public-domain-books';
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
    update: { role: 'admin', isVIP: true, vipType: 'forever', vipReason: 'Site owner' },
    create: { email: 'atone1977@yahoo.com', name: 'Admin', password: adminHash, role: 'admin', isVIP: true, vipType: 'forever', vipReason: 'Site owner' },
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
            { index: 0, title: 'The Forgotten Key', text: 'Mary Lennox arrived at Misselthwaite Manor on a winter evening...' },
            { index: 1, title: 'The Garden Awakens', text: 'Spring came slowly to the moors, but when it arrived, it transformed everything...' },
            { index: 2, title: 'Dreams Take Flight', text: 'The garden revealed its true magic on the night of the first full moon of summer...' },
          ]),
          extractedText: 'The Secret Garden of Dreams - A cinematic adaptation...',
          user: { connect: { id: familyUser.id } },
        },
      });
      console.log('Created sample book for VIP family user');
    }
  }

  // --- Public Domain Classics Library ---
  const adminUser = await prisma.user.findUnique({ where: { email: 'atone1977@yahoo.com' } });
  if (adminUser) {
    const publicDomainBooks = allPublicBooksData.map(b => ({ ...b, chapters: [{ index: 0, title: 'Chapter 1', text: `An AI-generated summary of ${b.title}.` }] }));

    for (const book of publicDomainBooks) {
      const existing = await prisma.book.findFirst({
        where: { userId: adminUser.id, title: book.title },
      });
      if (!existing) {
        await prisma.book.create({
          data: {
            title: book.title,
            author: book.author,
            fileName: `${book.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.txt`,
            fileType: 'text/plain',
            status: 'active',
            description: book.description,
            genre: book.genre,
            totalChapters: book.chapters.length,
            chapterData: JSON.stringify(book.chapters),
            extractedText: `${book.title} by ${book.author} — Public Domain Classic`,
            isPublic: true,
            user: { connect: { id: adminUser.id } },
          },
        });
        console.log(`Created public domain book: ${book.title}`);
      }
    }
    console.log('Public domain classics seeded');
  }

  // ═══════════════════════════════════════════════════════════════
  // AUTO-ADD PUBLIC BOOKS TO ALL EXISTING USERS' LIBRARIES
  // (migration: ensures existing users don't lose access)
  // ═══════════════════════════════════════════════════════════════
  const allPublicBooks = await prisma.book.findMany({ where: { isPublic: true }, select: { id: true } });
  const allUsers = await prisma.user.findMany({ select: { id: true } });
  
  for (const user of allUsers) {
    for (const book of allPublicBooks) {
      await prisma.userLibrary.upsert({
        where: { userId_bookId: { userId: user.id, bookId: book.id } },
        update: {},
        create: { userId: user.id, bookId: book.id },
      });
    }
  }
  console.log(`Auto-added ${allPublicBooks.length} public books to ${allUsers.length} users' libraries`);

  console.log('Seeded users successfully');
}

main().catch(console.error).finally(() => prisma.$disconnect());