import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';
import { checkAIBookLimit, CREDIT_COSTS } from '@/lib/usage-limits';
import { deductCredits } from '@/lib/usage-tracking';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

const LLM_API_URL = 'https://apps.abacus.ai/v1/chat/completions';

interface ChapterData {
  index: number;
  title: string;
  text: string;
  illustrationPrompt?: string;
}

function sendEvent(controller: ReadableStreamDefaultController, data: Record<string, unknown>) {
  try {
    const encoder = new TextEncoder();
    controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
  } catch { /* controller closed */ }
}

// Runs an async task while emitting periodic heartbeat events so the SSE
// stream doesn't look idle to reverse proxies / Cloudflare (which otherwise
// cut connections after ~30-60s of silence, surfacing as "network error" to
// the browser).
async function withHeartbeat<T>(
  controller: ReadableStreamDefaultController,
  task: () => Promise<T>,
  heartbeatPayload: (elapsedSec: number) => Record<string, unknown>,
): Promise<T> {
  const start = Date.now();
  let finished = false;
  const timer = setInterval(() => {
    if (finished) return;
    const elapsed = Math.floor((Date.now() - start) / 1000);
    sendEvent(controller, heartbeatPayload(elapsed));
  }, 12000); // every 12s — safely under most 30s proxy idle timeouts
  try {
    return await task();
  } finally {
    finished = true;
    clearInterval(timer);
  }
}

