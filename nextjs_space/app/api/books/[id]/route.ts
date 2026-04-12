export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';
import { getFileUrl } from '@/lib/s3';

export async function GET(request: Request, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    const userId = (session?.user as { id?: string })?.id;

    const book = await prisma.book.findFirst({ where: { id: params?.id } });
    if (!book) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    // Public books are accessible to everyone (including unauthenticated / Googlebot)
    if (book.isPublic) {
      return NextResponse.json({ book });
    }

    // Private books require authentication and ownership / library membership
    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    if (book.userId !== userId) {
      const inLibrary = await prisma.userLibrary.findUnique({
        where: { userId_bookId: { userId, bookId: book.id } },
      });
      if (!inLibrary) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    return NextResponse.json({ book });
  } catch (err: unknown) {
    console.error(err);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}

// PATCH: Add more chapters to an existing book
export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const userId = (session.user as { id?: string })?.id;
    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const book = await prisma.book.findFirst({ where: { id: params?.id, userId } });
    if (!book) return NextResponse.json({ error: 'Book not found or not owned by you' }, { status: 404 });

    const body = await request.json();
    const { fileName, fileType, cloud_storage_path, images } = body;

    // Multi-image path for adding chapters from multiple photos
    let extractedText = '';
    if (images && Array.isArray(images) && images.length > 0) {
      const pageTexts: string[] = [];
      for (const img of images as { fileName: string; cloud_storage_path: string }[]) {
        const imgUrl = await getFileUrl(img.cloud_storage_path, false);
        const res = await fetch(imgUrl);
        const buffer = Buffer.from(await res.arrayBuffer());
        const base64 = buffer.toString('base64');
        const ext = img.fileName?.split?.('.')?.pop?.()?.toLowerCase?.() ?? 'jpeg';
        const mimeType = ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';
        const llmRes = await fetch('https://apps.abacus.ai/v1/chat/completions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.ABACUSAI_API_KEY}` },
          body: JSON.stringify({
            model: 'gpt-4.1-mini',
            messages: [{ role: 'user', content: [
              { type: 'image_url', image_url: { url: `data:${mimeType};base64,${base64}` } },
              { type: 'text', text: 'This is a photograph or scan of book pages. Extract ALL the text content from this image exactly as it appears. Preserve paragraph breaks and any chapter/section headers. Return ONLY the extracted text, no commentary or descriptions of the image.' },
            ]}],
            max_tokens: 16000,
          }),
        });
        if (llmRes.ok) {
          const llmData = await llmRes.json();
          const t = llmData?.choices?.[0]?.message?.content ?? '';
          if (t) pageTexts.push(t);
        }
      }
      extractedText = pageTexts.join('\n\n---\n\n');
    } else {
      if (!fileName || !fileType || !cloud_storage_path) {
        return NextResponse.json({ error: 'Missing required fields: fileName, fileType, cloud_storage_path' }, { status: 400 });
      }

      // Extract text from the uploaded file
      const fileUrl = await getFileUrl(cloud_storage_path, false);

    if (fileType === 'txt') {
      const res = await fetch(fileUrl);
      extractedText = await res.text();
    } else if (fileType === 'pdf') {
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
    } else if (['jpg', 'jpeg', 'png', 'webp'].includes(fileType)) {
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
    } else if (fileType === 'epub') {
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
    }
    } // end else (single-file path)

    if (!extractedText || extractedText.length < 50) {
      return NextResponse.json({ error: 'Could not extract meaningful text from this file. Please try a different file.' }, { status: 400 });
    }

    // Truncate if very long
    if (extractedText.length > 100000) {
      extractedText = extractedText.substring(0, 100000);
    }

    // Split new text into chapters
    const newChapters = splitTextIntoChapters(extractedText);

    // Load existing chapters
    let existingChapters: { title: string; text: string }[] = [];
    try {
      existingChapters = JSON.parse(book.chapterData ?? '[]');
    } catch { existingChapters = []; }

    // Rename new chapters to avoid confusion
    const startIndex = existingChapters.length + 1;
    const renamedNewChapters = newChapters.map((ch, i) => ({
      title: ch.title.match(/^(Section|Chapter)\s+\d+$/i)
        ? `Chapter ${startIndex + i}`
        : ch.title,
      text: ch.text,
    }));

    // Merge
    const mergedChapters = [...existingChapters, ...renamedNewChapters];
    const mergedText = (book.extractedText || '') + '\n\n' + extractedText;

    // Update the book
    const updated = await prisma.book.update({
      where: { id: params.id },
      data: {
        chapterData: JSON.stringify(mergedChapters),
        totalChapters: mergedChapters.length,
        extractedText: mergedText.substring(0, 200000), // keep reasonable limit
      },
    });

    return NextResponse.json({
      success: true,
      newChaptersAdded: renamedNewChapters.length,
      totalChapters: updated.totalChapters,
      chapters: mergedChapters.map(c => ({ title: c.title })),
    });
  } catch (err: unknown) {
    console.error('Add chapters error:', err);
    return NextResponse.json({ error: 'Failed to add chapters' }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const userId = (session.user as { id?: string })?.id;
    const book = await prisma.book.findFirst({ where: { id: params?.id, userId } });
    if (!book) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    await prisma.book.delete({ where: { id: params?.id } });
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    console.error(err);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}

function splitTextIntoChapters(text: string): { title: string; text: string }[] {
  if (!text) return [{ title: 'Chapter 1', text: '' }];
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
  const chunkSize = 3000;
  const chunks: { title: string; text: string }[] = [];
  for (let i = 0; i < text.length; i += chunkSize) {
    const chunk = text.substring(i, i + chunkSize);
    chunks.push({ title: `Section ${chunks.length + 1}`, text: chunk.trim() });
  }
  return chunks?.length > 0 ? chunks : [{ title: 'Chapter 1', text }];
}
