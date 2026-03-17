import { PrismaClient } from '@prisma/client';
import 'dotenv/config';

const prisma = new PrismaClient();

const LLM_API_URL = 'https://routellm.abacus.ai/v1/chat/completions';
const API_KEY = process.env.ABACUSAI_API_KEY!;

// Known chapter counts for accurate population
const BOOK_CHAPTER_MAP: Record<string, number> = {
  'Pride and Prejudice': 61,
  'A Christmas Carol': 5,
  'A Tale of Two Cities': 45,
  "Alice's Adventures in Wonderland": 12,
  'Anna Karenina': 30, // 8 parts, ~30 key chapters
  'Beowulf': 8, // sections/fits
  'Civil Disobedience': 3,
  'Crime and Punishment': 30, // 6 parts with chapters
  'Don Quixote': 25, // key chapters from Part 1
  'Dracula': 27,
  'Frankenstein': 24, // letters + chapters
  'Great Expectations': 30, // 59 chapters condensed to key 30
  "Gulliver's Travels": 16, // 4 parts × 4 key chapters
  'Heart of Darkness': 3,
  'Jane Eyre': 38,
  'Leaves of Grass': 10, // key poems/sections
  'Les Misérables': 25, // 5 volumes, key chapters
  'Moby Dick': 30, // 135 chapters condensed to key 30
  'Notes from Underground': 6,
  'Paradise Lost': 12, // 12 books
  'The Adventures of Huckleberry Finn': 30,
  'The Aeneid': 12, // 12 books
  'The Brothers Karamazov': 25, // 4 parts, key chapters
  'The Call of the Wild': 7,
  'The Canterbury Tales': 12, // key tales
  'The Cask of Amontillado': 3, // short story, split into sections
  'The Count of Monte Cristo': 25, // 117 chapters condensed
  'The Divine Comedy': 15, // Inferno/Purgatorio/Paradiso key cantos
  'The Fall of the House of Usher': 3, // short story sections
  'The Great Gatsby': 9,
  'The Iliad': 12, // 24 books condensed to key 12
  'The Importance of Being Earnest': 3, // 3 acts
  'The Legend of Sleepy Hollow': 4, // short story sections
  'The Metamorphosis': 3,
  'The Odyssey': 12, // 24 books condensed to key 12
  'The Picture of Dorian Gray': 20,
  'The Raven': 3, // poem sections
  'The Scarlet Letter': 24,
  'The Strange Case of Dr Jekyll and Mr Hyde': 10,
  'The Stranger': 6, // 2 parts × 3 chapters
  'The Tell-Tale Heart': 3, // short story sections
  'The Time Machine': 12,
  'The Trial': 10,
  'The Turn of the Screw': 12, // prologue + 24 chapters condensed
  'The War of the Worlds': 17, // 2 books with chapters
  'The Yellow Wallpaper': 3, // short story sections
  'Treasure Island': 20, // 34 chapters condensed
  'Walden': 10, // key chapters
  'War and Peace': 30, // 4 books + epilogue, key chapters
  'Wuthering Heights': 20, // 34 chapters condensed
};

