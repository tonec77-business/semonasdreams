/**
 * Fetches full book texts from Project Gutenberg for all stub books (1 chapter with <200 chars of text)
 * and updates them with proper chapter data.
 */
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const GUTENDEX_API = 'https://gutendex.com/books';
const GUTENBERG_TEXT_URL = (id: number) => `https://www.gutenberg.org/cache/epub/${id}/pg${id}.txt`;

// Rate limit helper
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

function splitTextIntoChapters(text: string, bookTitle: string): { title: string; text: string }[] {
  if (!text || text.length < 100) return [{ title: 'Chapter 1', text }];

  // Strip Gutenberg header/footer
  const startMarkers = ['*** START OF THE PROJECT GUTENBERG', '*** START OF THIS PROJECT GUTENBERG'];
  const endMarkers = ['*** END OF THE PROJECT GUTENBERG', '*** END OF THIS PROJECT GUTENBERG', '\n\nEnd of the Project Gutenberg', '\n\nEnd of Project Gutenberg'];
  
  let startIdx = 0;
  for (const marker of startMarkers) {
    const idx = text.indexOf(marker);
    if (idx !== -1) {
      startIdx = text.indexOf('\n', idx + marker.length);
      if (startIdx === -1) startIdx = idx + marker.length;
      break;
    }
  }
  
  let endIdx = text.length;
  for (const marker of endMarkers) {
    const idx = text.indexOf(marker);
    if (idx !== -1 && idx > startIdx) {
      endIdx = idx;
      break;
    }
  }
  
  const cleanText = text.substring(startIdx, endIdx).trim();
  if (cleanText.length < 100) return [{ title: 'Chapter 1', text: cleanText }];

  // Try multiple chapter-splitting patterns
  const patterns = [
    /(?:^|\n)\s*(CHAPTER\s+[IVXLCDM]+[^\n]*)/gi,
    /(?:^|\n)\s*(Chapter\s+\d+[^\n]*)/gi,
    /(?:^|\n)\s*(CHAPTER\s+\d+[^\n]*)/gi,
    /(?:^|\n)\s*(Part\s+\d+[^\n]*)/gi,
    /(?:^|\n)\s*(PART\s+\d+[^\n]*)/gi,
    /(?:^|\n)\s*(Book\s+\d+[^\n]*)/gi,
    /(?:^|\n)\s*(BOOK\s+\d+[^\n]*)/gi,
    /(?:^|\n)\s*(ACT\s+[IVXLCDM]+[^\n]*)/gi,
    /(?:^|\n)\s*(Act\s+\d+[^\n]*)/gi,
    /(?:^|\n)\s*(Canto\s+[IVXLCDM]+[^\n]*)/gi,
    /(?:^|\n)\s*(CANTO\s+[IVXLCDM]+[^\n]*)/gi,
    /(?:^|\n)\s*(Scene\s+\d+[^\n]*)/gi,
    /(?:^|\n)\s*(STAVE\s+[IVXLCDM]+[^\n]*)/gi,
    /(?:^|\n)\s*(Letter\s+[IVXLCDM]+[^\n]*)/gi,
    /(?:^|\n)\s*(LETTER\s+[IVXLCDM]+[^\n]*)/gi,
    /(?:^|\n)\s*(ADVENTURE\s+[IVXLCDM]+[^\n]*)/gi,
  ];

  for (const regex of patterns) {
    const matches = [...cleanText.matchAll(regex)];
    if (matches.length >= 2) {
      const chapters: { title: string; text: string }[] = [];
      for (let i = 0; i < matches.length; i++) {
        const start = matches[i].index ?? 0;
        const end = i + 1 < matches.length ? (matches[i + 1].index ?? cleanText.length) : cleanText.length;
        const chapterText = cleanText.substring(start, end).trim();
        const title = matches[i][1]?.trim() ?? `Chapter ${i + 1}`;
        if (chapterText.length > 50) { // Skip very short matches
          chapters.push({ title, text: chapterText });
        }
      }
      if (chapters.length >= 2) {
        console.log(`    Split into ${chapters.length} chapters using pattern: ${regex.source.substring(0, 40)}`);
        return chapters;
      }
    }
  }

  // Fallback: split into ~4000 char sections
  const chunkSize = 4000;
  const chunks: { title: string; text: string }[] = [];
  for (let i = 0; i < cleanText.length; i += chunkSize) {
    const chunk = cleanText.substring(i, i + chunkSize);
    chunks.push({ title: `Section ${chunks.length + 1}`, text: chunk.trim() });
  }
  console.log(`    Fallback: split into ${chunks.length} sections (no chapter markers found)`);
  return chunks.length > 0 ? chunks : [{ title: 'Chapter 1', text: cleanText }];
}

