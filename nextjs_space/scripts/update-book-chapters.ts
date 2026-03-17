import { PrismaClient } from '@prisma/client';
import { publicDomainBooks } from './public-domain-books';

const prisma = new PrismaClient();

async function updateChapters() {
  console.log('Starting chapter update for public domain books...');

  const adminUser = await prisma.user.findUnique({ where: { email: 'atone1977@yahoo.com' } });
  if (!adminUser) {
    console.error('Admin user not found. Aborting.');
    return;
  }

  for (const bookData of publicDomainBooks) {
    const book = await prisma.book.findFirst({
      where: { title: bookData.title, userId: adminUser.id, isPublic: true },
    });

    if (book) {
      const chapters = [
        {
          index: 0,
          title: `Chapter 1: An Introduction to ${bookData.title}`,
          text: bookData.description, // Use description as first chapter
        },
        {
          index: 1,
          title: 'Chapter 2: The Story Unfolds',
          text: `This is a placeholder for the second chapter of ${bookData.title}. The full text of this classic is in the public domain and can be found through various online sources.`,
        },
      ];

      await prisma.book.update({
        where: { id: book.id },
        data: {
          chapterData: JSON.stringify(chapters),
          totalChapters: chapters.length,
        },
      });
      console.log(`Updated chapters for: ${book.title}`);
    } else {
      console.log(`Book not found, skipping: ${bookData.title}`);
    }
  }

  console.log('Chapter update complete.');
}

updateChapters()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
