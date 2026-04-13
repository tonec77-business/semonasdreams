import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';
import { checkPaidAccess, CREDIT_COSTS } from '@/lib/usage-limits';
import { deductCredits } from '@/lib/usage-tracking';

export const dynamic = 'force-dynamic';

const LLM_URL = 'https://apps.abacus.ai/v1/chat/completions';

async function callLLM(messages: Array<{role:string;content:string}>, model = 'gpt-4.1-mini') {
  const res = await fetch(LLM_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.ABACUSAI_API_KEY}` },
    body: JSON.stringify({ model, messages, temperature: 0.9, max_tokens: 4000 }),
  });
  if (!res.ok) throw new Error(`LLM error: ${res.status}`);
  const data = await res.json();
  return data.choices?.[0]?.message?.content || '';
}

async function generateImage(prompt: string) {
  const res = await fetch(LLM_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.ABACUSAI_API_KEY}` },
    body: JSON.stringify({
      model: 'gpt-5.1',
      messages: [{ role: 'user', content: prompt }],
      modalities: ['image'],
      image_config: { aspect_ratio: '16:9', quality: 'medium' },
    }),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    console.error(`Image gen error ${res.status}:`, errText);
    throw new Error(`Image gen error: ${res.status}`);
  }
  const data = await res.json();
  // Images come in choices[].message.images as data URLs
  const images = data.choices?.[0]?.message?.images;
  if (images && images.length > 0) {
    const imgObj = images[0];
    // Can be { type: 'image_url', image_url: { url: '...' } } or just a string
    if (typeof imgObj === 'string') return imgObj;
    if (imgObj?.image_url?.url) return imgObj.image_url.url;
    if (imgObj?.url) return imgObj.url;
  }
  // Fallback: check content for URL
  const content = data.choices?.[0]?.message?.content || '';
  const urlMatch = content.match(/https?:\/\/[^\s"'<>]+\.(png|jpg|jpeg|webp)[^\s"'<>]*/i);
  if (urlMatch) return urlMatch[0];
  return null;
}

// POST /api/animated/:id/generate - AI generates the full animated story
export async function POST(req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const user = await prisma.user.findUnique({ where: { email: session.user.email } });
  if (!user) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  // Require paid subscription for animated stories
  const accessCheck = await checkPaidAccess(user.id);
  if (!accessCheck.allowed) {
    return NextResponse.json({ error: accessCheck.reason, limitReached: true }, { status: 403 });
  }

  // Deduct credits
  try {
    await deductCredits(user.id, CREDIT_COSTS.animated_story, 'animated_story', params.id, 'Animated story generation');
  } catch { /* best-effort */ }

  const project = await prisma.animatedProject.findFirst({
    where: { id: params.id, userId: user.id },
    include: { characters: true },
  });
  if (!project) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  // Update status to generating
  await prisma.animatedProject.update({ where: { id: params.id }, data: { status: 'generating' } });

  const body = await req.json().catch(() => ({}));
  const quickGenre = body.quickGenre; // for quick mode

  try {
    // Build character context
    const charContext = project.characters.length > 0
      ? project.characters.map(c => `- ${c.name} (${c.role}): ${c.appearance || 'no description'}. Personality: ${c.personality || 'undefined'}. Backstory: ${c.backstory || 'none'}`).join('\n')
      : 'No custom characters defined — create interesting original characters.';

    // Step 1: Generate story
    const storyPrompt = project.mode === 'quick'
      ? `Create an original animated short story in the "${quickGenre || project.genre}" genre. Include 3-5 interesting characters with names and descriptions. The story should be engaging, about 800 words, with vivid visual descriptions suitable for animation. Include a clear beginning, middle, and end. Art style: ${project.artStyle}.`
      : `Create an animated short story with these specifications:
- Title: ${project.title}
- Genre: ${project.genre}
- Setting: ${project.setting || 'your choice'}
- Time Period: ${project.timePeriod || 'your choice'}
- Mood: ${project.mood || 'fitting for the genre'}
- Audience: ${project.targetAudience || 'general'}
- Art Style: ${project.artStyle}
- Plot Direction: ${project.plotSummary || 'create an engaging original plot'}

Characters:
${charContext}

Write an engaging story of about 800 words with vivid visual descriptions suitable for animation. Include a clear beginning, middle, and end.`;

    const storyText = await callLLM([
      { role: 'system', content: 'You are a creative animation writer. Write vivid, cinematic stories perfect for animated adaptation. Include rich visual descriptions of characters, settings, and action.' },
      { role: 'user', content: storyPrompt },
    ]);

    // Step 2: Break into 5 scenes
    const sceneBreakdown = await callLLM([
      { role: 'system', content: 'You are a storyboard artist. Break stories into exactly 5 visual scenes for animation. Return ONLY valid JSON.' },
      { role: 'user', content: `Break this story into exactly 5 scenes. For each scene provide a title, a detailed visual description (for image generation in ${project.artStyle} style), and narration text.

Return JSON array: [{"title":"...","description":"...","narration":"..."}]

Story:
${storyText}` },
    ]);

    // Parse scenes
    let scenes: Array<{title:string;description:string;narration:string;imageUrl?:string}> = [];
    try {
      const jsonMatch = sceneBreakdown.match(/\[\s*\{[\s\S]*\}\s*\]/)?.[0];
      scenes = jsonMatch ? JSON.parse(jsonMatch) : [];
    } catch {
      scenes = [{ title: 'Scene 1', description: storyText.substring(0, 200), narration: storyText.substring(0, 300) }];
    }
    if (scenes.length === 0) {
      scenes = [{ title: 'Scene 1', description: storyText.substring(0, 200), narration: storyText.substring(0, 300) }];
    }

    // Step 3: Generate cover image
    const coverPrompt = `${project.artStyle} style animated movie poster for "${project.title || 'Untitled'}", genre: ${project.genre}. ${scenes[0]?.description || ''} Cinematic, vibrant, high quality animation key art.`;
    const coverUrl = await generateImage(coverPrompt);

    // Step 4: Generate scene images (parallel, limit 3)
    const imagePromises = scenes.map((scene, idx) => async () => {
      try {
        const imgPrompt = `${project.artStyle} style animation scene: ${scene.description}. High quality, cinematic lighting, detailed background.`;
        const url = await generateImage(imgPrompt);
        scenes[idx].imageUrl = url || undefined;
      } catch (e) {
        console.error(`Scene ${idx} image failed:`, e);
      }
    });
    // Run 2 at a time
    for (let i = 0; i < imagePromises.length; i += 2) {
      await Promise.all(imagePromises.slice(i, i + 2).map(fn => fn()));
    }

    // Quick mode: auto-generate characters from story if none exist
    if (project.mode === 'quick' && project.characters.length === 0) {
      try {
        const charExtract = await callLLM([
          { role: 'system', content: 'Extract the main characters from this story. Return ONLY valid JSON array.' },
          { role: 'user', content: `Extract up to 4 main characters from this story. For each, provide name, role (main/supporting/antagonist), appearance, personality, and age.\n\nReturn: [{"name":"...","role":"...","appearance":"...","personality":"...","age":"..."}]\n\nStory:\n${storyText.substring(0, 2000)}` },
        ]);
        const charJson = charExtract.match(/\[\s*\{[\s\S]*\}\s*\]/)?.[0];
        if (charJson) {
          const chars = JSON.parse(charJson);
          for (const c of chars.slice(0, 4)) {
            await prisma.animatedCharacter.create({
              data: {
                projectId: params.id,
                userId: user.id,
                name: c.name || 'Unknown',
                role: c.role || 'main',
                appearance: c.appearance || null,
                personality: c.personality || null,
                age: c.age || null,
                visualPrompt: c.appearance || null,
              },
            });
          }
        }
      } catch (e) {
        console.error('Character extraction failed:', e);
      }
    }

    // Save everything
    const updatedProject = await prisma.animatedProject.update({
      where: { id: params.id },
      data: {
        status: 'completed',
        storyText,
        sceneData: JSON.stringify(scenes),
        coverImageUrl: coverUrl || null,
        // For quick mode, update title from story if it was placeholder
        ...(project.mode === 'quick' && project.title === 'Quick Story' ? {
          title: storyText.split('\n')[0]?.replace(/^#+\s*/, '').substring(0, 80) || project.title,
        } : {}),
      },
      include: { characters: true },
    });

    return NextResponse.json(updatedProject);
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : String(error);
    console.error('Generation failed:', errMsg, error);
    await prisma.animatedProject.update({ where: { id: params.id }, data: { status: 'draft' } });
    return NextResponse.json({ error: `Generation failed: ${errMsg}` }, { status: 500 });
  }
}