async function searchGutenberg(title: string, author: string): Promise<number | null> {
  try {
    // Clean up title and author for search
    const cleanTitle = title
      .replace(/[()]/g, '')
      .replace(/[^a-zA-Z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    const cleanAuthor = author
      .split('(')[0] // Remove parenthetical info
      .replace(/[^a-zA-Z\s]/g, ' ')
      .trim()
      .split(' ')
      .slice(0, 2) // Just first two words of author name
      .join(' ');

    const query = encodeURIComponent(`${cleanTitle} ${cleanAuthor}`);
    const res = await fetch(`${GUTENDEX_API}/?search=${query}`);
    if (!res.ok) return null;
    const data = await res.json();

    if (data.results && data.results.length > 0) {
      // Try to find a good match
      for (const result of data.results) {
        const hasTextFormat = result.formats?.['text/plain; charset=utf-8'] ||
                             result.formats?.['text/plain; charset=us-ascii'] ||
                             result.formats?.['text/plain'];
        if (hasTextFormat) {
          return result.id;
        }
      }
      // Fallback to first result
      return data.results[0].id;
    }
    return null;
  } catch (err) {
    console.error(`  Search error for "${title}": ${err}`);
    return null;
  }
}

async function downloadGutenbergText(gutenbergId: number): Promise<string | null> {
  try {
    const url = GUTENBERG_TEXT_URL(gutenbergId);
    const res = await fetch(url, { redirect: 'follow' });
    if (!res.ok) {
      // Try alternate URL format
      const altUrl = `https://www.gutenberg.org/files/${gutenbergId}/${gutenbergId}-0.txt`;
      const altRes = await fetch(altUrl, { redirect: 'follow' });
      if (!altRes.ok) return null;
      return await altRes.text();
    }
    return await res.text();
  } catch (err) {
    console.error(`  Download error for ID ${gutenbergId}: ${err}`);
    return null;
  }
}

async function main() {
  console.log('=== Fetching full texts from Project Gutenberg ===\n');

  // Find all stub books (public, 1 chapter, short text)
  const stubBooks = await prisma.book.findMany({
    where: {
      isPublic: true,
      totalChapters: { lte: 1 },
    },
    select: { id: true, title: true, author: true, extractedText: true },
    orderBy: { title: 'asc' },
  });

  // Filter to only actual stubs (less than 500 chars of real text)
  const booksToUpdate = stubBooks.filter(b => (b.extractedText?.length ?? 0) < 500);
  console.log(`Found ${booksToUpdate.length} stub books to update\n`);

  let updated = 0;
  let failed = 0;
  let notFound = 0;

  for (let i = 0; i < booksToUpdate.length; i++) {
    const book = booksToUpdate[i];
    console.log(`[${i + 1}/${booksToUpdate.length}] ${book.title} by ${book.author}`);

    // Search Gutenberg
    const gutenbergId = await searchGutenberg(book.title, book.author);
    if (!gutenbergId) {
      console.log('  ❌ Not found on Gutenberg');
      notFound++;
      await sleep(500);
      continue;
    }

    console.log(`  Found Gutenberg ID: ${gutenbergId}`);

    // Download full text
    const fullText = await downloadGutenbergText(gutenbergId);
    if (!fullText || fullText.length < 200) {
      console.log('  ❌ Could not download text');
      failed++;
      await sleep(500);
      continue;
    }

    console.log(`  Downloaded ${fullText.length} chars`);

    // Truncate if extremely long
    const text = fullText.length > 200000 ? fullText.substring(0, 200000) : fullText;

    // Split into chapters
    const chapters = splitTextIntoChapters(text, book.title);

    // Update database
    await prisma.book.update({
      where: { id: book.id },
      data: {
        extractedText: text,
        chapterData: JSON.stringify(chapters),
        totalChapters: chapters.length,
      },
    });

    console.log(`  ✅ Updated: ${chapters.length} chapters`);
    updated++;

    // Rate limit: be nice to Gutenberg
    await sleep(1500);
  }

  console.log(`\n=== COMPLETE ===`);
  console.log(`Updated: ${updated}`);
  console.log(`Not found: ${notFound}`);
  console.log(`Failed: ${failed}`);
  console.log(`Total: ${booksToUpdate.length}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
