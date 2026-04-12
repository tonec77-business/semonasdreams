import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const GUTENDEX_API = 'https://gutendex.com/books';
const GUTENBERG_BASE = 'https://www.gutenberg.org';

// Rate limiting
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

/**
 * Search Gutendex API for a book by title and author.
 * Returns the Gutenberg book ID or null.
 */
async function findGutenbergId(title: string, author: string): Promise<number | null> {
  try {
    // Search by title + author last name
    const authorLast = author.split(' ').pop() || author;
    const query = encodeURIComponent(`${title} ${authorLast}`);
    const res = await fetchWithTimeout(`${GUTENDEX_API}?search=${query}`, 30000);
    if (!res.ok) return null;
    const data = await res.json();
    
    if (!data.results || data.results.length === 0) return null;
    
    // Try to find exact title match first
    const titleLower = title.toLowerCase().replace(/[^a-z0-9\s]/g, '');
    const exact = data.results.find((r: any) => {
      const rTitle = r.title.toLowerCase().replace(/[^a-z0-9\s]/g, '');
      return rTitle === titleLower || rTitle.startsWith(titleLower) || titleLower.startsWith(rTitle);
    });
    
    if (exact) return exact.id;
    
    // Fall back to first result if author matches
    const firstResult = data.results[0];
    const authorMatch = firstResult.authors?.some((a: any) => 
      a.name.toLowerCase().includes(authorLast.toLowerCase())
    );
    if (authorMatch) return firstResult.id;
    
    return null;
  } catch (err) {
    console.error(`  Search error for "${title}":`, (err as Error).message);
    return null;
  }
}

/**
 * Fetch with timeout
 */
async function fetchWithTimeout(url: string, timeoutMs: number = 15000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { redirect: 'follow', signal: controller.signal });
    return res;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Download the plain text of a Gutenberg book.
 */
async function downloadText(gutenbergId: number): Promise<string | null> {
  // Try UTF-8 first, then ASCII
  const urls = [
    `${GUTENBERG_BASE}/files/${gutenbergId}/${gutenbergId}-0.txt`,
    `${GUTENBERG_BASE}/cache/epub/${gutenbergId}/pg${gutenbergId}.txt`,
    `${GUTENBERG_BASE}/files/${gutenbergId}/${gutenbergId}.txt`,
  ];
  
  for (const url of urls) {
    try {
      const res = await fetchWithTimeout(url, 15000);
      if (res.ok) {
        const text = await res.text();
        if (text.length > 1000) return text;
      }
    } catch { /* try next */ }
  }
  return null;
}

/**
 * Strip Gutenberg header/footer from the text.
 */
function stripGutenbergWrapper(text: string): string {
  // Remove header (everything before *** START OF...)
  let start = text.indexOf('*** START OF');
  if (start === -1) start = text.indexOf('***START OF');
  if (start !== -1) {
    const lineEnd = text.indexOf('\n', start);
    text = text.substring(lineEnd + 1);
  }
  
  // Remove footer (everything after *** END OF...)
  let end = text.indexOf('*** END OF');
  if (end === -1) end = text.indexOf('***END OF');
  if (end !== -1) {
    text = text.substring(0, end);
  }
  
  return text.trim();
}

/**
 * Split text into chapters using common patterns.
 */
