import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const GUTENBERG_BASE = 'https://www.gutenberg.org';

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

// Manual mapping of book titles to Gutenberg IDs for books that failed search
const MANUAL_IDS: Record<string, number> = {
  'The Adventures of Huckleberry Finn': 76,
  'The Strange Case of Dr Jekyll and Mr Hyde': 43,
  'Treasure Island': 120,
  'War and Peace': 2600,
  'Paradise Lost': 26,
  'Beowulf': 16328,
  'Twenty Thousand Leagues Under the Sea': 164,
  'The Jungle Book': 236,
  'Robinson Crusoe': 521,
  'Peter Pan': 16,
  'White Fang': 910,
  'Black Beauty': 19637,
  'Through the Looking-Glass': 12,
  'Persuasion': 105,
  'The Yellow Wallpaper': 1952,
  'The Three Musketeers': 1257,
  'The Count of Monte Cristo': 1184,
  'Sister Carrie': 233,
  'A Room of One\'s Own': 69567,
  'The Time Machine': 35,
  'The Odyssey': 1727,
  'The Iliad': 6130,
  'The Republic': 1497,
  'Anna Karenina': 1399,
  'Crime and Punishment': 2554,
  'The Brothers Karamazov': 28054,
  'Dead Souls': 1081,
  'Notes from Underground': 600,
  'A Doll\'s House': 2542,
  'Hedda Gabler': 4093,
  'Les Misérables': 135,
  'Bel-Ami': 30254,
  'Candide': 19942,
  'The Hound of the Baskervilles': 2852,
  'The Phantom of the Opera': 175,
  'Around the World in Eighty Days': 103,
  'Captain Blood': 1965,
  'The Scarlet Pimpernel': 905,
  'The Secret Garden': 113,
  'Little Women': 514,
  'The Wind in the Willows': 289,
  'The Wonderful Wizard of Oz': 55,
  'Anne of Green Gables': 45,
  'A Christmas Carol': 46,
  'Oliver Twist': 730,
  'A Tale of Two Cities': 98,
  'Great Expectations': 1400,
  'The Importance of Being Earnest': 844,
  'The Adventures of Sherlock Holmes': 1661,
  'The Adventures of Tom Sawyer': 74,
  'A Connecticut Yankee in King Arthur\'s Court': 86,
  'The Prince and the Pauper': 1837,
  'Siddhartha': 2500,
  'The Metamorphosis': 5200,
  'The Trial': 7849,
  'Fathers and Sons': 30723,
  'The Cherry Orchard': 7986,
  'Uncle Tom\'s Cabin': 203,
  'Narrative of the Life of Frederick Douglass': 23,
  'Incidents in the Life of a Slave Girl': 11030,
  'The Souls of Black Folk': 408,
  'Up from Slavery': 2376,
  'My Bondage and My Freedom': 202,
  'The Age of Innocence': 541,
  'Ethan Frome': 4517,
  'The House of Mirth': 284,
  'My Ántonia': 242,
  'The Song of Hiawatha': 19,
  'Walden': 205,
  'The Scarlet Letter': 25344,
  'The Last of the Mohicans': 940,
  'Typee': 847,
  'Billy Budd': 10712,
  'The House of the Seven Gables': 77,
  'The Red Badge of Courage': 73,
  'Daisy Miller': 208,
  'The Turn of the Screw': 209,
  'The Portrait of a Lady': 2833,
  'The Awakening': 160,
  'Maggie: A Girl of the Streets': 447,
  'McTeague': 165,
  'The Virginian': 1298,
  'Looking Backward': 624,
  'The Iron Heel': 1164,
  'The People of the Abyss': 1688,
  'Martin Eden': 1056,
  'The Sea-Wolf': 1074,
  'Tarzan of the Apes': 78,
  'At the Mountains of Madness': 69527,
  'Botchan': 8868,
  'Kim': 2226,
  'The Man Who Was Thursday': 1695,
  'The Moonstone': 155,
  'The Woman in White': 583,
  'Carmilla': 10007,
  'The King in Yellow': 8492,
  'The Prisoner of Zenda': 95,
  'The Thirty-Nine Steps': 558,
  'The Riddle of the Sands': 3411,
  'Dangerous Liaisons': 45502,
  'Melmoth the Wanderer': 14893,
  'Germinal': 5711,
  'Eugénie Grandet': 1715,
  'Madame Bovary': 2413,
  'The Stranger': 0, // Camus - not on Gutenberg (too modern)
  'Journey to the West': 0, // Chinese - not on Gutenberg in English
  'The Tale of Genji': 0, // Japanese
  'One Thousand and One Nights': 0, // Complex compilation
  'Rubaiyat of Omar Khayyam': 246,
  'Don Quixote': 996,
  'Noli Me Tangere (Touch Me Not)': 20228,
};

