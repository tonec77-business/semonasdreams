export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';
import { getFileUrl } from '@/lib/s3';
import { notifyAdminBookUpload } from '@/lib/notifications';

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const userId = (session.user as { id?: string })?.id;
    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    // Verify user exists in DB (JWT may have stale userId after DB reset)
    const userExists = await prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
    if (!userExists) {
      return NextResponse.json({ error: 'Your session has expired. Please log out and log back in.' }, { status: 401 });
    }

    const body = await request.json();
    const { fileName, fileType, cloud_storage_path, isPublic, title: providedTitle, author: providedAuthor, genre, description, images } = body;

    // Multi-image upload path
    if (images && Array.isArray(images) && images.length > 0) {
      return handleMultiImageUpload(images, body, userId);
    }

    if (!fileName || !fileType || !cloud_storage_path) {
      return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
    }

    // Get file URL for LLM processing
    const fileUrl = await getFileUrl(cloud_storage_path, isPublic ?? false);
    let extractedText = '';
    let chapters: { title: string; text: string }[] = [];

    if (fileType === 'txt') {
      // For txt, download and read content
      const res = await fetch(fileUrl);
      extractedText = await res.text();
      chapters = splitTextIntoChapters(extractedText);
    } else if (fileType === 'pdf') {
      // Use LLM to extract text from PDF
      const res = await fetch(fileUrl);
      const buffer = Buffer.from(await res.arrayBuffer());
      const base64 = buffer.toString('base64');
      
      const llmRes = await fetch('https://apps.abacus.ai/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.ABACUSAI_API_KEY}` },
        body: JSON.stringify({
          model: 'gpt-4.1-mini',
          messages: [{
            role: 'user',
            content: [
              { type: 'file', file: { filename: fileName, file_data: `data:application/pdf;base64,${base64}` } },
              { type: 'text', text: 'Extract all the text content from this PDF document. Return the complete text, preserving chapter/section headers if present. Return ONLY the extracted text, no commentary.' },
            ],
          }],
          max_tokens: 16000,
        }),
      });
      if (!llmRes.ok) throw new Error('Failed to extract text from PDF');
      const llmData = await llmRes.json();
      extractedText = llmData?.choices?.[0]?.message?.content ?? '';
      chapters = splitTextIntoChapters(extractedText);
    } else if (['jpg', 'jpeg', 'png', 'webp'].includes(fileType)) {
      // Use LLM vision to extract text from photographed/scanned book pages
      const res = await fetch(fileUrl);
      const buffer = Buffer.from(await res.arrayBuffer());
      const base64 = buffer.toString('base64');
      const mimeType = fileType === 'png' ? 'image/png' : fileType === 'webp' ? 'image/webp' : 'image/jpeg';
      
      const llmRes = await fetch('https://apps.abacus.ai/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.ABACUSAI_API_KEY}` },
        body: JSON.stringify({
          model: 'gpt-4.1-mini',
          messages: [{
            role: 'user',
            content: [
              { type: 'image_url', image_url: { url: `data:${mimeType};base64,${base64}` } },
              { type: 'text', text: 'This is a photograph or scan of book pages. Extract ALL the text content from this image exactly as it appears. Preserve paragraph breaks and any chapter/section headers. Return ONLY the extracted text, no commentary or descriptions of the image.' },
            ],
          }],
          max_tokens: 16000,
        }),
      });
      if (!llmRes.ok) throw new Error('Failed to extract text from image');
      const llmData = await llmRes.json();
      extractedText = llmData?.choices?.[0]?.message?.content ?? '';
      chapters = splitTextIntoChapters(extractedText);
    } else if (fileType === 'epub') {
      // For EPUB, download and try mammoth (it handles some epub-like formats)
      // Otherwise treat as text
      try {
        const res = await fetch(fileUrl);
        const buffer = Buffer.from(await res.arrayBuffer());
        const mammoth = require('mammoth');
        const result = await mammoth.extractRawText({ buffer }).catch(() => null);
        if (result?.value) {
          extractedText = result.value;
        } else {
          extractedText = buffer.toString('utf-8').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
        }
      } catch {
        const res = await fetch(fileUrl);
        extractedText = await res.text();
      }
      chapters = splitTextIntoChapters(extractedText);
    }

    if (!extractedText || extractedText.length < 50) {
      return NextResponse.json({ error: 'Could not extract meaningful text from this file. Please try a different file.' }, { status: 400 });
    }

    // Truncate text if extremely long (keep first 100k chars)
    if (extractedText.length > 100000) {
      extractedText = extractedText.substring(0, 100000);
    }

    const title = providedTitle || fileName?.replace?.(/\.[^.]+$/, '') || 'Untitled';
    const isImageUpload = ['jpg', 'jpeg', 'png', 'webp'].includes(fileType);

    const book = await prisma.book.create({
      data: {
        title,
        author: providedAuthor || 'Unknown',
        genre: genre || null,
        description: description || null,
        fileName,
        fileType: isImageUpload ? 'image' : fileType,
        cloudStoragePath: cloud_storage_path,
        isPublic: isPublic ?? false,
        extractedText,
        totalChapters: Math.max(chapters?.length ?? 1, 1),
        chapterData: JSON.stringify(chapters),
        user: { connect: { id: userId } },
        status: 'published',
        ...(isImageUpload ? { coverImageUrl: fileUrl } : {}),
      },
    });

    // Auto-extract characters from the book text using AI (fire-and-forget)
    extractAndCreateCharacters(book.id, extractedText, title).catch((err) => {
      console.error('Auto character extraction failed (non-blocking):', err);
    });

    // Notify admin about new book upload
    const uploader = await prisma.user.findUnique({ where: { id: userId }, select: { name: true, email: true } });
    notifyAdminBookUpload(
      uploader?.name ?? 'Unknown Author',
      uploader?.email ?? '',
      book.title,
      genre || 'Not specified',
      book.totalChapters,
    ).catch(() => {});

    return NextResponse.json({ book: { id: book.id, title: book.title, totalChapters: book.totalChapters } });
  } catch (err: unknown) {
    console.error('Book processing error:', err);
    return NextResponse.json({ error: 'Failed to process book' }, { status: 500 });
  }
}

