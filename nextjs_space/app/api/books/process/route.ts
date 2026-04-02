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

    const body = await request.json();
    const { fileName, fileType, cloud_storage_path, isPublic, title: providedTitle, author: providedAuthor, genre, description } = body;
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

    const book = await prisma.book.create({
      data: {
        title,
        author: providedAuthor || 'Unknown',
        genre: genre || null,
        description: description || null,
        fileName,
        fileType,
        cloudStoragePath: cloud_storage_path,
        isPublic: isPublic ?? false,
        extractedText,
        totalChapters: Math.max(chapters?.length ?? 1, 1),
        chapterData: JSON.stringify(chapters),
        user: { connect: { id: userId } },
        status: 'published',
      },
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