async function fetchWithTimeout(url: string, timeoutMs: number = 20000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { redirect: 'follow', signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function downloadText(gutenbergId: number): Promise<string | null> {
  const urls = [
    `${GUTENBERG_BASE}/files/${gutenbergId}/${gutenbergId}-0.txt`,
    `${GUTENBERG_BASE}/cache/epub/${gutenbergId}/pg${gutenbergId}.txt`,
    `${GUTENBERG_BASE}/files/${gutenbergId}/${gutenbergId}.txt`,
  ];
  for (const url of urls) {
    try {
      const res = await fetchWithTimeout(url, 20000);
      if (res.ok) {
        const text = await res.text();
        if (text.length > 1000) return text;
      }
    } catch { /* try next */ }
  }
  return null;
}

function stripGutenbergWrapper(text: string): string {
  let start = text.indexOf('*** START OF');
  if (start === -1) start = text.indexOf('***START OF');
  if (start !== -1) {
    const lineEnd = text.indexOf('\n', start);
    text = text.substring(lineEnd + 1);
  }
  let end = text.indexOf('*** END OF');
  if (end === -1) end = text.indexOf('***END OF');
  if (end !== -1) text = text.substring(0, end);
  return text.trim();
}

function splitIntoChapters(text: string, title: string): { index: number; title: string; text: string }[] {
  const patterns = [
    /^\s*(CHAPTER|Chapter)\s+([IVXLCDM]+|\d+)[.:\s—\-]*(.*?)$/gm,
    /^\s*(BOOK|Book)\s+([IVXLCDM]+|\d+)[.:\s—\-]*(.*?)$/gm,
    /^\s*(Part|PART)\s+([IVXLCDM]+|\d+)[.:\s—\-]*(.*?)$/gm,
    /^\s*(ACT|Act)\s+([IVXLCDM]+|\d+)[.:\s—\-]*(.*?)$/gm,
    /^\s*(STAVE|Stave)\s+([IVXLCDM]+|\d+)[.:\s—\-]*(.*?)$/gm,
    /^\s*(LETTER|Letter)\s+([IVXLCDM]+|\d+)[.:\s—\-]*(.*?)$/gm,
    /^\s*(CANTO|Canto)\s+([IVXLCDM]+|\d+)[.:\s—\-]*(.*?)$/gm,
    /^\s*(VOLUME|Volume)\s+([IVXLCDM]+|\d+)[.:\s—\-]*(.*?)$/gm,
    /^\s*(SCENE|Scene)\s+([IVXLCDM]+|\d+)[.:\s—\-]*(.*?)$/gm,
  ];
  
  let bestMatches: RegExpMatchArray[] = [];
  for (const pattern of patterns) {
    const matches = [...text.matchAll(pattern)];
    if (matches.length > bestMatches.length) bestMatches = matches;
  }
  
  if (bestMatches.length >= 2) {
    const chapters: { index: number; title: string; text: string }[] = [];
    for (let i = 0; i < bestMatches.length; i++) {
      const match = bestMatches[i];
      const startPos = match.index! + match[0].length;
      const endPos = i + 1 < bestMatches.length ? bestMatches[i + 1].index! : text.length;
      const chapterText = text.substring(startPos, endPos).trim();
      const chapterTitle = match[3]?.trim() || `${match[1]} ${match[2]}`;
      if (chapterText.length > 200) {
        chapters.push({ index: chapters.length, title: chapterTitle || `Chapter ${chapters.length + 1}`, text: chapterText });
      }
    }
    if (chapters.length >= 2) return chapters;
  }
  
  // Fallback: split into parts
  const paragraphs = text.split(/\n\s*\n/).filter(p => p.trim().length > 50);
  if (paragraphs.length < 6) return [{ index: 0, title: title, text: text.trim() }];
  const targetChapters = Math.min(8, Math.max(3, Math.floor(paragraphs.length / 15)));
  const chunkSize = Math.ceil(paragraphs.length / targetChapters);
  const chapters: { index: number; title: string; text: string }[] = [];
  for (let i = 0; i < paragraphs.length; i += chunkSize) {
    const chunk = paragraphs.slice(i, i + chunkSize).join('\n\n');
    if (chunk.trim().length > 200) {
      chapters.push({ index: chapters.length, title: `Part ${chapters.length + 1}`, text: chunk.trim() });
    }
  }
  return chapters.length > 0 ? chapters : [{ index: 0, title: title, text: text.trim() }];
}

async function main() {
  console.log('=== Targeted Gutenberg Fetch ===\n');
  
  const books = await prisma.book.findMany({
    where: { isPublic: true },
    select: { id: true, title: true, author: true, totalChapters: true, extractedText: true },
    orderBy: { title: 'asc' },
  });
  
  // Only process books that still have stub content
  const needsContent = books.filter(b => !b.extractedText || b.extractedText.length <= 5000);
  console.log(`${needsContent.length} books need full content.\n`);
  
  let updated = 0;
  let failed = 0;
  
  for (let i = 0; i < needsContent.length; i++) {
    const book = needsContent[i];
    const gutId = MANUAL_IDS[book.title];
    
    if (!gutId || gutId === 0) {
      // Try gutendex search as fallback
      const authorLast = book.author.split(' ').pop() || book.author;
      const query = encodeURIComponent(`${book.title}`);
      try {
        const res = await fetchWithTimeout(`https://gutendex.com/books/?search=${query}`, 30000);
        if (res.ok) {
          const data = await res.json();
          const titleLower = book.title.toLowerCase().replace(/[^a-z0-9\s]/g, '');
          const match = data.results?.find((r: any) => {
            const rTitle = r.title.toLowerCase().replace(/[^a-z0-9\s]/g, '');
            return rTitle.includes(titleLower) || titleLower.includes(rTitle);
          });
          if (match) {
            const text = await downloadText(match.id);
            if (text && text.length > 1000) {
              const clean = stripGutenbergWrapper(text);
              const chapters = splitIntoChapters(clean, book.title);
              await prisma.book.update({
                where: { id: book.id },
                data: { totalChapters: chapters.length, chapterData: JSON.stringify(chapters), extractedText: clean.substring(0, 50000) },
              });
              console.log(`[${i+1}/${needsContent.length}] ${book.title} ✓ ${chapters.length} chapters (search fallback)`);
              updated++;
              await sleep(1500);
              continue;
            }
          }
        }
      } catch { /* ignore */ }
      console.log(`[${i+1}/${needsContent.length}] ${book.title} ✗ no Gutenberg ID`);
      failed++;
      await sleep(500);
      continue;
    }
    
    process.stdout.write(`[${i+1}/${needsContent.length}] ${book.title} (${gutId})... `);
    const rawText = await downloadText(gutId);
    if (!rawText || rawText.length < 1000) {
      console.log('DOWNLOAD FAILED');
      failed++;
      await sleep(500);
      continue;
    }
    
    const cleanText = stripGutenbergWrapper(rawText);
    const chapters = splitIntoChapters(cleanText, book.title);
    
    await prisma.book.update({
      where: { id: book.id },
      data: {
        totalChapters: chapters.length,
        chapterData: JSON.stringify(chapters),
        extractedText: cleanText.substring(0, 50000),
      },
    });
    
    console.log(`✓ ${chapters.length} chapters (${(cleanText.length / 1024).toFixed(0)}KB)`);
    updated++;
    await sleep(1000);
  }
  
  console.log('\n=== DONE ===');
  console.log(`Updated: ${updated}`);
  console.log(`Failed: ${failed}`);
  
  // Final stats
  const allBooks = await prisma.book.findMany({ where: { isPublic: true }, select: { totalChapters: true, extractedText: true } });
  const full = allBooks.filter(b => b.extractedText && b.extractedText.length > 5000);
  console.log(`\nTotal books with full content: ${full.length}/${allBooks.length}`);
  
  await prisma.$disconnect();
}

main().catch(err => { console.error('Fatal:', err); prisma.$disconnect(); process.exit(1); });