async function extractTextFromImage(cloud_storage_path: string, fileName: string): Promise<string> {
  const fileUrl = await getFileUrl(cloud_storage_path, false);
  const res = await fetch(fileUrl);
  const buffer = Buffer.from(await res.arrayBuffer());
  const base64 = buffer.toString('base64');
  const ext = fileName?.split?.('.')?.pop?.()?.toLowerCase?.() ?? 'jpeg';
  const mimeType = ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';

  const llmRes = await fetch('https://apps.abacus.ai/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.ABACUSAI_API_KEY}` },
    body: JSON.stringify({
      model: 'gpt-4.1-mini',
      messages: [{
        role: 'user',
        content: [
          { type: 'image_url', image_url: { url: `data:${mimeType};base64,${base64}` } },
          { type: 'text', text: 'This is a photograph or scan of book pages. Extract ALL the text content from this image exactly as it appears. Preserve paragraph breaks and any chapter/section headers. Return ONLY the extracted text, no commentary or descriptions of the image.' },
        ],
      }],
      max_tokens: 16000,
    }),
  });
  if (!llmRes.ok) throw new Error(`Failed to extract text from image: ${fileName}`);
  const llmData = await llmRes.json();
  return llmData?.choices?.[0]?.message?.content ?? '';
}

async function handleMultiImageUpload(
  images: { fileName: string; fileType: string; cloud_storage_path: string }[],
  body: Record<string, unknown>,
  userId: string,
) {
  try {
    const { isPublic, title: providedTitle, author: providedAuthor, genre, description } = body as {
      isPublic?: boolean; title?: string; author?: string; genre?: string; description?: string;
    };

    // Extract text from each image in order (sequential to preserve page order)
    const pageTexts: string[] = [];
    for (const img of images) {
      const text = await extractTextFromImage(img.cloud_storage_path, img.fileName);
      if (text) pageTexts.push(text);
    }

    const extractedText = pageTexts.join('\n\n---\n\n');
    if (!extractedText || extractedText.length < 50) {
      return NextResponse.json({ error: 'Could not extract meaningful text from the images. Try clearer photos or more pages.' }, { status: 400 });
    }

    const truncatedText = extractedText.length > 100000 ? extractedText.substring(0, 100000) : extractedText;
    const chapters = splitTextIntoChapters(truncatedText);
    const title = (providedTitle as string) || images[0]?.fileName?.replace?.(/\.[^.]+$/, '') || 'Untitled';

    // Use first image as cover
    const coverUrl = await getFileUrl(images[0].cloud_storage_path, false);

    const book = await prisma.book.create({
      data: {
        title,
        author: (providedAuthor as string) || 'Unknown',
        genre: (genre as string) || null,
        description: (description as string) || null,
        fileName: `${images.length} photo${images.length > 1 ? 's' : ''}`,
        fileType: 'image',
        cloudStoragePath: images[0].cloud_storage_path,
        isPublic: isPublic ?? false,
        extractedText: truncatedText,
        totalChapters: Math.max(chapters?.length ?? 1, 1),
        chapterData: JSON.stringify(chapters),
        user: { connect: { id: userId } },
        status: 'published',
        coverImageUrl: coverUrl,
      },
    });

    // Auto-extract characters (fire-and-forget)
    extractAndCreateCharacters(book.id, truncatedText, title).catch((err) => {
      console.error('Auto character extraction failed (non-blocking):', err);
    });

    // Notify admin
    const uploader = await prisma.user.findUnique({ where: { id: userId }, select: { name: true, email: true } });
    notifyAdminBookUpload(
      uploader?.name ?? 'Unknown Author',
      uploader?.email ?? '',
      book.title,
      (genre as string) || 'Not specified',
      book.totalChapters,
    ).catch(() => {});

    return NextResponse.json({ book: { id: book.id, title: book.title, totalChapters: book.totalChapters } });
  } catch (err: unknown) {
    console.error('Multi-image book processing error:', err);
    return NextResponse.json({ error: 'Failed to process images' }, { status: 500 });
  }
}

