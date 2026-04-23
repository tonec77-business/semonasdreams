import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma, withPrismaRetry } from '@/lib/prisma';
import { generatePresignedUploadUrl, getFileUrl } from '@/lib/s3';
// Email notifications disabled
import { edgeTtsToBuffer, EDGE_TTS_OUTPUT_FORMAT } from '@/lib/edge-tts';
import { getVoiceById } from '@/lib/voices';
import { getAestheticEngine } from '@/lib/aesthetic-engines';
import { logUsage, deductCredits } from '@/lib/usage-tracking';
import { checkVideoGenerationLimit, checkMotionVideoLimit, CREDIT_COSTS } from '@/lib/usage-limits';
import { generateMotionVideoWithFallback, getAvailableProviders, PROVIDER_CLIP_DURATIONS } from '@/lib/video-provider';
import { withRetry } from '@/lib/retry';
import { buildXfadeChain, buildCinematicPostFilter, runFfmpegRequest, FFMPEG_BATCH_SIZE, CINEMATIC_TRANSITIONS } from '@/lib/video-transitions';
import { assignCharacterVoices, parseDialogueScript, getEmotionSettings, type VoiceCast } from '@/lib/character-voices';
import { isFluxProAvailable, generateFluxProImage } from '@/lib/flux-pro';

export const dynamic = 'force-dynamic';
const MAX_AUTO_RETRIES = 1; // Auto-retry the entire pipeline once on failure
export const maxDuration = 300;

/** Run async tasks with limited concurrency */
async function parallelLimit<T>(tasks: (() => Promise<T>)[], limit: number): Promise<T[]> {
  const results: T[] = new Array(tasks.length);
  let idx = 0;
  async function worker() {
    while (idx < tasks.length) {
      const i = idx++;
      results[i] = await tasks[i]();
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, tasks.length) }, () => worker()));
  return results;
}

const LLM_API_URL = 'https://apps.abacus.ai/v1/chat/completions';
const FFMPEG_CREATE_URL = 'https://apps.abacus.ai/api/createRunFfmpegCommandRequest';
const FFMPEG_STATUS_URL = 'https://apps.abacus.ai/api/getRunFfmpegCommandStatus';

import { getUserAccess } from '@/lib/access';

function sendEvent(controller: ReadableStreamDefaultController, data: Record<string, unknown>) {
  try {
    const encoder = new TextEncoder();
    controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
  } catch {
    // Controller already closed (client disconnected) – ignore
  }
}

function safeClose(controller: ReadableStreamDefaultController) {
  try {
    controller.close();
  } catch {
    // Already closed – ignore
  }
}

/** Start a keepalive ping that fires every 15s to prevent reverse-proxy idle timeouts.
 *  Returns a cleanup function to stop the pinger. */
