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

  // --- Public Domain Classics Library ---
  const adminUser = await prisma.user.findUnique({ where: { email: 'atone1977@yahoo.com' } });
  if (adminUser) {
    const publicDomainBooks = [
      {
        title: 'Dracula',
        author: 'Bram Stoker',
        genre: 'Gothic Horror',
        description: 'The classic vampire tale told through letters and diary entries as Count Dracula attempts to move from Transylvania to England to spread the undead curse.',
        chapters: [
          { index: 0, title: 'Jonathan Harker\'s Journal', content: 'Left Munich at 8:35 P.M., on 1st May, arriving at Vienna early next morning. The impression I had was that we were leaving the West and entering the East...' },
          { index: 1, title: 'Mina Murray\'s Journal', content: 'Lucy met me at the station, looking sweeter and lovelier than ever. We drove up to the house at the Crescent in which they had rooms...' },
          { index: 2, title: 'The Demeter', content: 'The strange ship had arrived at Whitby during the great storm. When they boarded her they found not one living soul...' },
        ],
      },
      {
        title: 'Frankenstein',
        author: 'Mary Shelley',
        genre: 'Gothic Science Fiction',
        description: 'A young scientist creates a sapient creature in an unorthodox experiment, exploring themes of creation, responsibility, and what it means to be human.',
        chapters: [
          { index: 0, title: 'The Letters', content: 'You will rejoice to hear that no disaster has accompanied the commencement of an enterprise which you have regarded with such evil forebodings...' },
          { index: 1, title: 'The Creation', content: 'It was on a dreary night of November that I beheld the accomplishment of my toils. With an anxiety that almost amounted to agony...' },
          { index: 2, title: 'The Creature Speaks', content: 'It is with considerable difficulty that I remember the original era of my being; all the events of that period appear confused and indistinct...' },
        ],
      },
      {
        title: 'Pride and Prejudice',
        author: 'Jane Austen',
        genre: 'Romance / Social Satire',
        description: 'The turbulent relationship between Elizabeth Bennet and Fitzwilliam Darcy as they overcome their pride and prejudice toward one another.',
        chapters: [
          { index: 0, title: 'A Truth Universally Acknowledged', content: 'It is a truth universally acknowledged, that a single man in possession of a good fortune, must be in want of a wife...' },
          { index: 1, title: 'The Meryton Ball', content: 'Mr. Bingley was good-looking and gentlemanlike; he had a pleasant countenance, and easy, unaffected manners...' },
          { index: 2, title: 'Mr. Darcy\'s Letter', content: 'Be not alarmed, madam, on receiving this letter, by the apprehension of its containing any repetition of those sentiments...' },
        ],
      },
      {
        title: 'The Great Gatsby',
        author: 'F. Scott Fitzgerald',
        genre: 'Literary Fiction / Tragedy',
        description: 'A mysterious millionaire\'s obsession with a beautiful former debutante, set against the backdrop of the Roaring Twenties, exploring the American Dream.',
        chapters: [
          { index: 0, title: 'West Egg', content: 'In my younger and more vulnerable years my father gave me some advice that I\'ve been turning over in my mind ever since...' },
          { index: 1, title: 'Gatsby\'s Party', content: 'There was music from my neighbor\'s house through the summer nights. In his blue gardens men and girls came and went like moths...' },
          { index: 2, title: 'The Green Light', content: 'Gatsby believed in the green light, the orgastic future that year by year recedes before us. It eluded us then, but that\'s no matter...' },
        ],
      },
      {
        title: 'Jane Eyre',
        author: 'Charlotte Brontë',
        genre: 'Gothic Romance',
        description: 'An orphaned girl grows into a strong, independent woman who becomes governess at the mysterious Thornfield Hall, falling in love with its brooding master.',
        chapters: [
          { index: 0, title: 'Gateshead', content: 'There was no possibility of taking a walk that day. We had been wandering, indeed, in the leafless shrubbery an hour in the morning...' },
          { index: 1, title: 'Thornfield Hall', content: 'A new chapter in a novel is something like a new scene in a play; and when I draw up the curtain this time, reader...' },
          { index: 2, title: 'The Secret of Thornfield', content: 'In the deep shade, at the farther end of the room, a figure ran backwards and forwards. What it was, whether beast or human being...' },
        ],
      },
      {
        title: 'The Picture of Dorian Gray',
        author: 'Oscar Wilde',
        genre: 'Gothic / Philosophical Fiction',
        description: 'A young man sells his soul for eternal youth and beauty, while his portrait ages and records every sin, exploring vanity, corruption, and morality.',
        chapters: [
          { index: 0, title: 'The Studio', content: 'The studio was filled with the rich odour of roses, and when the light summer wind stirred amidst the trees of the garden...' },
          { index: 1, title: 'The Portrait', content: 'As he thought of it, a sharp pang of pain struck through him like a knife, and made each delicate fibre of his nature quiver...' },
          { index: 2, title: 'The Final Act', content: 'It was a lovely night, so warm that he threw his coat over his arm and did not even put his silk scarf round his throat...' },
        ],
      },
      {
        title: 'Wuthering Heights',
        author: 'Emily Brontë',
        genre: 'Gothic Romance / Tragedy',
        description: 'The intense, almost demonic love story between Catherine Earnshaw and Heathcliff on the wild Yorkshire moors — passion that transcends even death.',
        chapters: [
          { index: 0, title: 'Lockwood\'s Visit', content: '1801 — I have just returned from a visit to my landlord — the solitary neighbour that I shall be troubled with...' },
          { index: 1, title: 'Nelly\'s Tale', content: 'Before I came to live here, she commenced — waiting no further invitation to her story — I was almost always at Wuthering Heights...' },
          { index: 2, title: 'Catherine\'s Ghost', content: 'About twelve o\'clock that night was born the Catherine you saw at Wuthering Heights: a puny, seven-months\' child...' },
        ],
      },
      {
        title: 'The Strange Case of Dr Jekyll and Mr Hyde',
        author: 'Robert Louis Stevenson',
        genre: 'Gothic Horror / Mystery',
        description: 'A London lawyer investigates strange occurrences between his old friend Dr. Jekyll and the sinister Mr. Hyde — a chilling exploration of dual human nature.',
        chapters: [
          { index: 0, title: 'Story of the Door', content: 'Mr. Utterson the lawyer was a man of a rugged countenance that was never lighted by a smile; cold, scanty and embarrassed in discourse...' },
          { index: 1, title: 'Dr. Jekyll Was Quite at Ease', content: 'A fortnight later, by excellent good fortune, the doctor gave one of his pleasant dinners to some five or six old cronies...' },
          { index: 2, title: 'Henry Jekyll\'s Full Statement', content: 'I was born in the year 18— to a large fortune, endowed besides with excellent parts, inclined by nature to industry...' },
        ],
      },
    ];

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
            userId: adminUser.id,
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