function splitTextIntoChapters(text: string): { title: string; text: string }[] {
  if (!text) return [{ title: 'Chapter 1', text: '' }];
  
  // Try to split by common chapter patterns
  const chapterRegex = /(?:^|\n)\s*(Chapter\s+\d+[^\n]*|CHAPTER\s+\d+[^\n]*|Part\s+\d+[^\n]*|PART\s+\d+[^\n]*|Section\s+\d+[^\n]*)/gi;
  const matches = [...(text?.matchAll?.(chapterRegex) ?? [])];
  
  if (matches?.length >= 2) {
    const chapters: { title: string; text: string }[] = [];
    for (let i = 0; i < matches.length; i++) {
      const start = matches[i]?.index ?? 0;
      const end = i + 1 < matches.length ? (matches[i + 1]?.index ?? text.length) : text.length;
      const chapterText = text.substring(start, end).trim();
      const title = matches[i]?.[1]?.trim?.() ?? `Chapter ${i + 1}`;
      chapters.push({ title, text: chapterText });
    }
    return chapters;
  }
  
  // If no chapters found, split into sections of ~3000 chars
  const chunkSize = 3000;
  const chunks: { title: string; text: string }[] = [];
  for (let i = 0; i < text.length; i += chunkSize) {
    const chunk = text.substring(i, i + chunkSize);
    chunks.push({ title: `Section ${chunks.length + 1}`, text: chunk.trim() });
  }
  return chunks?.length > 0 ? chunks : [{ title: 'Chapter 1', text }];
}

