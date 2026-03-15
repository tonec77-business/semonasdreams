import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const sampleBookContent = `
CHAPTER 1: THE AWAKENING

The morning sun cast golden rays through the ancient oak trees as Elena opened her eyes. She had dreamed of flying again—soaring over mountains covered in mist, her arms spread wide like the wings of a hummingbird.

"Another day in the village," she whispered, but something felt different. The air itself seemed to shimmer with possibility.

She walked to her window and gasped. The garden below had transformed overnight. Where once there were simple roses, now there bloomed flowers of every color imaginable—some she had never seen before. And in the center, a small golden bird hovered, watching her with knowing eyes.

CHAPTER 2: THE JOURNEY BEGINS

Elena packed her weathered leather satchel with essentials: a compass that had belonged to her grandmother, a notebook filled with her sketches, and a small vial of starlight she had collected on the last full moon.

The golden hummingbird waited at the garden gate, its wings a blur of light. Without a word—for words seemed unnecessary—it turned and flew north, toward the mountains that had always called to her in her dreams.

She followed, leaving behind everything she had known, stepping into a story that had been waiting for her all along.

CHAPTER 3: THE ENCHANTED FOREST

The forest grew denser as Elena ventured deeper. Trees twisted into impossible shapes, their branches forming archways of silver and gold. Bioluminescent mushrooms lit her path with soft blue light.

"Who dares enter the Whispering Woods?" a voice echoed from everywhere and nowhere.

Elena stood tall. "I am Elena, seeker of stories, follower of the golden bird."

The trees parted to reveal a clearing where an ancient storyteller sat by a fire that burned with flames of pure imagination. "Then sit, child," he said with a smile that held centuries of wisdom. "Let me tell you of your destiny."
`;

const chapterData = [
  {
    index: 0,
    title: "Chapter 1: The Awakening",
    content: "The morning sun cast golden rays through the ancient oak trees as Elena opened her eyes. She had dreamed of flying again—soaring over mountains covered in mist, her arms spread wide like the wings of a hummingbird.\n\n\"Another day in the village,\" she whispered, but something felt different. The air itself seemed to shimmer with possibility.\n\nShe walked to her window and gasped. The garden below had transformed overnight. Where once there were simple roses, now there bloomed flowers of every color imaginable—some she had never seen before. And in the center, a small golden bird hovered, watching her with knowing eyes."
  },
  {
    index: 1,
    title: "Chapter 2: The Journey Begins",
    content: "Elena packed her weathered leather satchel with essentials: a compass that had belonged to her grandmother, a notebook filled with her sketches, and a small vial of starlight she had collected on the last full moon.\n\nThe golden hummingbird waited at the garden gate, its wings a blur of light. Without a word—for words seemed unnecessary—it turned and flew north, toward the mountains that had always called to her in her dreams.\n\nShe followed, leaving behind everything she had known, stepping into a story that had been waiting for her all along."
  },
  {
    index: 2,
    title: "Chapter 3: The Enchanted Forest",
    content: "The forest grew denser as Elena ventured deeper. Trees twisted into impossible shapes, their branches forming archways of silver and gold. Bioluminescent mushrooms lit her path with soft blue light.\n\n\"Who dares enter the Whispering Woods?\" a voice echoed from everywhere and nowhere.\n\nElena stood tall. \"I am Elena, seeker of stories, follower of the golden bird.\"\n\nThe trees parted to reveal a clearing where an ancient storyteller sat by a fire that burned with flames of pure imagination. \"Then sit, child,\" he said with a smile that held centuries of wisdom. \"Let me tell you of your destiny.\""
  }
];

async function seedTestBook() {
  // Find test user
  const testUser = await prisma.user.findUnique({
    where: { email: 'john@doe.com' }
  });

  if (!testUser) {
    console.error('Test user not found. Run main seed first.');
    process.exit(1);
  }

  // Create sample book
  const book = await prisma.book.upsert({
    where: { id: 'test-book-golden-hummingbird' },
    update: {
      title: 'The Golden Hummingbird',
      author: 'Semona Dreams',
      fileName: 'golden-hummingbird.txt',
      fileType: 'txt',
      extractedText: sampleBookContent,
      totalChapters: 3,
      chapterData: JSON.stringify(chapterData),
      genre: 'Fantasy',
      description: 'A magical tale of Elena, a young dreamer who follows a mysterious golden hummingbird into an enchanted forest where stories come alive.',
      status: 'published'
    },
    create: {
      id: 'test-book-golden-hummingbird',
      title: 'The Golden Hummingbird',
      author: 'Semona Dreams',
      fileName: 'golden-hummingbird.txt',
      fileType: 'txt',
      cloudStoragePath: 'sample/golden-hummingbird.txt',
      extractedText: sampleBookContent,
      totalChapters: 3,
      chapterData: JSON.stringify(chapterData),
      userId: testUser.id,
      genre: 'Fantasy',
      description: 'A magical tale of Elena, a young dreamer who follows a mysterious golden hummingbird into an enchanted forest where stories come alive.',
      status: 'published'
    }
  });

  console.log('✅ Test book created successfully!');
  console.log('');
  console.log('📚 Book Details:');
  console.log('   Title: ' + book.title);
  console.log('   Author: ' + book.author);
  console.log('   Chapters: ' + book.totalChapters);
  console.log('   Genre: ' + book.genre);
  console.log('');
  console.log('🎬 To test the video generation workflow:');
  console.log('   1. Log in as john@doe.com / johndoe123');
  console.log('   2. Go to "My Books" in the dashboard');
  console.log('   3. Click on "The Golden Hummingbird"');
  console.log('   4. Select a chapter and create a video project');
  console.log('   5. Follow the workflow: Analyze → Generate Images → Generate Audio → Assemble Video');
}

seedTestBook()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