function startKeepalive(controller: ReadableStreamDefaultController) {
  const id = setInterval(() => {
    try {
      const encoder = new TextEncoder();
      controller.enqueue(encoder.encode(`: keepalive\n\n`));
    } catch {
      clearInterval(id); // controller closed, stop pinging
    }
  }, 15_000);
  return () => clearInterval(id);
}

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
  }
  const userId = (session.user as { id?: string })?.id;
  if (!userId) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
  }

  // Get user access level (admin/VIP get full access)
  const access = await getUserAccess(userId);
  const isVIP = access.isVIP || access.isAdmin;
  const isPaidUser = access.isPaidUser;
  const hasMotionAccess = access.hasMotionAccess; // visionary+ or admin/VIP
  const isStudioTier = access.isStudioTier;

  // ── USAGE LIMIT CHECK ──
  const limitCheck = await checkVideoGenerationLimit(userId);
  if (!limitCheck.allowed) {
    return new Response(
      JSON.stringify({ error: limitCheck.reason, limitReached: true }),
      { status: 403 }
    );
  }

  // Deduct credits (if user has credits balance) — Manus Premium costs 4x standard
  const projectQualityPref = (await prisma.project.findFirst({ where: { id: params.id }, select: { videoQuality: true } }))?.videoQuality;
  const creditCost = projectQualityPref === 'manus_premium' ? CREDIT_COSTS.manus_premium : CREDIT_COSTS.video_generation;
  try {
    await deductCredits(userId, creditCost, 'video_generation', params.id, projectQualityPref === 'manus_premium' ? 'Manus Premium video generation' : 'Chapter video generation');
  } catch {
    // Credits deduction is best-effort for subscription users
    // Only block if they're on a credit-only model (future)
  }

  // Check user's preferred video quality (set via customization panel)
  const projectPrefs = await prisma.project.findFirst({
    where: { id: params.id, userId },
    select: { videoQuality: true },
  });
  const preferredQuality = projectPrefs?.videoQuality || 'auto';

  // Determine actual quality based on plan + preference + motion limit
  // Quality tiers: slideshow (free) → cinematic/Ken Burns (paid/storyteller) → motion/AI video (visionary+)
  // Storyteller: cinematic max. Visionary: motion with monthly cap. Studio/VIP/Admin: unlimited motion.
  const hasMotionProvider = getAvailableProviders().length > 0;

  // Check if user has motion videos remaining (for Visionary with monthly cap)
  const motionLimitCheck = hasMotionAccess ? await checkMotionVideoLimit(userId) : { allowed: false };

  let maxQuality: string;
  if (hasMotionAccess && hasMotionProvider && motionLimitCheck.allowed) {
    maxQuality = 'motion';
  } else if (isPaidUser || isVIP) {
    // Paid users (including Storyteller) and VIP/admin always get cinematic (Ken Burns) at minimum
    maxQuality = 'cinematic';
  } else {
    maxQuality = 'slideshow';
  }
  const providerList = getAvailableProviders().map(p => p.name).join(', ') || 'none';
  console.log(`[VideoQuality] userId=${userId} isVIP=${isVIP} isPaid=${isPaidUser} hasMotion=${hasMotionAccess} isStudio=${isStudioTier} motionAllowed=${motionLimitCheck.allowed} providers=[${providerList}] → maxQuality=${maxQuality} preferredQuality=${preferredQuality}`);

  const qualityRank: Record<string, number> = { slideshow: 0, cinematic: 1, motion: 2, manus_premium: 3 };
  let videoQuality: string;
  if (preferredQuality === 'auto' || !qualityRank.hasOwnProperty(preferredQuality)) {
    videoQuality = maxQuality;
  } else {
    // Honor preference but cap at plan maximum
    videoQuality = qualityRank[preferredQuality] <= qualityRank[maxQuality] ? preferredQuality : maxQuality;
  }
  // Manus Premium requires studio tier — if selected but not allowed, fall back to motion or cinematic
  if (videoQuality === 'manus_premium' && !isStudioTier && !isVIP) {
    videoQuality = hasMotionAccess && hasMotionProvider && motionLimitCheck.allowed ? 'motion' : 'cinematic';
  }
  const useLuma = videoQuality === 'motion';
  const useFluxPro = !!process.env.REPLICATE_API_TOKEN; // Flux Pro for image gen when available

  const project = await prisma.project.findFirst({
    where: { id: params.id, userId },
    include: { 
      scenes: { orderBy: { orderIndex: 'asc' } },
      voiceConfig: true,
      book: { 
        include: { 
          characters: true // Get all characters for the book
        } 
      },
    },
  });

  if (!project) {
    return new Response(JSON.stringify({ error: 'Project not found' }), { status: 404 });
  }

  // Get characters for consistent image generation — prefer locked, but use ALL characters if available
  const allCharacters = project.book?.characters?.filter(c => c.visualPrompt) || [];
  const lockedCharacters = allCharacters.filter(c => c.isLocked);
  // Use locked chars first; if none are locked, use all characters for consistency
  const consistencyCharacters = lockedCharacters.length > 0 ? lockedCharacters : allCharacters;
  const characterPromptSection = consistencyCharacters.length > 0
    ? `\n\nIMPORTANT CHARACTER CONSISTENCY: The following characters must appear exactly as described whenever they are in a scene:\n${consistencyCharacters.map(c => `- ${c.visualPrompt}`).join('\n')}`
    : '';

  // Get aesthetic engine - project override takes precedence over book default
  const bookAestheticEngine = project.aestheticEngine || project.book?.aestheticEngine;
  const aestheticEngine = bookAestheticEngine ? getAestheticEngine(bookAestheticEngine) : null;
  const aestheticStylePrompt = aestheticEngine?.stylePrompt || '';
  const aestheticNegativePrompt = aestheticEngine?.negativePrompt || '';

  const stream = new ReadableStream({
    async start(controller) {
      // Start keepalive pings (every 15s) to prevent reverse-proxy idle timeouts
      const stopKeepalive = startKeepalive(controller);
      try {
        // Update status with video quality
        await withPrismaRetry(() => prisma.project.update({ 
          where: { id: params.id }, 
          data: { status: 'generating', errorMessage: null, videoQuality } 
        }));

        // ========== STEP 1: ANALYZE SCENES ==========
        await sendEvent(controller, { 
          step: 'analyze', 
          message: `Analyzing chapter into scenes... (${useLuma ? 'AI Motion' : isPaidUser ? 'Cinematic' : 'Standard'} quality)`, 
          progress: 5,
          videoQuality,
        });

        const voiceStylePrompts: Record<string, string> = {
          dramatic: 'Use dramatic, cinematic narration with emotional depth and vivid imagery.',
          neutral: 'Use clear, professional narration with balanced delivery.',
          warm: 'Use warm, conversational narration with an inviting, friendly tone.',
        };
        const styleInstruction = voiceStylePrompts[project.voiceStyle] || voiceStylePrompts.dramatic;

        // Pacing affects narration length
        const pacingGuide: Record<string, string> = {
          slow: 'Write longer, more detailed narration (4-6 sentences per scene). Take time to build atmosphere and emotion.',
          balanced: 'Write moderate narration (2-3 sentences per scene). Balance description with forward momentum.',
          fast: 'Write concise, punchy narration (1-2 sentences per scene). Keep the pace energetic and dynamic.',
        };
        const pacingInstruction = pacingGuide[project.pacing] || pacingGuide.balanced;
        const targetScenes = project.sceneCount || 6;

        const continuityInstructions = targetScenes >= 10
          ? `\n\nCRITICAL — CINEMATIC CONTINUITY RULES:
- This is a CONTINUOUS FILM, not separate vignettes. Each scene must flow seamlessly into the next like a real movie.
- Scenes should follow a clear narrative arc: establishing → rising tension → climax → resolution.
- Visual continuity: maintain consistent character appearances, clothing, time of day, and lighting across consecutive scenes.
- Transition naturally: end each scene's visual description with elements that lead into the next (e.g., a character turning toward a door → next scene shows what's beyond it).
- Vary shot types like a real film: wide establishing shots → medium shots → close-ups → over-shoulder → aerial.
- Narration should flow as one continuous story — no "In this scene..." or "We see..." meta-language.
- Each narration should pick up where the previous left off, like chapters in an audiobook flowing together.`
          : '';

        // Character voices / screenplay mode is now the DEFAULT for all users.
        // Users can opt into single-voice narration by explicitly selecting voiceMode = 'narration'.
        // This delivers a true cinematic movie-script experience with distinct character voices.
        const useCharacterVoices = project.voiceMode !== 'narration';
        let bookCharacters = project.book?.characters || [];
        let voiceCast: VoiceCast | null = null;

        // ── AUTO-EXTRACT CHARACTERS if character_voices mode but no characters exist ──
        if (useCharacterVoices && bookCharacters.length === 0 && project.chapterText) {
          await sendEvent(controller, { step: 'analyze', message: '🎭 Extracting characters for voice casting...', progress: 7 });
          console.log(`[AutoExtract] No characters found for book ${project.bookId}, extracting from chapter text...`);
          try {
            const textSample = project.chapterText.substring(0, 15000);
            const extractRes = await fetch(LLM_API_URL, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.ABACUSAI_API_KEY}` },
              body: JSON.stringify({
                model: 'gpt-4.1-mini',
                messages: [{
                  role: 'system',
                  content: `Extract the main characters from this text. Return ONLY a valid JSON array with objects having: name (string), faceDescription (string), hairDescription (string), bodyType (string), age (string), skinTone (string), defaultOutfit (string), styleNotes (string). Extract up to 6 main characters. Infer traits creatively from context if not explicitly stated.`,
                }, {
                  role: 'user',
                  content: `Extract characters as JSON array:\n\n${textSample}`,
                }],
                max_tokens: 3000,
                temperature: 0.3,
              }),
            });
            if (extractRes.ok) {
              const extractData = await extractRes.json();
              const rawContent = extractData?.choices?.[0]?.message?.content ?? '';
              const cleaned = rawContent.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
              let chars: Array<{ name: string; faceDescription?: string; hairDescription?: string; bodyType?: string; age?: string; skinTone?: string; defaultOutfit?: string; styleNotes?: string }> = [];
              try {
                const parsed = JSON.parse(cleaned);
                chars = Array.isArray(parsed) ? parsed : (parsed.characters || []);
              } catch {
                const match = rawContent.match(/\[[\s\S]*\]/);
                if (match) try { chars = JSON.parse(match[0]); } catch { /* skip */ }
              }
              if (chars.length > 0 && project.bookId) {
                for (const char of chars) {
                  if (!char.name) continue;
                  const promptParts: string[] = [];
                  if (char.age) promptParts.push(char.age);
                  if (char.skinTone) promptParts.push(`${char.skinTone} skin`);
                  if (char.faceDescription) promptParts.push(char.faceDescription);
                  if (char.hairDescription) promptParts.push(char.hairDescription);
                  if (char.bodyType) promptParts.push(char.bodyType);
                  if (char.defaultOutfit) promptParts.push(`wearing ${char.defaultOutfit}`);
                  if (char.styleNotes) promptParts.push(char.styleNotes);
                  const visualPrompt = promptParts.length > 0 ? `${char.name}: ${promptParts.join(', ')}` : char.name;
                  try {
                    await prisma.character.upsert({
                      where: { bookId_name: { bookId: project.bookId, name: char.name } },
                      update: { visualPrompt },
                      create: {
                        bookId: project.bookId,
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
                    console.error(`[AutoExtract] Failed to create char "${char.name}":`, err);
                  }
                }
                // Reload characters from DB
                bookCharacters = await prisma.character.findMany({ where: { bookId: project.bookId } });
                console.log(`[AutoExtract] Created ${bookCharacters.length} characters: ${bookCharacters.map(c => c.name).join(', ')}`);
                await sendEvent(controller, { step: 'analyze', message: `🎭 Found ${bookCharacters.length} characters: ${bookCharacters.map(c => c.name).join(', ')}`, progress: 9 });
              }
            }
          } catch (err) {
            console.error('[AutoExtract] Character extraction failed:', err);
          }
        }

        if (useCharacterVoices && bookCharacters.length > 0) {
          voiceCast = assignCharacterVoices(bookCharacters, project.voiceStyle);
          console.log(`[VoiceCast] Narrator: ${voiceCast.narratorVoice}, Characters: ${Object.entries(voiceCast.characterVoices).map(([k, v]) => `${k}→${v.voiceId}`).join(', ')}`);
        }

        // Also update the characterPromptSection if we just extracted characters
        const freshCharacters = bookCharacters.filter(c => c.visualPrompt);
        const updatedCharacterPromptSection = freshCharacters.length > 0
          ? `\n\nIMPORTANT CHARACTER CONSISTENCY: The following characters must appear exactly as described whenever they are in a scene:\n${freshCharacters.map(c => `- ${c.visualPrompt}`).join('\n')}`
          : characterPromptSection;

        const characterNamesList = bookCharacters.map(c => c.name).join(', ');
        const dialogueInstructions = useCharacterVoices && bookCharacters.length > 0
          ? `\n\nCRITICAL — WRITE AS A MOVIE SCREENPLAY (NOT A NARRATED STORY):
The narration field MUST be a cinematic screenplay with characters speaking their own lines in FIRST PERSON.

FORMAT EVERY LINE exactly like this (speaker in ALL CAPS, optional emotion in parens, then colon + text):
  NARRATOR: Short action/scene description.
  ${bookCharacters[0]?.name?.toUpperCase() || 'CHARACTER'} (whispering): "I can't believe you're here."
  ${bookCharacters[1]?.name?.toUpperCase() || 'OTHER'} (angry): "Get out of my way!"
  NARRATOR: The door slams shut.

Available characters (use these EXACT names, ALL CAPS): ${characterNamesList}

STRICT RULES — this is a cinematic movie, not an audiobook:
1. CHARACTERS MUST SPEAK FIRST PERSON DIALOGUE. Never narrate their speech (❌ "She said she was tired"). Always: ✅ ${bookCharacters[0]?.name?.toUpperCase() || 'MARY'}: "I'm tired."
2. Each scene where a character appears must have at least 2-3 spoken dialogue lines from that character.
3. Keep NARRATOR lines SHORT (1 sentence max) — only for scene-setting, transitions, or physical action. Do NOT use the narrator for thoughts or descriptions that a character could say.
4. Aim for ~70% character dialogue / ~30% narrator action lines per scene.
5. Add emotional cues in parentheses BEFORE the colon to guide voice performance: (whispering), (angry), (excited), (sad), (scared), (commanding), (sarcastic), (tired), (shouting), (urgent), (surprised). These will drive the TTS voice emotion.
6. Dialogue should feel like real speech — contractions, interruptions, short punchy lines, natural rhythm. Match each character's distinct personality and voice.
7. NEVER use phrases like "character says" or "they say" — always let the ALL-CAPS speaker label do the work.
8. Put quoted dialogue inside "double quotes" after the speaker label.
9. Output should read like a scene from a film script, not like prose narration.`
          : '';

        // Build character appearance guide for the scene analysis prompt
        const characterAppearanceGuide = freshCharacters.length > 0
          ? `\n\nCHARACTER VISUAL REFERENCE (use these EXACT descriptions in EVERY scene where a character appears):
${freshCharacters.map(c => `- ${c.visualPrompt}`).join('\n')}
IMPORTANT: When a character appears in a scene, include their specific visual details (face, hair, clothing, build) from above in the visual description. This ensures visual consistency across all scenes.`
          : '';

        // ── CINEMATIC SHOT TYPE SYSTEM ──
        // Each scene gets a "shotType" that drives both the image composition AND the motion video camera movement.
        const shotTypeGuide = `
CINEMATIC SHOT TYPES — assign ONE to each scene based on its dramatic purpose:
- "wide_establishing" — Wide/aerial shot revealing the full environment. Use for: opening scenes, location transitions, epic moments.
- "medium" — Waist-up framing showing characters interacting. Use for: dialogue, group scenes, casual interactions.
- "close_up" — Tight framing on a face or object. Use for: emotional beats, revelations, intimate moments.
- "over_shoulder" — Camera behind one character looking at another. Use for: confrontations, conversations, tension.
- "tracking" — Camera follows a character as they move. Use for: journeys, chases, characters walking/running.
- "crane" — Camera rises or descends dramatically. Use for: reveals, transitions, moments of awe.
- "handheld" — Slight shake/movement for urgency. Use for: action, panic, chaos, fear.
- "dolly_zoom" — Push in while zooming out (or vice versa). Use for: shock, realization, dread.
- "static" — Locked-off camera, no movement. Use for: quiet reflection, stillness, focused dialogue.
- "rack_focus" — Shift focus between foreground and background. Use for: mystery, discovery, shifting attention.`;

        const analyzePrompt = `You are a cinematic SCREENWRITER adapting a book chapter into a ${targetScenes}-scene short film.

${useCharacterVoices ? 'CRITICAL: This is a MOVIE SCRIPT, not an audiobook. The "narration" field for each scene must be a SCREENPLAY with characters speaking their own lines in first person — NOT prose narration. Characters get distinct voices and emotional performances.' : ''}

VISUAL STYLE: ${aestheticStylePrompt || 'Cinematic, dramatic lighting, rich colors, film-like composition, high production value.'}
${aestheticNegativePrompt ? `AVOID: ${aestheticNegativePrompt}` : ''}

VOICE & TONE: ${styleInstruction}
PACING: ${pacingInstruction}
${shotTypeGuide}

For each of the exactly ${targetScenes} scenes, provide:
1. "title" — Short title (3-5 words)
2. "shotType" — One of the shot types above, chosen to match the dramatic beat
3. "description" — Visual description for image generation (50-80 words). Include: camera angle matching the shotType, lighting mood, specific visual elements, character positions. ${freshCharacters.length > 0 ? 'When characters appear, include their exact physical description from the reference below.' : 'Describe character appearances in specific, repeatable detail.'}
4. "transitionHint" — ONE sentence (15-25 words) describing how this scene ENDS visually: the final framing, where characters are positioned, lighting state, and any motion direction. This creates seamless visual flow into the next scene.
5. "narration" — ${useCharacterVoices ? 'SCREENPLAY-formatted script with SPEAKER labels + character dialogue (see CHARACTER DIALOGUE FORMAT rules below). This should feel like a scene from a movie, not narrated prose.' : 'Narration text to be spoken by a single narrator voice.'}

STORY STRUCTURE — follow a cinematic arc:
- Scenes 1-2: Establishing shots + hook (use wide_establishing or crane)
- Middle scenes: Rising action with varied shots (medium, tracking, over_shoulder)
- Climax scene: Peak tension (close_up, handheld, or dolly_zoom)
- Final scene: Resolution or cliffhanger (wide_establishing, crane, or static)
${continuityInstructions}${characterAppearanceGuide}${dialogueInstructions}

Chapter Text:
${(() => {
  const MAX_CHAPTER_CHARS = 15000;
  const txt = project.chapterText || '';
  if (txt.length <= MAX_CHAPTER_CHARS) return txt;
  // Take beginning + end to preserve arc
  const headChars = Math.floor(MAX_CHAPTER_CHARS * 0.7);
  const tailChars = MAX_CHAPTER_CHARS - headChars;
  return `${txt.substring(0, headChars)}\n\n[... middle of chapter condensed for length ...]\n\n${txt.substring(txt.length - tailChars)}`;
})()}

Respond ONLY with valid JSON array (no markdown, no prose, no code fences):
[{"title": "...", "shotType": "...", "description": "...", "transitionHint": "...", "narration": "..."}]`;

        // Helper: robust JSON extraction from potentially-messy LLM output
        const extractScenesJson = (raw: string): any[] => {
          if (!raw) throw new Error('Empty LLM response content');
          // 1) Strip markdown code fences
          let cleaned = raw
            .replace(/```json\s*/gi, '')
            .replace(/```\s*/g, '')
            .trim();
          // 2) Try direct parse (ideal: pure JSON response)
          try {
            const direct = JSON.parse(cleaned);
            if (Array.isArray(direct)) return direct;
            if (direct && Array.isArray(direct.scenes)) return direct.scenes;
          } catch {}
          // 3) Regex match for a bracketed array — use greedy to capture full array
          const arrMatch = cleaned.match(/\[\s*\{[\s\S]*\}\s*\]/);
          if (arrMatch) {
            try {
              return JSON.parse(arrMatch[0]);
            } catch (e) {
              console.error(`[SceneAnalysis] JSON.parse of bracket match failed. Preview: ${arrMatch[0].substring(0, 400)}...${arrMatch[0].substring(arrMatch[0].length - 200)}`);
            }
          }
          // 4) Fallback: extract each {...} object and wrap into array
          const objMatches = cleaned.match(/\{\s*"title"[\s\S]*?\}(?=\s*[,\]]|\s*$)/g);
          if (objMatches && objMatches.length > 0) {
            const reconstructed = `[${objMatches.join(',')}]`;
            try {
              return JSON.parse(reconstructed);
            } catch (e) {
              console.error('[SceneAnalysis] Reconstructed JSON parse also failed');
            }
          }
          throw new Error('Could not extract valid scenes JSON from LLM response');
        };

        // Scene analysis with auto-retry on transient failures
        const analysisMaxTokens = useCharacterVoices
          ? (targetScenes >= 15 ? 12000 : targetScenes >= 10 ? 9000 : 6500)
          : (targetScenes >= 15 ? 8000 : targetScenes >= 10 ? 6000 : 4000);
        console.log(`[SceneAnalysis] Starting: targetScenes=${targetScenes}, useCharacterVoices=${useCharacterVoices}, maxTokens=${analysisMaxTokens}, promptLen=${analyzePrompt.length}`);
        const scenesArray = await withRetry(async () => {
          const analyzeRes = await fetch(LLM_API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.ABACUSAI_API_KEY}` },
            body: JSON.stringify({ model: 'gpt-4.1-mini', messages: [{ role: 'user', content: analyzePrompt }], max_tokens: analysisMaxTokens }),
          });
          if (!analyzeRes.ok) {
            const errBody = await analyzeRes.text().catch(() => '<unreadable>');
            console.error(`[SceneAnalysis] LLM API error ${analyzeRes.status}: ${errBody.substring(0, 500)}`);
            throw new Error(`LLM API returned ${analyzeRes.status}: ${errBody.substring(0, 200)}`);
          }
          const analyzeData = await analyzeRes.json();
          const rawContent: string = analyzeData?.choices?.[0]?.message?.content ?? '';
          const finishReason: string = analyzeData?.choices?.[0]?.finish_reason ?? 'unknown';
          if (!rawContent) {
            console.error('[SceneAnalysis] Empty content in LLM response:', JSON.stringify(analyzeData).substring(0, 500));
            throw new Error('Empty LLM response content');
          }
          if (finishReason === 'length') {
            console.warn(`[SceneAnalysis] Response truncated (finish_reason=length, tokens=${analysisMaxTokens}). Raw length: ${rawContent.length}`);
          }
          const parsed = extractScenesJson(rawContent);
          if (!Array.isArray(parsed) || parsed.length === 0) {
            console.error(`[SceneAnalysis] Parsed but no scenes. Raw preview: ${rawContent.substring(0, 500)}`);
            throw new Error('No scenes generated (empty array)');
          }
          console.log(`[SceneAnalysis] ✓ Got ${parsed.length} scenes`);
          return parsed;
        }, {
          maxRetries: 2,
          baseDelay: 2000,
          onRetry: (attempt, err) => {
            console.log(`[Retry] Scene analysis attempt ${attempt + 1}: ${err.message}`);
            sendEvent(controller, { step: 'analyze', message: `Retrying scene analysis (attempt ${attempt + 1})...`, progress: 8 });
          },
        });

        // Fire-and-forget scene analysis usage log
        logUsage({
          userId,
          projectId: params.id,
          operationType: 'scene_analysis',
          model: 'gpt-4.1-mini',
          inputTokens: Math.round(project.chapterText?.length || 0 / 4),
          outputTokens: Math.round(JSON.stringify(scenesArray).length / 4),
          metadata: { sceneCount: scenesArray.length },
        }).catch(() => {});

        // Delete old scenes and create new ones (now includes shotType metadata)
        await prisma.scene.deleteMany({ where: { projectId: params.id } });
        // Store shotTypes for motion video prompt mapping
        const sceneShotTypes: string[] = [];
        // Store transition hints for end-frame continuity between scenes
        const sceneTransitionHints: string[] = [];
        const createdScenes = await Promise.all(
          scenesArray.map((s: { title: string; description: string; narration: string; shotType?: string; transitionHint?: string }, i: number) => {
            const shotType = s.shotType || 'medium';
            sceneShotTypes.push(shotType);
            sceneTransitionHints.push(s.transitionHint || '');
            return prisma.scene.create({
              data: {
                projectId: params.id,
                orderIndex: i,
                title: s.title || `Scene ${i + 1}`,
                description: s.description || '',
                narrationText: s.narration || '',
              },
            });
          })
        );
        console.log(`[Continuity] Transition hints: ${sceneTransitionHints.filter(Boolean).length}/${sceneTransitionHints.length} scenes have hints`);

        await sendEvent(controller, { step: 'analyze', message: `Created ${createdScenes.length} scenes`, progress: 15 });

        // ========== MANUS PREMIUM: Dispatch to external Manus AI and return ==========
        if (videoQuality === 'manus_premium') {
          const manusWebhookUrl = process.env.MANUS_WEBHOOK_URL;
          if (manusWebhookUrl) {
            sendEvent(controller, { step: 'images', message: 'Dispatching to Manus AI for premium asset generation...', progress: 20 });
            try {
              const callbackUrl = `${process.env.NEXTAUTH_URL}/api/projects/${params.id}/manus-callback`;
              const manusPayload = {
                projectId: params.id,
                callbackUrl,
                scenes: createdScenes.map((s, idx) => ({
                  sceneId: s.id,
                  orderIndex: idx,
                  description: s.description,
                  narration: s.narrationText,
                })),
                styleEngine: aestheticEngine?.id || 'cinematic-realism',
                stylePrompt: aestheticStylePrompt,
                negativePrompt: aestheticNegativePrompt,
              };
              await fetch(manusWebhookUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(manusPayload),
              });
              await withPrismaRetry(() => prisma.project.update({
                where: { id: params.id },
                data: { status: 'awaiting_manus' },
              }));
              sendEvent(controller, { step: 'complete', message: 'Dispatched to Manus AI — your premium video will be delivered when ready.', progress: 100 });
              controller.close();
              return; // Pipeline pauses — Manus callback will trigger FFmpeg assembly
            } catch (manusErr) {
              console.error('[ManusPremium] Dispatch failed, falling back to standard pipeline:', manusErr);
              sendEvent(controller, { step: 'images', message: 'Manus AI unavailable — generating with standard pipeline...', progress: 16 });
              // Fall through to standard pipeline below
            }
          } else {
            console.log('[ManusPremium] MANUS_WEBHOOK_URL not configured, falling back to standard pipeline');
            sendEvent(controller, { step: 'images', message: 'Manus Premium not yet configured — generating with enhanced pipeline...', progress: 16 });
          }
        }

        // ========== STEP 2: GENERATE IMAGES WITH STYLE ANCHOR ==========
        // Strategy: Generate Scene 1 first, analyze its visual style via vision API,
        // then inject that "style DNA" into all subsequent scene prompts for consistency.
        const totalScenes = createdScenes.length;
        let imagesCompleted = 0;

        /** Generate a single scene image and return the public URL (or null on failure) */
        const safeUserId = userId!; // Already validated above; TypeScript can't narrow inside nested closures
        async function generateSceneImage(
          scene: { id: string; description: string | null },
          i: number,
          extraStylePrompt?: string,
          prevTransitionHint?: string
        ): Promise<string | null> {
          let imagePrompt = `Cinematic, high-quality illustration: ${scene.description || 'A dramatic cinematic moment'}.`;
          if (aestheticStylePrompt) {
            imagePrompt += ` VISUAL STYLE: ${aestheticStylePrompt}.`;
            if (aestheticNegativePrompt) imagePrompt += ` AVOID: ${aestheticNegativePrompt}.`;
          } else {
            imagePrompt += ` Style: dramatic lighting, rich colors, film-like composition.`;
          }
          if (extraStylePrompt) {
            imagePrompt += ` STYLE CONTINUITY — match this exact visual DNA: ${extraStylePrompt}`;
          }
          // End-frame continuity: describe how the PREVIOUS scene ended so this scene picks up seamlessly
          if (prevTransitionHint) {
            imagePrompt += ` SCENE CONTINUITY — the previous scene ended with: ${prevTransitionHint}. This scene should feel like a natural visual continuation.`;
          }
          if (updatedCharacterPromptSection) imagePrompt += updatedCharacterPromptSection;

          try {
            // ── Flux 1.1 Pro path (when REPLICATE_API_TOKEN is configured) ──
            if (useFluxPro) {
              console.log(`[FluxPro] Generating scene ${i} image via Flux 1.1 Pro`);
              const fluxUrl = await withRetry(
                () => generateFluxProImage(imagePrompt, params.id, scene.id),
                { maxRetries: 1, baseDelay: 2000, onRetry: (a, e) => console.log(`[Retry] Flux scene ${i} attempt ${a + 1}: ${e.message}`) },
              );
              await withPrismaRetry(() => prisma.scene.update({ where: { id: scene.id }, data: { imageUrl: fluxUrl } }));
              logUsage({ userId: safeUserId, projectId: params.id, operationType: 'image_generation', model: 'flux-1.1-pro', imageCount: 1, metadata: { sceneIndex: i, quality: 'hd', size: '16:9' } }).catch(() => {});
              return fluxUrl;
            }

            // ── Default Abacus AI (gpt-5.1) path ──
            const imgRes = await withRetry(() => fetch(LLM_API_URL, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.ABACUSAI_API_KEY}` },
              body: JSON.stringify({
                model: 'gpt-5.1',
                modalities: ['image'],
                messages: [{ role: 'user', content: imagePrompt }],
                image_config: { size: '1792x1024', quality: 'hd' },
              }),
            }).then(r => { if (!r.ok) throw new Error(`Image API ${r.status}`); return r; }),
            { maxRetries: 1, baseDelay: 2000, onRetry: (a, e) => console.log(`[Retry] Image scene ${i} attempt ${a + 1}: ${e.message}`) });

            const imgData = await imgRes.json();
            let imageUrl = imgData?.choices?.[0]?.message?.image_urls?.[0] ?? null;
            if (!imageUrl) imageUrl = imgData?.choices?.[0]?.message?.images?.[0]?.image_url?.url ?? null;
            if (imageUrl) {
              if (imageUrl.startsWith('data:')) {
                try {
                  const base64Data = imageUrl.split(',')[1] ?? '';
                  const buffer = Buffer.from(base64Data, 'base64');
                  const { uploadUrl, cloud_storage_path } = await generatePresignedUploadUrl(
                    `scene_${params.id}_${i}.png`, 'image/png', true
                  );
                  await fetch(uploadUrl, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'image/png', 'Content-Disposition': 'attachment' },
                    body: buffer,
                  });
                  imageUrl = await getFileUrl(cloud_storage_path, true);
                } catch (uploadErr) {
                  console.error(`Failed to upload scene ${i} image to S3:`, uploadErr);
                }
              }
              await withPrismaRetry(() => prisma.scene.update({ where: { id: scene.id }, data: { imageUrl } }));
              logUsage({ userId: safeUserId, projectId: params.id, operationType: 'image_generation', model: 'gpt-5.1', imageCount: 1, metadata: { sceneIndex: i, quality: 'hd', size: '1792x1024' } }).catch(() => {});
              return imageUrl;
            }
          } catch (err) {
            console.error(`Image generation error for scene ${i}:`, err);
          }
          return null;
        }

        // ── STYLE ANCHOR: Generate Scene 1 first, then analyze its visual style ──
        let styleAnchorPrompt = '';
        sendEvent(controller, { step: 'images', message: 'Generating anchor image (Scene 1) for visual consistency...', progress: 16 });
        const anchorUrl = await generateSceneImage(createdScenes[0], 0);
        imagesCompleted = 1;
        sendEvent(controller, { step: 'images', message: `Generated image 1/${totalScenes} (style anchor)`, progress: 18 });

        if (anchorUrl) {
          // Analyze the anchor image to extract its visual style DNA
          try {
            const visionRes = await fetch(LLM_API_URL, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.ABACUSAI_API_KEY}` },
              body: JSON.stringify({
                model: 'gpt-4.1-mini',
                messages: [{
                  role: 'user',
                  content: [
                    { type: 'image_url', image_url: { url: anchorUrl } },
                    { type: 'text', text: 'Analyze this image and describe its visual style in ONE concise paragraph (40-60 words). Focus ONLY on: color palette (specific colors), lighting quality (warm/cool, direction, softness), rendering style (painterly/photorealistic/cel-shaded/etc), texture quality, atmosphere/mood. Do NOT describe the scene content or characters. Output ONLY the style description paragraph, nothing else.' },
                  ],
                }],
                max_tokens: 200,
                temperature: 0.2,
              }),
            });
            if (visionRes.ok) {
              const visionData = await visionRes.json();
              styleAnchorPrompt = (visionData?.choices?.[0]?.message?.content ?? '').trim();
              if (styleAnchorPrompt.length > 20) {
                console.log(`[StyleAnchor] Extracted style DNA: "${styleAnchorPrompt.slice(0, 120)}..."`);
                sendEvent(controller, { step: 'images', message: '🎨 Visual style anchor locked — applying to all scenes', progress: 20 });
              } else {
                styleAnchorPrompt = '';
                console.log('[StyleAnchor] Vision response too short, skipping style propagation');
              }
            }
            logUsage({ userId: safeUserId, projectId: params.id, operationType: 'image_generation', model: 'gpt-4.1-mini', metadata: { anchorSceneIndex: 0, styleAnchor: true } }).catch(() => {});
          } catch (err) {
            console.error('[StyleAnchor] Vision analysis failed, continuing without style anchor:', err);
          }
        }

        // ========== STEP 2b: PREPARE AUDIO GENERATION (runs in parallel with images) ==========
        // Voice config setup — needed before audio tasks start
        const voiceMap: Record<string, string> = {
          dramatic: 'en-US-GuyNeural',
          neutral: 'en-US-AriaNeural',
          warm: 'en-US-JennyNeural',
          narrator: 'en-US-GuyNeural',
        };
        let selectedVoice = voiceMap[project.voiceStyle] || 'en-US-GuyNeural';
        if (project.voiceConfig?.voiceName) {
          selectedVoice = project.voiceConfig.voiceName;
          const voiceInfo = getVoiceById(selectedVoice);
          sendEvent(controller, { step: 'audio', message: `Using voice: ${voiceInfo?.name || selectedVoice} (${voiceInfo?.languageName || 'Unknown'})`, progress: 20 });
        }
        if (useCharacterVoices && voiceCast) {
          sendEvent(controller, { step: 'audio', message: `🎭 Character Voices mode — ${Object.keys(voiceCast.characterVoices).length} characters cast`, progress: 20 });
        }

        // Track audio duration per scene index so video assembly can match
        const audioDurations = new Map<number, number>();
        let audioCompleted = 0;

        /** Helper: upload a buffer to S3 and return the public URL. */
        async function uploadAudioBuffer(buffer: Buffer, filename: string): Promise<string> {
          const { uploadUrl, cloud_storage_path } = await generatePresignedUploadUrl(filename, 'audio/mpeg', true);
          const uploadHeaders: Record<string, string> = { 'Content-Type': 'audio/mpeg' };
          const presignedUrl = new URL(uploadUrl);
          const signedHeaders = presignedUrl.searchParams.get('X-Amz-SignedHeaders') || '';
          if (signedHeaders.includes('content-disposition')) {
            uploadHeaders['Content-Disposition'] = 'attachment';
          }
          await fetch(uploadUrl, { method: 'PUT', headers: uploadHeaders, body: buffer });
          return await getFileUrl(cloud_storage_path, true);
        }

        /**
         * Generate multi-voice audio for a scene (character voices mode).
         * 1. Parse narration into dialogue lines (SPEAKER: text)
         * 2. Generate TTS for each line with the character's assigned voice
         * 3. Merge all clips sequentially via FFmpeg concat
         */
        async function generateMultiVoiceAudio(
          sceneNarration: string,
          sceneIndex: number,
          cast: VoiceCast
        ): Promise<{ audioUrl: string; durationSec: number } | null> {
          const dialogueLines = parseDialogueScript(sceneNarration);
          if (dialogueLines.length === 0) return null;

          console.log(`[MultiVoice] Scene ${sceneIndex + 1}: ${dialogueLines.length} dialogue lines`);

          const lineBuffers: Buffer[] = [];
          for (const line of dialogueLines) {
            let voice = cast.narratorVoice;
            if (line.speaker !== 'NARRATOR') {
              const charVoice = cast.characterVoices[line.speaker];
              if (charVoice) {
                voice = charVoice.voiceId;
              } else {
                const upperKeys = Object.keys(cast.characterVoices);
                const match = upperKeys.find(k => k.includes(line.speaker) || line.speaker.includes(k));
                if (match) voice = cast.characterVoices[match].voiceId;
              }
            }
            // Apply emotion cue to TTS rate/pitch for cinematic performance
            const emotionSettings = getEmotionSettings(line.emotion);
            try {
              const buf = await edgeTtsToBuffer(
                line.text,
                voice,
                EDGE_TTS_OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3,
                { rate: emotionSettings.rate, pitch: emotionSettings.pitch, volume: emotionSettings.volume }
              );
              if (buf.length > 0) lineBuffers.push(buf);
            } catch (err) {
              console.error(`[MultiVoice] TTS failed for "${line.speaker}" (emotion: ${line.emotion || 'none'}): ${err}`);
            }
          }

          if (lineBuffers.length === 0) return null;

          if (lineBuffers.length === 1) {
            const audioUrl = await uploadAudioBuffer(lineBuffers[0], `audio_${params.id}_${sceneIndex}_multi.mp3`);
            const durationSec = lineBuffers[0].length / (48000 / 8);
            return { audioUrl, durationSec };
          }

          // Upload each line clip, then merge via FFmpeg concat
          const lineUrls: string[] = [];
          for (let li = 0; li < lineBuffers.length; li++) {
            const url = await uploadAudioBuffer(lineBuffers[li], `audio_${params.id}_${sceneIndex}_line${li}.mp3`);
            lineUrls.push(url);
          }

          const inputFiles: Record<string, string> = {};
          const inputParts: string[] = [];
          for (let li = 0; li < lineUrls.length; li++) {
            const key = `in_${li}`;
            inputFiles[key] = lineUrls[li];
            inputParts.push(`-i {{${key}}}`);
          }
          const silenceFilter = `-f lavfi -t 0.15 -i anullsrc=channel_layout=mono:sample_rate=24000`;
          inputParts.push(silenceFilter);
          const silenceIdx = lineUrls.length;

          const concatParts: string[] = [];
          for (let li = 0; li < lineUrls.length; li++) {
            concatParts.push(`[${li}:a]`);
            if (li < lineUrls.length - 1) concatParts.push(`[${silenceIdx}:a]`);
          }
          const totalStreams = lineUrls.length + (lineUrls.length - 1);
          const filterComplex = `${concatParts.join('')}concat=n=${totalStreams}:v=0:a=1[outa]`;
          const ffmpegCommand = `${inputParts.join(' ')} -filter_complex "${filterComplex}" -map "[outa]" -c:a libmp3lame -b:a 48k -ar 24000 -ac 1 {{out_1}}`;

          try {
            const ffmpegRes = await fetch(FFMPEG_CREATE_URL, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                deployment_token: process.env.ABACUSAI_API_KEY,
                input_files: inputFiles,
                output_files: { out_1: 'merged_audio.mp3' },
                ffmpeg_command: ffmpegCommand,
                max_command_run_seconds: 120,
              }),
            });
            if (!ffmpegRes.ok) {
              console.error(`[MultiVoice] FFmpeg merge failed: ${await ffmpegRes.text().catch(() => 'unknown')}`);
              const audioUrl = await uploadAudioBuffer(lineBuffers[0], `audio_${params.id}_${sceneIndex}_fallback.mp3`);
              const durationSec = lineBuffers.reduce((sum, b) => sum + b.length, 0) / (48000 / 8);
              return { audioUrl, durationSec };
            }
            const ffmpegData = await ffmpegRes.json();
            const requestId = ffmpegData?.request_id;
            if (!requestId) throw new Error('No request_id from FFmpeg');

            for (let attempt = 0; attempt < 60; attempt++) {
              await new Promise(r => setTimeout(r, 2000));
              const statusRes = await fetch(FFMPEG_STATUS_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ request_id: requestId, deployment_token: process.env.ABACUSAI_API_KEY }),
              });
              const statusData = await statusRes.json();
              const status = statusData?.status ?? 'FAILED';
              if (status === 'SUCCESS') {
                const mergedUrl = statusData?.result?.result?.out_1 ?? '';
                if (mergedUrl) {
                  const totalBufSize = lineBuffers.reduce((sum, b) => sum + b.length, 0);
                  const durationSec = totalBufSize / (48000 / 8) + (lineUrls.length - 1) * 0.15;
                  return { audioUrl: mergedUrl, durationSec };
                }
                break;
              } else if (status === 'FAILED') {
                console.error(`[MultiVoice] FFmpeg merge execution failed:`, statusData?.result?.error);
                break;
              }
            }
          } catch (err) {
            console.error(`[MultiVoice] FFmpeg merge error:`, err);
          }

          const audioUrl = await uploadAudioBuffer(lineBuffers[0], `audio_${params.id}_${sceneIndex}_fallback.mp3`);
          const durationSec = lineBuffers.reduce((sum, b) => sum + b.length, 0) / (48000 / 8);
          return { audioUrl, durationSec };
        }

        // ========== STEP 2+3: IMAGES + AUDIO IN PARALLEL ==========
        // Audio only needs narrationText (from step 1), so it can run alongside image generation.
        // This dramatically speeds up the pipeline — typically 30-50% faster overall.
        await sendEvent(controller, { step: 'parallel', message: '⚡ Generating images + audio in parallel for tighter sync...', progress: 21 });
        console.log(`[Pipeline] Starting parallel image+audio generation for ${totalScenes} scenes`);

        // ── IMAGE PIPELINE (remaining scenes after style anchor) ──
        // Each scene gets the transition hint from the PREVIOUS scene for visual continuity
        const remainingScenes = createdScenes.slice(1);
        const imagePromise = (async () => {
          const imageTasks = remainingScenes.map((scene, idx) => async () => {
            const sceneIndex = idx + 1;
            // Pass the previous scene's transition hint for end-frame continuity
            const prevHint = sceneTransitionHints[sceneIndex - 1] || undefined;
            await generateSceneImage(scene, sceneIndex, styleAnchorPrompt || undefined, prevHint);
            imagesCompleted++;
            sendEvent(controller, { step: 'images', message: `Generated image ${imagesCompleted}/${totalScenes}...`, progress: 21 + Math.round((imagesCompleted / totalScenes) * 22) });
          });
          const imageConcurrency = totalScenes >= 12 ? 5 : 3;
          await parallelLimit(imageTasks, imageConcurrency);
          console.log(`[Pipeline] All ${totalScenes} images done${styleAnchorPrompt ? ' (style-matched)' : ''}`);
          sendEvent(controller, { step: 'images', message: `All ${totalScenes} images generated${styleAnchorPrompt ? ' (style-matched)' : ''}`, progress: 45 });
        })();

        // ── AUDIO PIPELINE (all scenes — uses narrationText from createdScenes) ──
        const audioPromise = (async () => {
          const audioTasks = createdScenes.map((scene, i) => async () => {
            if (!scene.narrationText) { audioCompleted++; return; }
            try {
              let audioUrl: string | null = null;
              let audioDurationSec = 0;

              if (useCharacterVoices && voiceCast) {
                const result = await generateMultiVoiceAudio(scene.narrationText, i, voiceCast);
                if (result) {
                  audioUrl = result.audioUrl;
                  audioDurationSec = result.durationSec;
                }
              }

              if (!audioUrl) {
                const buffer = await edgeTtsToBuffer(
                  scene.narrationText,
                  selectedVoice,
                  EDGE_TTS_OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3
                );
                if (buffer.length > 0) {
                  audioUrl = await uploadAudioBuffer(buffer, `audio_${params.id}_${i}.mp3`);
                  audioDurationSec = buffer.length / (48000 / 8);
                }
              }

              if (audioUrl) {
                await withPrismaRetry(() => prisma.scene.update({ where: { id: scene.id }, data: { audioUrl } }));
                audioDurations.set(i, audioDurationSec);
                logUsage({
                  userId: safeUserId, projectId: params.id, operationType: 'tts',
                  model: useCharacterVoices ? 'msedge-tts-multivoice' : 'msedge-tts',
                  audioDuration: audioDurationSec,
                  metadata: { sceneIndex: i, voice: selectedVoice, multiVoice: useCharacterVoices },
                }).catch(() => {});
              }
            } catch (ttsErr) {
              console.error(`TTS generation failed for scene ${i}:`, ttsErr);
              sendEvent(controller, { step: 'audio', message: `Warning: Audio for scene ${i + 1} could not be generated, will use silence`, progress: 21 + Math.round((audioCompleted / totalScenes) * 22) });
            }
            audioCompleted++;
            sendEvent(controller, { step: 'audio', message: `${useCharacterVoices ? '🎭' : '🎙️'} Generated ${useCharacterVoices ? 'character voices' : 'narration'} ${audioCompleted}/${totalScenes}...`, progress: 21 + Math.round((audioCompleted / totalScenes) * 22) });
          });
          const audioConcurrency = useCharacterVoices ? 2 : (totalScenes >= 12 ? 5 : 3);
          await parallelLimit(audioTasks, audioConcurrency);
          console.log(`[Pipeline] All audio done (${audioDurations.size}/${totalScenes} scenes have audio)`);
          sendEvent(controller, { step: 'audio', message: useCharacterVoices ? '🎭 All character voices generated' : '🎙️ All narration generated', progress: 45 });
        })();

        // Wait for BOTH image and audio to finish before proceeding to video assembly
        await Promise.all([imagePromise, audioPromise]);
        await sendEvent(controller, { step: 'parallel', message: '⚡ Images + audio complete — proceeding to video assembly', progress: 65 });
        console.log(`[Pipeline] Parallel phase complete. Audio durations:`, Array.from(audioDurations.entries()).map(([k, v]) => `scene${k}=${v.toFixed(1)}s`).join(', '));

        // ========== STEP 4: ASSEMBLE VIDEO ==========
        await sendEvent(controller, { step: 'video', message: useLuma ? 'Generating AI motion video clips...' : 'Assembling final video...', progress: 76 });

        const finalScenes = await prisma.scene.findMany({ where: { projectId: params.id }, orderBy: { orderIndex: 'asc' } });
        const validScenes = finalScenes.filter((s) => s.imageUrl);

        if (validScenes.length === 0) throw new Error('No valid scenes for video');

        const inputFiles: Record<string, string> = {};
        const pacingDuration: Record<string, number> = { slow: 12, balanced: 8, fast: 5 };
        const defaultDuration = pacingDuration[project.pacing] || 8; // fallback seconds per scene
        const fps = 24;
        const inputParts: string[] = [];
        const filterParts: string[] = [];
        const n = validScenes.length;

        // Calculate per-scene durations: use audio length if available, otherwise pacing default
        // Add 1 second of padding so narration doesn't feel rushed at the end
        const sceneDurations: number[] = [];
        for (let i = 0; i < n; i++) {
          const audioDur = audioDurations.get(i);
          if (audioDur && audioDur > 0) {
            // Use actual audio duration + 1s buffer, but at least the default duration
            sceneDurations.push(Math.max(Math.ceil(audioDur + 1), defaultDuration));
          } else {
            sceneDurations.push(defaultDuration);
          }
        }
        console.log(`[Video Assembly] Per-scene durations:`, sceneDurations, `default=${defaultDuration}s`);

        // Ken Burns effect builder — slower, more cinematic zoom/pan motions
        // Effects alternate zoom-in / zoom-out / pan-L / pan-R / pan-up / diagonal
        // so consecutive scenes always have contrasting motion direction.
        const buildKenBurns = (effectIndex: number, sceneFrames: number) => {
          const effects = [
            // 0: Gentle zoom-in to center
            `zoompan=z='min(zoom+0.0006,1.20)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${sceneFrames}:s=1280x720:fps=${fps}`,
            // 1: Slow zoom-out from tight crop
            `zoompan=z='if(lte(zoom,1.0),1.20,max(1.001,zoom-0.0006))':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${sceneFrames}:s=1280x720:fps=${fps}`,
            // 2: Slow pan left-to-right with very gentle zoom
            `zoompan=z='min(zoom+0.0003,1.10)':x='if(lte(on,1),0,min(x+1.2,iw-iw/zoom))':y='ih/2-(ih/zoom/2)':d=${sceneFrames}:s=1280x720:fps=${fps}`,
            // 3: Slow pan right-to-left with very gentle zoom
            `zoompan=z='min(zoom+0.0003,1.10)':x='if(lte(on,1),iw-iw/zoom,max(x-1.2,0))':y='ih/2-(ih/zoom/2)':d=${sceneFrames}:s=1280x720:fps=${fps}`,
            // 4: Gentle upward drift with subtle zoom-in
            `zoompan=z='min(zoom+0.0005,1.18)':x='iw/2-(iw/zoom/2)':y='if(lte(on,1),ih/3,min(y+0.4,ih/2-ih/zoom/2))':d=${sceneFrames}:s=1280x720:fps=${fps}`,
            // 5: Slow diagonal drift (top-left → center) with zoom
            `zoompan=z='min(zoom+0.0005,1.18)':x='if(lte(on,1),0,min(x+0.8,iw/2-iw/zoom/2))':y='if(lte(on,1),0,min(y+0.5,ih/2-ih/zoom/2))':d=${sceneFrames}:s=1280x720:fps=${fps}`,
          ];
          return effects[effectIndex % effects.length];
        };

        // Collect scenes that have audio
        const scenesWithAudio = validScenes.filter(s => s.audioUrl && !s.audioUrl.startsWith('data:'));
        const hasAnyAudio = scenesWithAudio.length > 0;

        console.log(`[Video Assembly] ${scenesWithAudio.length}/${n} scenes have audio. isPaidUser=${isPaidUser}, useLuma=${useLuma}, videoQuality=${videoQuality}`);

        // ---- AI MOTION VIDEO: Multi-provider fallback (Luma → Kling → Ken Burns) ----
        // Track which scenes got AI motion clips vs fallback to Ken Burns
        const motionClipUrls: (string | null)[] = new Array(n).fill(null);
        const motionClipProviders: (string | null)[] = new Array(n).fill(null);

        if (useLuma) {
          const providers = getAvailableProviders();
          const providerNames = providers.map(p => p.name).join(' → ');
          console.log(`[VideoProvider] Available chain: ${providerNames || 'NONE'} (will use Ken Burns if all fail)`);

          await sendEvent(controller, { step: 'video', message: `Generating AI motion clips for ${n} scenes (${providerNames})...`, progress: 77 });

          // ── SHOT-TYPE-AWARE MOTION PROMPTS ──
          // Each shot type maps to specific camera movement styles that match its cinematic purpose.
          // Multiple variants per type ensure no two consecutive scenes of the same type look identical.
          const shotTypeMotionMap: Record<string, string[]> = {
            wide_establishing: [
              'Sweeping wide-angle establishing shot slowly panning across the full environment with atmospheric haze and volumetric lighting',
              'Slow aerial descending shot revealing the entire scene from above with cinematic depth of field',
              'Majestic wide crane shot gently rising to reveal the landscape with golden hour lighting',
              'Slow lateral dolly across a wide vista with foreground elements creating depth layers',
            ],
            medium: [
              'Smooth medium shot with gentle camera drift to the right, maintaining subject in frame with soft bokeh background',
              'Steady medium framing with subtle push-in, natural breathing movement and warm lighting',
              'Medium two-shot with gentle lateral tracking following character interaction',
              'Smooth orbit around subjects at medium distance with dramatic rim lighting',
            ],
            close_up: [
              'Intimate slow push-in close-up with shallow depth of field and soft bokeh, focusing on facial expression',
              'Static close-up with subtle breathing movement and rack focus on eyes, dramatic side lighting',
              'Gentle close-up drift with micro camera shake for emotional intensity and volumetric light',
              'Slow close-up zoom revealing fine details with anamorphic lens flare',
            ],
            over_shoulder: [
              'Over-the-shoulder perspective with subtle depth shift between foreground silhouette and background subject',
              'Slow over-shoulder push-in creating tension between two subjects with shallow depth of field',
              'Over-shoulder tracking with gentle parallax as characters face each other',
            ],
            tracking: [
              'Smooth tracking shot following the subject with steady forward movement and cinematic depth of field',
              'Dynamic lateral tracking maintaining pace with character movement through the environment',
              'Slow steadicam follow shot with natural subtle movement and atmospheric particles',
              'Forward dolly tracking through the scene with foreground elements passing by',
            ],
            crane: [
              'Cinematic crane shot rising dramatically upward revealing the full scope of the scene',
              'Slow crane descent from high angle down to eye level with sweeping perspective shift',
              'Crane boom moving from ground level up and over, revealing what lies beyond',
              'Gentle crane tilt from sky down to subject with dramatic scale contrast',
            ],
            handheld: [
              'Urgent handheld-style movement with natural shake and quick reframing for visceral intensity',
              'Intimate handheld drift with breathing-like micro movements creating raw immediacy',
              'Dynamic handheld tracking with slight instability conveying chaos and urgency',
            ],
            dolly_zoom: [
              'Dolly zoom creating dramatic perspective shift — camera pushes in while the world stretches around the subject',
              'Reverse dolly zoom — slow pull-back with tightening focal length creating a sense of isolation and dread',
              'Subtle vertigo effect with slow push-in and widening perspective for surreal tension',
            ],
            static: [
              'Locked-off static camera with the scene breathing around a fixed frame, subtle ambient movement only',
              'Perfectly still camera capturing the quiet intensity of the moment with only natural environmental movement',
              'Static wide frame holding space for the scene to unfold naturally, no camera movement',
            ],
            rack_focus: [
              'Rack focus shifting from blurred foreground to sharp background subject revealing hidden details',
              'Slow rack focus from background to foreground with creamy bokeh transition',
              'Split-diopter style focus shift between two planes of action',
            ],
          };

          // Fallback for unknown shotTypes
          const defaultMotion = [
            'Slow cinematic camera push forward with subtle parallax depth',
            'Gentle camera drift with atmospheric particle movement and soft lighting shift',
          ];

          let motionCompleted = 0;
          const motionTasks = validScenes.map((scene, i) => async () => {
            try {
              const sceneDesc = (scene.description || '').slice(0, 120);
              // Get the LLM-assigned shot type for this scene, or default to 'medium'
              const shotType = sceneShotTypes[i] || 'medium';
              const motionVariants = shotTypeMotionMap[shotType] || defaultMotion;
              const motionStyle = motionVariants[i % motionVariants.length];
              const prompt = `${motionStyle}. Scene: ${sceneDesc}`;
              console.log(`[Motion] Scene ${i + 1} shotType=${shotType}: "${motionStyle.slice(0, 60)}..."`);

              console.log(`[Motion] Starting scene ${i + 1}/${n}: "${prompt.slice(0, 80)}..."`);

              const { videoUrl, provider } = await generateMotionVideoWithFallback({
                imageUrl: scene.imageUrl!,
                prompt,
                aspectRatio: '16:9',
                maxWaitMs: 240000, // 4 min per clip
                onProgress: (providerName, state, elapsed) => {
                  if (elapsed % 9000 < 3000) {
                    sendEvent(controller, {
                      step: 'video',
                      message: `AI motion scene ${i + 1} (${providerName}): ${state}... (${Math.round(elapsed / 1000)}s)`,
                      progress: 77 + Math.round((motionCompleted / n) * 10),
                    });
                  }
                },
              });

              motionClipUrls[i] = videoUrl;
              motionClipProviders[i] = provider;
              motionCompleted++;
              console.log(`[Motion] Scene ${i + 1} done via ${provider} (${motionCompleted}/${n})`);

              // Log usage per clip with provider info
              logUsage({
                userId,
                projectId: params.id,
                operationType: 'luma_motion_video',
                model: provider.toLowerCase(),
                metadata: { sceneIndex: i, provider, promptLength: prompt.length },
              }).catch(() => {});

              sendEvent(controller, {
                step: 'video',
                message: `AI motion clip ${motionCompleted}/${n} ready (${provider})`,
                progress: 77 + Math.round((motionCompleted / n) * 10),
              });
            } catch (motionErr) {
              console.error(`[Motion] Scene ${i + 1} — all providers failed, using Ken Burns fallback:`, motionErr);
              motionClipUrls[i] = null; // Fallback to Ken Burns for this scene
              motionCompleted++;
              sendEvent(controller, {
                step: 'video',
                message: `Scene ${i + 1} AI motion failed, using cinematic fallback...`,
                progress: 77 + Math.round((motionCompleted / n) * 10),
              });
            }
          });

          // Run motion generations — higher concurrency for more scenes to keep total time reasonable
          const motionConcurrency = n >= 12 ? 3 : 2;
          await parallelLimit(motionTasks, motionConcurrency);

          const motionSuccessCount = motionClipUrls.filter(Boolean).length;
          console.log(`[Motion] ${motionSuccessCount}/${n} clips generated successfully`);
          await sendEvent(controller, {
            step: 'video',
            message: `${motionSuccessCount}/${n} AI motion clips ready. Assembling final video...`,
            progress: 88,
          });
        }

        // ---- BUILD FFMPEG COMMAND with cinematic crossfade transitions ----
        // For each scene, use either Luma clip (video), Ken Burns (image), or slideshow (image)
        const hasLumaClips = motionClipUrls.some(Boolean);
        // Transition duration between scenes (seconds) — longer = smoother, more cinematic
        const transitionDur = isPaidUser ? 1.5 : 1.0;

        // Per-scene records for multi-pass batching support
        interface SceneRecord {
          inputUrl: string;
          inputFlag: string; // e.g. '-i {{KEY}}' or '-stream_loop N -i {{KEY}}'
          filterBody: string; // filter WITHOUT [idx:v] prefix and [vN] suffix — just the processing chain
          duration: number;
          audioUrl: string | null;
        }
        const sceneRecords: SceneRecord[] = [];

        for (let i = 0; i < n; i++) {
          const lumaUrl = motionClipUrls[i];
          const dur = sceneDurations[i];
          const sceneFrames = dur * fps;

          if (lumaUrl) {
            // AI MOTION: Use the generated video clip — minimize dead time
            const vidKey = `in_${i + 1}`;
            inputFiles[vidKey] = lumaUrl;
            inputParts.push(`-i {{${vidKey}}}`);

            // Determine native clip duration from the provider that generated it
            const providerName = motionClipProviders[i] || 'Luma';
            const nativeClipDur = PROVIDER_CLIP_DURATIONS[providerName] || 9;

            // IMPORTANT: settb=1/${fps} ensures uniform timebase across all clips (motion + Ken Burns)
            // Without this, xfade fails when mixing providers with different native framerates
            if (dur <= nativeClipDur) {
              // Scene fits within the clip — just trim to exact duration
              filterParts.push(
                `[${i}:v]scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720,setsar=1,fps=${fps},trim=0:${dur},setpts=PTS-STARTPTS,settb=1/${fps}[v${i}]`
              );
            } else {
              // Scene is longer than the clip — use tiered approach to fill time naturally
              // Tier 1: Gentle slow-mo (0.7x min) if that's enough
              // Tier 2: Aggressive slow-mo (0.5x min) if gentle isn't enough
              // Tier 3: Forward-reverse loop of the slow-mo clip to fill remaining time (no frozen frames)
              const gentleSlowFactor = Math.max(0.7, nativeClipDur / dur);
              const gentleStretch = nativeClipDur / gentleSlowFactor;

              if (gentleStretch >= dur) {
                // Gentle slow-mo fills the scene
                filterParts.push(
                  `[${i}:v]scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720,setsar=1,fps=${fps},setpts=${(1 / gentleSlowFactor).toFixed(3)}*PTS,trim=0:${dur},setpts=PTS-STARTPTS,settb=1/${fps}[v${i}]`
                );
                console.log(`[Motion] Scene ${i + 1}: ${nativeClipDur}s → ${dur}s (gentle ${gentleSlowFactor.toFixed(2)}x slow-mo)`);
              } else {
                const aggressiveSlowFactor = Math.max(0.5, nativeClipDur / dur);
                const aggressiveStretch = nativeClipDur / aggressiveSlowFactor;

                if (aggressiveStretch >= dur) {
                  // Aggressive slow-mo fills the scene
                  filterParts.push(
                    `[${i}:v]scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720,setsar=1,fps=${fps},setpts=${(1 / aggressiveSlowFactor).toFixed(3)}*PTS,trim=0:${dur},setpts=PTS-STARTPTS,settb=1/${fps}[v${i}]`
                  );
                  console.log(`[Motion] Scene ${i + 1}: ${nativeClipDur}s → ${dur}s (aggressive ${aggressiveSlowFactor.toFixed(2)}x slow-mo)`);
                } else {
                  // Stream-loop: repeat the input clip enough times at 0.5x to cover the scene duration
                  // This avoids the memory-intensive reverse filter that causes FFmpeg API failures
                  const loopsNeeded = Math.ceil(dur / (nativeClipDur * 2)) + 1;
                  // Overwrite the input to add -stream_loop before -i
                  inputParts[inputParts.length - 1] = `-stream_loop ${loopsNeeded} -i {{${vidKey}}}`;
                  filterParts.push(
                    `[${i}:v]scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720,setsar=1,fps=${fps},setpts=2.0*PTS,trim=0:${dur},setpts=PTS-STARTPTS,settb=1/${fps}[v${i}]`
                  );
                  console.log(`[Motion] Scene ${i + 1}: ${nativeClipDur}s → ${dur}s (stream-loop ${loopsNeeded}x at 0.5x, provider=${providerName})`);
                }
              }
            }
          } else if (videoQuality === 'cinematic') {
            // CINEMATIC KEN BURNS (paid users / studio fallback)
            // Use shot type to pick a Ken Burns effect that matches the scene's intent
            const imgKey = `in_${i + 1}`;
            inputFiles[imgKey] = validScenes[i].imageUrl!;
            inputParts.push(`-i {{${imgKey}}}`);
            const shotType = sceneShotTypes[i] || 'medium';
            // Map shot types to Ken Burns effects: 0=zoom-in, 1=zoom-out, 2=pan-L→R, 3=pan-R→L, 4=drift-up, 5=diagonal
            const shotTypeKbMap: Record<string, number> = {
              wide_establishing: 1, // zoom-out: reveals the scope
              medium: 2,            // pan-L→R: follows interaction
              close_up: 0,          // zoom-in: intimacy
              over_shoulder: 3,     // pan-R→L: reverse perspective
              tracking: 2,          // pan-L→R: following movement
              crane: 4,             // drift-up: rising reveal
              handheld: 5,          // diagonal: restless energy
              dolly_zoom: 0,        // zoom-in: tension
              static: 1,            // zoom-out: subtle
              rack_focus: 5,        // diagonal: depth shift
            };
            const kbEffectIdx = shotTypeKbMap[shotType] ?? (i % 6);
            const kbEffect = buildKenBurns(kbEffectIdx, sceneFrames);
            filterParts.push(
              `[${i}:v]scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,${kbEffect},settb=1/${fps}[v${i}]`
            );
          } else {
            // SLIDESHOW: Static images with subtle zoom
            const imgKey = `in_${i + 1}`;
            inputFiles[imgKey] = validScenes[i].imageUrl!;
            inputParts.push(`-loop 1 -t ${dur} -i {{${imgKey}}}`);
            filterParts.push(
              `[${i}:v]scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2,setsar=1,fps=${fps},settb=1/${fps}[v${i}]`
            );
          }

          // Capture per-scene record for multi-pass batching
          const sceneInputKey = `in_${i + 1}`;
          const lastFilterPart = filterParts[filterParts.length - 1];
          // Extract filter body: strip [idx:v] prefix and [vN] suffix
          const filterBodyStr = lastFilterPart.replace(/^\[\d+:v\]/, '').replace(/\[v\d+\]$/, '');
          const sceneAudioUrl = (validScenes[i] as any)?.audioUrl;
          const hasValidAudio = sceneAudioUrl && !sceneAudioUrl.startsWith('data:');
          sceneRecords.push({
            inputUrl: inputFiles[sceneInputKey] || '',
            inputFlag: inputParts[inputParts.length - 1],
            filterBody: filterBodyStr,
            duration: dur,
            audioUrl: hasValidAudio ? sceneAudioUrl : null,
          });
        }

        // Audio inputs appended after video/image inputs
        if (hasAnyAudio) {
          for (let i = 0; i < n; i++) {
            const scene = validScenes[i];
            const dur = sceneDurations[i];
            const hasAudio = scene.audioUrl && !scene.audioUrl.startsWith('data:');
            if (hasAudio) {
              const audKey = `in_a${i + 1}`;
              inputFiles[audKey] = scene.audioUrl!;
              inputParts.push(`-i {{${audKey}}}`);
            } else {
              inputParts.push(`-f lavfi -t ${dur} -i anullsrc=channel_layout=mono:sample_rate=24000`);
            }
          }
        }

        // ---- ASSEMBLE FINAL VIDEO ----
        // Use single-pass for ≤FFMPEG_BATCH_SIZE scenes, multi-pass for larger projects
        // The FFmpeg API has a ~3500 char command length limit

        await sendEvent(controller, { step: 'video', message: 'Final video assembly in progress...', progress: hasLumaClips ? 90 : 80 });

        const sendAssemblyProgress = (msg: string) => {
          sendEvent(controller, { step: 'video', message: msg, progress: hasLumaClips ? 92 : 82 });
        };

        let videoUrl = '';

        if (n <= FFMPEG_BATCH_SIZE) {
          // ── SINGLE-PASS: fits in one FFmpeg command ──
          console.log(`[FFmpeg] Single-pass assembly for ${n} scenes`);

          const xfadeResult = buildXfadeChain(sceneDurations, transitionDur);
          const postFilter = n > 1 ? buildCinematicPostFilter('[outv]', '[outv_graded]') : '';
          const finalVideoLabel = n > 1 ? '[outv_graded]' : '[v0]';

          let filterComplex = filterParts.join('; ');
          if (xfadeResult.filterChain) filterComplex += '; ' + xfadeResult.filterChain;
          if (postFilter) filterComplex += '; ' + postFilter;

          let mapArgs = `-map "${finalVideoLabel}" -c:v libx264`;
          if (hasAnyAudio) {
            const fadeInDur = Math.min(0.8, transitionDur);
            const fadeOutDur = Math.min(1.0, transitionDur * 1.2);
            const audioFilters = Array.from({ length: n }, (_, i) => {
              const dur = sceneDurations[i];
              const fadeOutStart = Math.max(dur - fadeOutDur, 0.5);
              return `[${n + i}:a]apad=whole_dur=${dur},atrim=0:${dur},afade=t=in:st=0:d=${fadeInDur.toFixed(2)},afade=t=out:st=${fadeOutStart.toFixed(2)}:d=${fadeOutDur.toFixed(2)}[a${i}]`;
            }).join('; ');

            let audioChain: string;
            if (n === 1) {
              audioChain = audioFilters + '; [a0]anull[outa]';
            } else {
              const safeTd = Math.min(transitionDur, Math.min(...sceneDurations) * 0.4);
              const crossfadeParts: string[] = [];
              let prevLabel = '[a0]';
              for (let k = 0; k < n - 1; k++) {
                const outLabel = k < n - 2 ? `[axf${k}]` : '[outa]';
                crossfadeParts.push(`${prevLabel}[a${k + 1}]acrossfade=d=${safeTd.toFixed(2)}:c1=tri:c2=tri${outLabel}`);
                prevLabel = outLabel;
              }
              audioChain = audioFilters + '; ' + crossfadeParts.join('; ');
            }
            filterComplex += '; ' + audioChain;
            mapArgs = `-map "${finalVideoLabel}" -map "[outa]" -c:v libx264 -c:a aac -b:a 192k -shortest`;
          }

          const ffmpegCommand = `${inputParts.join(' ')} -filter_complex "${filterComplex}" ${mapArgs} -pix_fmt yuv420p -r 24 -preset medium -crf 20 -movflags +faststart {{out_1}}`;
          console.log(`[FFmpeg] Command length: ${ffmpegCommand.length} chars, inputs: ${Object.keys(inputFiles).length}`);

          const result = await withRetry(async () => {
            return runFfmpegRequest(inputFiles, { out_1: 'video.mp4' }, ffmpegCommand, n >= 10 ? 900 : 600, sendAssemblyProgress);
          }, { maxRetries: 2, baseDelay: 3000, onRetry: (attempt, err) => {
            console.log(`[Retry] FFmpeg assembly attempt ${attempt + 1}: ${err.message}`);
            sendAssemblyProgress(`Retrying video assembly (attempt ${attempt + 1})...`);
          }});
          videoUrl = result.out_1 || '';
        } else {
          // ── MULTI-PASS BATCHED ASSEMBLY (>FFMPEG_BATCH_SIZE scenes) ──
          // Pass 1: Video batches (Ken Burns/motion + xfade per batch)
          // Pass 2: Concatenate batches with crossfade + color grading
          // Pass 3: Merge all audio clips sequentially
          // Pass 4: Mux video + audio → final MP4
          console.log(`[FFmpeg] Multi-pass batched assembly for ${n} scenes (batch size ${FFMPEG_BATCH_SIZE})`);

          // ── PASS 1: Build video-only batches ──
          const totalBatches = Math.ceil(n / FFMPEG_BATCH_SIZE);
          sendAssemblyProgress(`Building cinematic video in ${totalBatches} batches...`);
          const batchVideoUrls: string[] = [];
          const batchDurations: number[] = [];

          for (let bStart = 0; bStart < n; bStart += FFMPEG_BATCH_SIZE) {
            const bEnd = Math.min(bStart + FFMPEG_BATCH_SIZE, n);
            const bN = bEnd - bStart;
            const batchIdx = Math.floor(bStart / FFMPEG_BATCH_SIZE) + 1;

            sendAssemblyProgress(`Rendering video batch ${batchIdx}/${totalBatches}...`);

            const bInputFiles: Record<string, string> = {};
            const bInputParts: string[] = [];
            const bFilterParts: string[] = [];
            const bDurs: number[] = [];

            for (let i = 0; i < bN; i++) {
              const rec = sceneRecords[bStart + i];
              const key = `in_${i}`;
              bInputFiles[key] = rec.inputUrl;
              // Rebuild input flag with batch-local key
              const origFlag = rec.inputFlag;
              const origKeyMatch = origFlag.match(/\{\{(in_\d+)\}\}/);
              const bFlag = origKeyMatch ? origFlag.replace(`{{${origKeyMatch[1]}}}`, `{{${key}}}`) : `-i {{${key}}}`;
              bInputParts.push(bFlag);
              bFilterParts.push(`[${i}:v]${rec.filterBody}[v${i}]`);
              bDurs.push(rec.duration);
            }

            // Build xfade for this batch
            let bVideoFilter: string;
            let bFinalLabel: string;
            if (bN > 1) {
              const safeTd = Math.min(transitionDur, Math.min(...bDurs) * 0.4);
              const xParts: string[] = [];
              let prev = '[v0]';
              for (let k = 0; k < bN - 1; k++) {
                let offset = 0;
                for (let j = 0; j <= k; j++) offset += bDurs[j];
                offset -= (k + 1) * safeTd;
                offset = Math.max(0.5, offset);
                const tr = CINEMATIC_TRANSITIONS[(bStart + k) % CINEMATIC_TRANSITIONS.length];
                const next = k < bN - 2 ? `[xf${k}]` : '[outv]';
                xParts.push(`${prev}[v${k + 1}]xfade=transition=${tr.ffmpegName}:duration=${safeTd.toFixed(2)}:offset=${offset.toFixed(2)}${next}`);
                prev = next;
              }
              bVideoFilter = bFilterParts.join('; ') + '; ' + xParts.join('; ');
              bFinalLabel = '[outv]';
            } else {
              bVideoFilter = bFilterParts[0];
              bFinalLabel = '[v0]';
            }

            const bCmd = `${bInputParts.join(' ')} -filter_complex "${bVideoFilter}" -map "${bFinalLabel}" -c:v libx264 -pix_fmt yuv420p -r ${fps} -preset medium -crf 20 -movflags +faststart {{out_1}}`;
            console.log(`[FFmpeg] Batch ${batchIdx}: ${bCmd.length} chars, ${bN} scenes`);

            const bResult = await runFfmpegRequest(bInputFiles, { out_1: `batch_${batchIdx}.mp4` }, bCmd, 600);
            const bUrl = bResult.out_1;
            if (!bUrl) throw new Error(`Video batch ${batchIdx} failed`);
            batchVideoUrls.push(bUrl);

            const safeTd2 = bN > 1 ? Math.min(transitionDur, Math.min(...bDurs) * 0.4) : 0;
            batchDurations.push(bDurs.reduce((a, b) => a + b, 0) - (bN - 1) * safeTd2);
          }

          // ── PASS 2: Concatenate batches ──
          let videoOnlyUrl: string;
          if (batchVideoUrls.length === 1) {
            videoOnlyUrl = batchVideoUrls[0];
          } else {
            sendAssemblyProgress('Joining video segments with transitions...');
            const cInputFiles: Record<string, string> = {};
            const cInputParts: string[] = [];
            for (let i = 0; i < batchVideoUrls.length; i++) {
              cInputFiles[`in_${i}`] = batchVideoUrls[i];
              cInputParts.push(`-i {{in_${i}}}`);
            }
            const bN2 = batchVideoUrls.length;
            const cFilterArr: string[] = [];
            for (let i = 0; i < bN2; i++) cFilterArr.push(`[${i}:v]settb=1/${fps}[v${i}]`);
            let prev2 = '[v0]';
            for (let k = 0; k < bN2 - 1; k++) {
              let offset = 0;
              for (let j = 0; j <= k; j++) offset += batchDurations[j];
              offset -= (k + 1) * 1.0;
              offset = Math.max(0.5, offset);
              const next = k < bN2 - 2 ? `[xf${k}]` : '[outv]';
              cFilterArr.push(`${prev2}[v${k + 1}]xfade=transition=fadeblack:duration=1.00:offset=${offset.toFixed(2)}${next}`);
              prev2 = next;
            }
            const postParts = buildCinematicPostFilter('[outv]', '[final]');
            const cFilter = cFilterArr.join('; ') + '; ' + postParts;
            const cCmd = `${cInputParts.join(' ')} -filter_complex "${cFilter}" -map "[final]" -c:v libx264 -pix_fmt yuv420p -r ${fps} -preset medium -crf 20 -movflags +faststart {{out_1}}`;
            console.log(`[FFmpeg] Concat batches: ${cCmd.length} chars`);
            const cResult = await runFfmpegRequest(cInputFiles, { out_1: 'video_only.mp4' }, cCmd, 300, sendAssemblyProgress);
            videoOnlyUrl = cResult.out_1;
            if (!videoOnlyUrl) throw new Error('Video batch concatenation failed');
          }

          // ── PASS 3: Merge all audio clips ──
          const validAudioUrls = sceneRecords.map(r => r.audioUrl).filter((u): u is string => !!u);
          let narrationUrl: string | null = null;
          if (validAudioUrls.length > 0) {
            sendAssemblyProgress('Merging narration audio...');
            const aInputFiles: Record<string, string> = {};
            const aInputParts: string[] = [];
            for (let i = 0; i < validAudioUrls.length; i++) {
              const key = `in_${i}`;
              aInputFiles[key] = validAudioUrls[i];
              aInputParts.push(`-i {{${key}}}`);
            }
            const aN = validAudioUrls.length;
            const concatLabels = aInputParts.map((_, i) => `[${i}:a]`).join('');
            const aCmd = `${aInputParts.join(' ')} -filter_complex "${concatLabels}concat=n=${aN}:v=0:a=1[outa]" -map "[outa]" -c:a aac -b:a 192k -ar 24000 {{out_1}}`;
            console.log(`[FFmpeg] Audio merge: ${aCmd.length} chars, ${aN} clips`);
            const aResult = await runFfmpegRequest(aInputFiles, { out_1: 'narration.m4a' }, aCmd, 120);
            narrationUrl = aResult.out_1 || null;
          }

          // ── PASS 4: Mux video + audio ──
          if (narrationUrl) {
            sendAssemblyProgress('Combining video and audio...');
            const fResult = await runFfmpegRequest(
              { in_video: videoOnlyUrl, in_audio: narrationUrl },
              { out_1: 'final.mp4' },
              `-i {{in_video}} -i {{in_audio}} -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart {{out_1}}`,
              120
            );
            videoUrl = fResult.out_1 || '';
          } else {
            videoUrl = videoOnlyUrl;
          }
        }

        if (!videoUrl) throw new Error('Video assembly timed out');

        // Preserve old video URL in history before overwriting
        const oldUrls: string[] = project.previousVideoUrls
          ? JSON.parse(project.previousVideoUrls)
          : [];
        if (project.videoUrl) {
          oldUrls.push(project.videoUrl);
        }
        // Update project
        const thumbUrl = validScenes[0]?.imageUrl || '';
        await withPrismaRetry(() => prisma.project.update({
          where: { id: params.id },
          data: {
            status: 'completed',
            videoUrl,
            thumbnailUrl: thumbUrl,
            previousVideoUrls: oldUrls.length > 0 ? JSON.stringify(oldUrls) : null,
          },
        }));

        // Fire-and-forget video assembly usage log
        const lumaSuccessCount = motionClipUrls.filter(Boolean).length;
        logUsage({
          userId,
          projectId: params.id,
          operationType: 'video_assembly',
          model: hasLumaClips ? 'luma+ffmpeg' : 'ffmpeg-api',
          metadata: { sceneCount: validScenes.length, quality: videoQuality, hasAudio: scenesWithAudio.length > 0, lumaClips: lumaSuccessCount },
        }).catch(() => {});

        // If the book doesn't have a master video yet, set this as the master
        if (project.bookId) {
          const book = await prisma.book.findUnique({ where: { id: project.bookId }, select: { masterVideoUrl: true } });
          if (book && !book.masterVideoUrl) {
            await prisma.book.update({
              where: { id: project.bookId },
              data: { masterVideoUrl: videoUrl, masterThumbnailUrl: thumbUrl },
            });
          }
        }

        await sendEvent(controller, { step: 'complete', message: 'Video generated successfully!', progress: 100, status: 'completed', videoUrl });
        // Send notification (fire and forget)
        import('@/lib/notifications').then(({ notifyUserProjectComplete }) => {
          notifyUserProjectComplete({ userId, projectTitle: project.title, videoUrl }).catch(() => {});
        });
      } catch (err: unknown) {
        const errorMsg = err instanceof Error ? err.message : 'An error occurred';
        // Get current retry count
        const currentProject = await prisma.project.findUnique({ where: { id: params.id }, select: { retryCount: true } });
        const retryCount = currentProject?.retryCount ?? 0;

        if (retryCount < MAX_AUTO_RETRIES) {
          // Signal the client to auto-retry — the frontend will call generate again
          console.log(`[AutoRetry] Project ${params.id} failed (attempt ${retryCount + 1}/${MAX_AUTO_RETRIES + 1}): ${errorMsg}. Signaling auto-retry...`);
          await withPrismaRetry(() => prisma.project.update({ where: { id: params.id }, data: { status: 'draft', retryCount: retryCount + 1, errorMessage: `Auto-retry ${retryCount + 1}: ${errorMsg}` } }));
          await sendEvent(controller, { step: 'retry', message: `Generation failed, auto-retrying (attempt ${retryCount + 2})...`, status: 'retrying', retryCount: retryCount + 1 });
        } else {
          // Max retries exhausted — final failure
          console.log(`[AutoRetry] Project ${params.id} failed after ${retryCount + 1} attempts: ${errorMsg}`);
          await withPrismaRetry(() => prisma.project.update({ where: { id: params.id }, data: { status: 'failed', errorMessage: errorMsg } }));
          await sendEvent(controller, { step: 'error', message: errorMsg, status: 'error', retriesExhausted: true });
        }
      } finally {
        stopKeepalive();
        safeClose(controller);
      }
    },
  });

  return new Response(stream, {
    headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' },
  });
}