async function extractAndCreateCharacters(bookId: string, extractedText: string, bookTitle: string) {
  // Use first ~15k chars for character extraction (enough to identify main characters)
  const textSample = extractedText.substring(0, 15000);

  const llmRes = await fetch('https://apps.abacus.ai/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.ABACUSAI_API_KEY}` },
    body: JSON.stringify({
      model: 'gpt-4.1-mini',
      messages: [{
        role: 'system',
        content: `You are a literary analyst. Extract the main characters from a book excerpt. Return ONLY valid JSON — no markdown, no code fences, no commentary. Return an array of character objects with these fields:
- name (string, required): The character's full name as used in the text
- faceDescription (string): Facial features described or implied
- hairDescription (string): Hair color, style, length
- bodyType (string): Build, physique
- age (string): Approximate age or age range
- skinTone (string): Skin tone if mentioned or implied
- defaultOutfit (string): Typical clothing/attire
- styleNotes (string): Any other visual or personality notes useful for creating a visual portrait

Extract up to 8 main characters. If a trait is not mentioned, provide a reasonable creative inference based on context. Focus on characters with significant appearances.`,
      }, {
        role: 'user',
        content: `Book title: "${bookTitle}"\n\nExcerpt:\n${textSample}\n\nExtract the main characters as a JSON array.`,
      }],
      max_tokens: 4000,
      temperature: 0.3,
    }),
  });

  if (!llmRes.ok) {
    console.error('LLM character extraction failed:', llmRes.status);
    return;
  }

  const llmData = await llmRes.json();
  const rawContent = llmData?.choices?.[0]?.message?.content ?? '';

  // Parse JSON from LLM response (strip markdown fences if present)
  let characters: Array<{
    name: string;
    faceDescription?: string;
    hairDescription?: string;
    bodyType?: string;
    age?: string;
    skinTone?: string;
    defaultOutfit?: string;
    styleNotes?: string;
  }> = [];

  try {
    const cleaned = rawContent.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
    const parsed = JSON.parse(cleaned);
    characters = Array.isArray(parsed) ? parsed : (parsed.characters || []);
  } catch (e) {
    // Try to find JSON array in the response
    const match = rawContent.match(/\[[\s\S]*\]/);
    if (match) {
      try { characters = JSON.parse(match[0]); } catch { return; }
    } else {
      console.error('Could not parse character JSON from LLM response');
      return;
    }
  }

  if (!characters.length) return;

  // Create character records in database
  for (const char of characters) {
    if (!char.name) continue;

    const promptParts: string[] = [];
    if (char.age) promptParts.push(char.age);
    if (char.skinTone) promptParts.push(`${char.skinTone} skin`);
    if (char.faceDescription) promptParts.push(char.faceDescription);
    if (char.hairDescription) promptParts.push(char.hairDescription);
    if (char.bodyType) promptParts.push(char.bodyType);
    if (char.defaultOutfit) promptParts.push(`wearing ${char.defaultOutfit}`);
    if (char.styleNotes) promptParts.push(char.styleNotes);

    const visualPrompt = promptParts.length > 0
      ? `${char.name}: ${promptParts.join(', ')}`
      : char.name;

    try {
      await prisma.character.upsert({
        where: { bookId_name: { bookId, name: char.name } },
        update: {},
        create: {
          bookId,
          name: char.name,
          faceDescription: char.faceDescription || null,
          hairDescription: char.hairDescription || null,
          bodyType: char.bodyType || null,
          age: char.age || null,
          skinTone: char.skinTone || null,
          defaultOutfit: char.defaultOutfit || null,
          styleNotes: char.styleNotes || null,
          visualPrompt,
          isLocked: false,
        },
      });
    } catch (err) {
      console.error(`Failed to create character "${char.name}":`, err);
    }
  }

  console.log(`Auto-extracted ${characters.length} characters for book "${bookTitle}" (${bookId})`);
}