// Fetches with an explicit timeout so a stuck upstream never hangs the whole
// generation job forever.
async function fetchWithTimeout(url: string, init: RequestInit & { timeoutMs?: number }): Promise<Response> {
  const { timeoutMs = 90000, ...rest } = init;
  const abort = new AbortController();
  const t = setTimeout(() => abort.abort(), timeoutMs);
  try {
    return await fetch(url, { ...rest, signal: abort.signal });
  } finally {
    clearTimeout(t);
  }
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
  }

  const userId = (session.user as { id?: string })?.id;
  if (!userId) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
  }

  // Get user for later use
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    return new Response(JSON.stringify({ error: 'User not found' }), { status: 404 });
  }

  // Check subscription plan + monthly limit
  const aiBookCheck = await checkAIBookLimit(userId);
  if (!aiBookCheck.allowed) {
    return new Response(
      JSON.stringify({ error: aiBookCheck.reason, limitReached: true }),
      { status: 403 }
    );
  }

  // Deduct credits
  try {
    await deductCredits(userId, CREDIT_COSTS.ai_book_creation, 'ai_book_creation', userId, 'AI Book creation');
  } catch { /* best-effort */ }

  const body = await req.json();
  const { title, genre, targetAudience, prompt, chapterCount, illustrationStyle } = body;

  if (!title || !genre || !prompt) {
    return new Response(JSON.stringify({ error: 'Missing required fields' }), { status: 400 });
  }

  const stream = new ReadableStream({
    async start(controller) {
      try {
        const numChapters = Math.min(Math.max(parseInt(chapterCount) || 5, 3), 12);

        // Genre-specific prompts
        const genrePrompts: Record<string, string> = {
          'kids': `Write in simple, engaging language suitable for children ages 4-8. Use short sentences, repetition for emphasis, and include moments of wonder and gentle lessons. Make it fun and imaginative with relatable characters.`,
          'kids-early-reader': `Write for early readers (ages 6-9) with vocabulary appropriate for beginning readers. Include adventure, friendship themes, and positive messages. Keep paragraphs short.`,
          'kids-middle-grade': `Write for middle grade readers (ages 8-12) with more complex plots, character development, and themes of friendship, courage, and self-discovery.`,
          'fantasy': `Create an immersive fantasy world with rich world-building, magic systems, and epic adventure. Include vivid descriptions and memorable characters.`,
          'romance': `Write a heartwarming romance with emotional depth, compelling chemistry between characters, and satisfying relationship development.`,
          'mystery': `Craft an engaging mystery with clever clues, suspenseful pacing, and satisfying twists. Keep readers guessing until the end.`,
          'sci-fi': `Create a thought-provoking science fiction narrative with innovative concepts, futuristic technology, and exploration of human themes.`,
          'horror': `Write atmospheric horror with building tension, psychological depth, and genuinely unsettling moments. Focus on dread over gore.`,
          'adventure': `Create an action-packed adventure with thrilling sequences, brave protagonists, and high stakes.`,
          'comic': `Write in a visual, cinematic comic book script style. Each chapter is an "issue" with vivid panel-by-panel descriptions. Use short, punchy dialogue with dramatic narration boxes. Include sound effects (WHAM!, CRASH!, WHOOSH!). Focus on visual storytelling — describe character poses, dramatic angles, splash pages, and action sequences. Use cliffhangers at the end of each chapter. Structure writing as: narration text, [Panel descriptions], and character dialogue.`,
        };

        const audienceGuide: Record<string, string> = {
          'children': 'Use age-appropriate language, avoid complex themes, focus on imagination and gentle lessons.',
          'young-adult': 'Include themes of identity, relationships, and coming-of-age. Can include mild conflict.',
          'adult': 'Full range of themes and complexity appropriate for mature readers.',
        };

        const genreInstruction = genrePrompts[genre] || genrePrompts['fantasy'];
        const audienceInstruction = audienceGuide[targetAudience] || audienceGuide['adult'];

        await sendEvent(controller, { step: 'outline', message: 'Creating story outline...', progress: 5 });

        // Step 1: Generate story outline (heartbeat kept alive during LLM call)
        const outlinePrompt = `You are a professional author creating a ${genre} book titled "${title}".

User's story idea: ${prompt}

Genre guidelines: ${genreInstruction}
Audience: ${audienceInstruction}

Create a compelling story outline with exactly ${numChapters} chapters. For each chapter provide:
1. Chapter title
2. Brief chapter summary (2-3 sentences)
3. Key events/scenes

Respond ONLY with valid JSON:
{
  "synopsis": "Overall story synopsis (100-150 words)",
  "chapters": [
    {"number": 1, "title": "...", "summary": "...", "keyEvents": ["...", "..."]}
  ]
}`;

        const outlineRes = await withHeartbeat(
          controller,
          () => fetchWithTimeout(LLM_API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.ABACUSAI_API_KEY}` },
            body: JSON.stringify({ model: 'gpt-4.1-mini', messages: [{ role: 'user', content: outlinePrompt }], max_tokens: 4000 }),
            timeoutMs: 90000,
          }),
          (s) => ({ step: 'outline', message: `Creating story outline... (${s}s)`, progress: 5 }),
        );

        if (!outlineRes.ok) throw new Error(`Outline generation failed (HTTP ${outlineRes.status}). Please try again.`);
        const outlineData = await outlineRes.json();
        const outlineContent = outlineData?.choices?.[0]?.message?.content ?? '{}';
        const outlineMatch = outlineContent.match(/\{[\s\S]*\}/);
        const outline = JSON.parse(outlineMatch?.[0] ?? '{}');

        if (!outline.chapters?.length) throw new Error('Could not create a story outline. Try rephrasing your idea.');

        await sendEvent(controller, { step: 'outline', message: `Created outline with ${outline.chapters.length} chapters`, progress: 15 });

        // Step 2: Generate each chapter with per-chapter retries
        const chapters: ChapterData[] = [];
        let fullText = '';

        for (let i = 0; i < outline.chapters.length; i++) {
          const chapter = outline.chapters[i];
          const progressPct = 15 + Math.round((i / outline.chapters.length) * 70);

          await sendEvent(controller, {
            step: 'writing',
            message: `Writing Chapter ${i + 1}: ${chapter.title}...`,
            progress: progressPct,
            current: i + 1,
            total: outline.chapters.length,
          });

          const chapterPrompt = `You are writing Chapter ${i + 1} of a ${genre} book titled "${title}".

Overall synopsis: ${outline.synopsis}

Chapter ${i + 1}: ${chapter.title}
Summary: ${chapter.summary}
Key events: ${chapter.keyEvents?.join(', ')}

Genre guidelines: ${genreInstruction}
Audience: ${audienceInstruction}

${i > 0 ? `Previous chapter ended with the scene involving: ${chapters[i - 1]?.text?.slice(-500)}` : ''}

Write the complete chapter (800-1500 words). Make it engaging, well-paced, and true to the genre. Include vivid descriptions, dialogue, and character development.

Start directly with the chapter content, no headers or metadata.`;

          // Retry up to 3 times for this specific chapter
          let chapterText = '';
          let lastError: string | null = null;
          for (let attempt = 1; attempt <= 3; attempt++) {
            try {
              const chapterRes = await withHeartbeat(
                controller,
                () => fetchWithTimeout(LLM_API_URL, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.ABACUSAI_API_KEY}` },
                  body: JSON.stringify({ model: 'gpt-4.1-mini', messages: [{ role: 'user', content: chapterPrompt }], max_tokens: 4000 }),
                  timeoutMs: 90000,
                }),
                (s) => ({
                  step: 'writing',
                  message: `Writing Chapter ${i + 1}${attempt > 1 ? ` (attempt ${attempt})` : ''}... (${s}s)`,
                  progress: progressPct,
                  current: i + 1,
                  total: outline.chapters.length,
                }),
              );

              if (!chapterRes.ok) {
                lastError = `HTTP ${chapterRes.status}`;
                throw new Error(lastError);
              }

              const chapterData = await chapterRes.json();
              const candidate = chapterData?.choices?.[0]?.message?.content ?? '';
              if (!candidate.trim()) {
                lastError = 'Empty response from model';
                throw new Error(lastError);
              }
              chapterText = candidate;
              break;
            } catch (err) {
              lastError = err instanceof Error ? err.message : 'unknown';
              if (attempt < 3) {
                await sendEvent(controller, {
                  step: 'writing',
                  message: `Chapter ${i + 1} hiccup (${lastError}); retrying...`,
                  progress: progressPct,
                });
                await new Promise(r => setTimeout(r, 1500 * attempt));
              }
            }
          }

          if (!chapterText) {
            throw new Error(`Chapter ${i + 1} failed after 3 attempts (${lastError ?? 'unknown'}). Please try again.`);
          }

          // Generate illustration prompt for kids books and comic books
          let illustrationPrompt = '';
          if (genre.startsWith('kids') && illustrationStyle) {
            illustrationPrompt = `${illustrationStyle} illustration for children's book: Key scene from "${chapter.title}" - ${chapter.summary.slice(0, 100)}`;
          } else if (genre === 'comic' && illustrationStyle) {
            const comicStyleMap: Record<string, string> = {
              'superhero': 'dynamic superhero comic book art, bold ink lines, vivid colors, dramatic lighting, Marvel/DC style',
              'manga': 'Japanese manga style, expressive eyes, speed lines, screentone shading, black and white with accent colors',
              'graphic-novel': 'indie graphic novel art, painterly textures, muted palette, atmospheric and moody',
              'pop-art': 'pop art comic style, halftone dots, bold primary colors, thick black outlines, Roy Lichtenstein inspired',
              'noir': 'noir comic art, high contrast black and white, deep shadows, dramatic chiaroscuro, Sin City style',
            };
            const styleDesc = comicStyleMap[illustrationStyle] || 'comic book illustration, bold lines and vibrant colors';
            illustrationPrompt = `${styleDesc}, comic book panel: Key scene from "${chapter.title}" - ${chapter.summary.slice(0, 100)}`;
          }

          chapters.push({
            index: i,
            title: `Chapter ${i + 1}: ${chapter.title}`,
            text: chapterText.trim(),
            illustrationPrompt,
          });

          fullText += `\n\n${chapter.title.toUpperCase()}\n\n${chapterText.trim()}`;

          await new Promise(r => setTimeout(r, 300));
        }

        await sendEvent(controller, { step: 'finalizing', message: 'Creating your book...', progress: 90 });

        // Step 3: Generate cover image (non-fatal if it fails)
        let coverImageUrl = '';
        try {
          const coverStyle = genre.startsWith('kids') ? (illustrationStyle || "whimsical children's book") : genre === 'comic' ? `${illustrationStyle || 'superhero'} comic book cover, dramatic composition, bold typography` : 'professional book cover';
          const coverPrompt = `${coverStyle} cover art for "${title}": ${outline.synopsis?.slice(0, 150)}. High quality, appealing, commercial book cover design.`;

          const coverRes = await withHeartbeat(
            controller,
            () => fetchWithTimeout(LLM_API_URL, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.ABACUSAI_API_KEY}` },
              body: JSON.stringify({
                model: 'gpt-5.1',
                modalities: ['image'],
                messages: [{ role: 'user', content: coverPrompt }],
                image_config: { size: '1024x1536', quality: 'hd' },
              }),
              timeoutMs: 120000,
            }),
            (s) => ({ step: 'finalizing', message: `Painting book cover... (${s}s)`, progress: 92 }),
          );

          if (coverRes.ok) {
            const coverData = await coverRes.json();
            coverImageUrl = coverData?.choices?.[0]?.message?.image_urls?.[0] ?? '';
          }
        } catch (err) {
          console.error('Cover generation failed:', err);
          // Non-fatal: book saves without cover
        }

        // Step 4: Save book to database
        const book = await prisma.book.create({
          data: {
            title,
            author: user.name || 'AI Generated',
            fileName: `${title.toLowerCase().replace(/\s+/g, '-')}.txt`,
            fileType: 'ai-generated',
            extractedText: fullText.trim(),
            totalChapters: chapters.length,
            chapterData: JSON.stringify(chapters),
            status: 'published',
            description: outline.synopsis || prompt,
            genre,
            coverImageUrl,
            isAIGenerated: true,
            generationPrompt: prompt,
            targetAudience: targetAudience || 'adult',
            illustrationStyle: illustrationStyle || null,
            user: { connect: { id: userId } },
          },
        });

        await sendEvent(controller, {
          step: 'complete',
          message: 'Your book has been created!',
          progress: 100,
          status: 'completed',
          bookId: book.id,
          title: book.title,
          chapters: chapters.length,
          coverImageUrl,
        });
      } catch (err: unknown) {
        const errorMsg = err instanceof Error ? err.message : 'An error occurred';
        console.error('[create-ai] fatal:', errorMsg);
        await sendEvent(controller, { step: 'error', message: errorMsg, status: 'error' });
      } finally {
        try { controller.close(); } catch { /* already closed */ }
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  });
}