function splitIntoChapters(text: string, title: string): { index: number; title: string; text: string }[] {
  // Common chapter heading patterns
  const patterns = [
    /^\s*(CHAPTER|Chapter)\s+([IVXLCDM]+|\d+)[.:\s]*(.*?)$/gm,
    /^\s*(BOOK|Book)\s+([IVXLCDM]+|\d+)[.:\s]*(.*?)$/gm,
    /^\s*(Part|PART)\s+([IVXLCDM]+|\d+)[.:\s]*(.*?)$/gm,
    /^\s*(ACT|Act)\s+([IVXLCDM]+|\d+)[.:\s]*(.*?)$/gm,
    /^\s*(STAVE|Stave)\s+([IVXLCDM]+|\d+)[.:\s]*(.*?)$/gm, // A Christmas Carol
    /^\s*(LETTER|Letter)\s+([IVXLCDM]+|\d+)[.:\s]*(.*?)$/gm,
    /^\s*(CANTO|Canto)\s+([IVXLCDM]+|\d+)[.:\s]*(.*?)$/gm,
    /^\s*(VOLUME|Volume)\s+([IVXLCDM]+|\d+)[.:\s]*(.*?)$/gm,
  ];
  
  let bestMatches: RegExpMatchArray[] = [];
  let bestPattern: RegExp | null = null;
  
  for (const pattern of patterns) {
    const matches = [...text.matchAll(pattern)];
    if (matches.length > bestMatches.length) {
      bestMatches = matches;
      bestPattern = pattern;
    }
  }
  
  // If we found chapter markers
  if (bestMatches.length >= 2) {
    const chapters: { index: number; title: string; text: string }[] = [];
    
    for (let i = 0; i < bestMatches.length; i++) {
      const match = bestMatches[i];
      const startPos = match.index! + match[0].length;
      const endPos = i + 1 < bestMatches.length ? bestMatches[i + 1].index! : text.length;
      
      const chapterText = text.substring(startPos, endPos).trim();
      const chapterTitle = match[3]?.trim() || `${match[1]} ${match[2]}`;
      
      // Only include chapters with substantial content (> 200 chars)
      if (chapterText.length > 200) {
        chapters.push({
          index: chapters.length,
          title: chapterTitle || `Chapter ${chapters.length + 1}`,
          text: chapterText,
        });
      }
    }
    
    if (chapters.length >= 2) return chapters;
  }
  
  // Fallback: split into roughly equal parts based on paragraph breaks
  const paragraphs = text.split(/\n\s*\n/).filter(p => p.trim().length > 50);
  if (paragraphs.length < 6) {
    // Very short text or poem — just return as one chapter
    return [{ index: 0, title: title, text: text.trim() }];
  }
  
  // Split into ~5-8 chapters
  const targetChapters = Math.min(8, Math.max(3, Math.floor(paragraphs.length / 15)));
  const chunkSize = Math.ceil(paragraphs.length / targetChapters);
  const chapters: { index: number; title: string; text: string }[] = [];
  
  for (let i = 0; i < paragraphs.length; i += chunkSize) {
    const chunk = paragraphs.slice(i, i + chunkSize).join('\n\n');
    if (chunk.trim().length > 200) {
      chapters.push({
        index: chapters.length,
        title: `Part ${chapters.length + 1}`,
        text: chunk.trim(),
      });
    }
  }
  
  return chapters.length > 0 ? chapters : [{ index: 0, title: title, text: text.trim() }];
}

async function main() {
  console.log('=== Gutenberg Book Fetcher ===');
  console.log('Fetching full texts for public domain books...\n');
  
  const books = await prisma.book.findMany({
    where: { isPublic: true },
    select: { id: true, title: true, author: true, totalChapters: true, extractedText: true },
    orderBy: { title: 'asc' },
  });
  
  console.log(`Found ${books.length} public domain books to process.\n`);
  
  let updated = 0;
  let failed = 0;
  let skipped = 0;
  
  for (let i = 0; i < books.length; i++) {
    const book = books[i];
    const progress = `[${i + 1}/${books.length}]`;
    
    // Skip books already fetched (have substantial extracted text from Gutenberg)
    if (book.extractedText && book.extractedText.length > 5000 && book.totalChapters > 4) {
      console.log(`${progress} ${book.title}... ALREADY DONE (${book.totalChapters} chapters)`);
      skipped++;
      continue;
    }
    
    process.stdout.write(`${progress} ${book.title}... `);
    
    // Search for Gutenberg ID
    const gutId = await findGutenbergId(book.title, book.author);
    if (!gutId) {
      console.log('NOT FOUND on Gutenberg');
      failed++;
      await sleep(500);
      continue;
    }
    
    // Download full text
    const rawText = await downloadText(gutId);
    if (!rawText) {
      console.log(`DOWNLOAD FAILED (id: ${gutId})`);
      failed++;
      await sleep(500);
      continue;
    }
    
    // Strip Gutenberg wrapper
    const cleanText = stripGutenbergWrapper(rawText);
    if (cleanText.length < 1000) {
      console.log(`TOO SHORT (${cleanText.length} chars)`);
      failed++;
      await sleep(500);
      continue;
    }
    
    // Split into chapters
    const chapters = splitIntoChapters(cleanText, book.title);
    
    // Update database
    await prisma.book.update({
      where: { id: book.id },
      data: {
        totalChapters: chapters.length,
        chapterData: JSON.stringify(chapters),
        extractedText: cleanText.substring(0, 50000), // Store first 50K of extracted text
      },
    });
    
    console.log(`✓ ${chapters.length} chapters (${(cleanText.length / 1024).toFixed(0)}KB)`);
    updated++;
    
    // Rate limit: be nice to Gutenberg
    await sleep(1000);
  }
  
  console.log('\n=== DONE ===');
  console.log(`Updated: ${updated}`);
  console.log(`Not found: ${failed}`);
  console.log(`Skipped: ${skipped}`);
  
  await prisma.$disconnect();
}

main().catch(err => {
  console.error('Fatal error:', err);
  prisma.$disconnect();
  process.exit(1);
});