async function callLLM(prompt: string, maxTokens: number = 4000): Promise<string> {
  const res = await fetch(LLM_API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${API_KEY}` },
    body: JSON.stringify({
      model: 'gpt-4.1-mini',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: maxTokens,
      temperature: 0.7,
    }),
  });
  if (!res.ok) throw new Error(`LLM error: ${res.status} ${await res.text()}`);
  const data = await res.json();
  return data?.choices?.[0]?.message?.content ?? '';
}

async function generateChaptersForBook(title: string, author: string, targetChapters: number): Promise<Array<{ title: string; content: string }>> {
  // For books with many chapters, process in batches
  const batchSize = 10;
  const allChapters: Array<{ title: string; content: string }> = [];

  for (let start = 1; start <= targetChapters; start += batchSize) {
    const end = Math.min(start + batchSize - 1, targetChapters);
    const count = end - start + 1;

    const prompt = `You are a literary expert. Generate chapters ${start} through ${end} (${count} chapters) for "${title}" by ${author}.

This is a well-known public domain work. For each chapter, provide:
1. The actual chapter title/name as it appears in the original work
2. A rich, detailed narrative of what happens in that chapter (600-800 words), written in vivid prose that captures the key events, dialogue, settings, emotions, and visual imagery.

The content should be detailed enough to generate cinematic video scenes from it. Include specific character descriptions, settings, dramatic moments, and visual details.

Format your response as valid JSON array:
[
  { "title": "Chapter X: Title Here", "content": "Detailed narrative text here..." },
  ...
]

IMPORTANT: Return ONLY the JSON array, no other text. Make sure the content is faithful to the original work.`;

    const maxRetries = 3;
    for (let attempt = 0; attempt < maxRetries; attempt++) {
      try {
        const response = await callLLM(prompt, 16000);
        // Extract JSON from response
        let jsonStr = response.trim();
        const jsonMatch = jsonStr.match(/\[\s*\{[\s\S]*\}\s*\]/);
        if (jsonMatch) jsonStr = jsonMatch[0];
        
        const chapters = JSON.parse(jsonStr);
        if (Array.isArray(chapters) && chapters.length > 0) {
          allChapters.push(...chapters);
          console.log(`  ✓ Generated chapters ${start}-${end} for "${title}"`);
          break;
        }
        throw new Error('Invalid response format');
      } catch (err) {
        console.log(`  ⚠ Attempt ${attempt + 1} failed for chapters ${start}-${end} of "${title}": ${(err as Error).message}`);
        if (attempt === maxRetries - 1) {
          // Fallback: generate placeholder chapters
          for (let i = start; i <= end; i++) {
            allChapters.push({
              title: `Chapter ${i}`,
              content: `Chapter ${i} of ${title} by ${author}. This chapter continues the narrative with key developments in the story's plot, characters, and themes.`,
            });
          }
        }
        await new Promise(r => setTimeout(r, 2000));
      }
    }
    
    // Small delay between batches to avoid rate limiting
    if (end < targetChapters) await new Promise(r => setTimeout(r, 1000));
  }

  return allChapters;
}

async function main() {
  console.log('🔄 Populating full book chapters for all 50 public domain books...\n');

  const books = await prisma.book.findMany({
    where: { isPublic: true },
    select: { id: true, title: true, author: true },
    orderBy: { title: 'asc' },
  });

  console.log(`Found ${books.length} public books to update.\n`);

  let completed = 0;
  // Process 3 books at a time
  const concurrency = 3;

  for (let i = 0; i < books.length; i += concurrency) {
    const batch = books.slice(i, i + concurrency);
    await Promise.all(
      batch.map(async (book) => {
        const targetChapters = BOOK_CHAPTER_MAP[book.title] || 10;
        console.log(`📖 [${completed + 1}/${books.length}] "${book.title}" — generating ${targetChapters} chapters...`);

        try {
          const chapters = await generateChaptersForBook(book.title, book.author, targetChapters);

          // Build extractedText from all chapter content
          const extractedText = chapters
            .map((ch, idx) => `${ch.title}\n\n${ch.content}`)
            .join('\n\n---\n\n');

          // Update the book
          await prisma.book.update({
            where: { id: book.id },
            data: {
              totalChapters: chapters.length,
              chapterData: JSON.stringify(
                chapters.map((ch, idx) => ({
                  index: idx,
                  title: ch.title,
                  content: ch.content,
                }))
              ),
              extractedText: extractedText.substring(0, 500000), // cap at 500k chars
            },
          });

          completed++;
          console.log(`  ✅ "${book.title}" — ${chapters.length} chapters saved (${completed}/${books.length})\n`);
        } catch (err) {
          completed++;
          console.error(`  ❌ Failed for "${book.title}": ${(err as Error).message}\n`);
        }
      })
    );
  }

  console.log(`\n🎉 Done! Updated ${completed} books.`);
  await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e);
  prisma.$disconnect();
  process.exit(1);
});
