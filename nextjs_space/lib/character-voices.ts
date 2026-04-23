/**
 * Character Voice Mapping System
 * Maps book characters to distinct Edge TTS voices for multi-voice screenplay narration.
 *
 * Each voice in the pool is tagged with a "personality" so we can match character
 * traits (deep/soft/energetic/warm/commanding/youthful) to a fitting voice — giving
 * every scene a true cinematic cast with distinct vocal identities.
 */

import { VOICE_LIBRARY, Voice } from './voices';

/** Personality tags we use to match characters → voices. */
type VoicePersonality =
  | 'deep'          // Authoritative, low, resonant — leaders, villains, elders
  | 'commanding'    // Strong, confident — heroes, kings, generals
  | 'warm'          // Friendly, inviting — mentors, mothers, allies
  | 'soft'          // Gentle, quiet — shy, caring, innocent characters
  | 'energetic'     // Upbeat, animated — sidekicks, children, comedic relief
  | 'youthful'      // Young, bright — children, teens
  | 'sultry'        // Smooth, mysterious — seductresses, sophisticated
  | 'gruff'         // Rough, worn — rogues, warriors, old sailors
  | 'refined'       // Aristocratic, polished — nobles, diplomats
  | 'neutral';      // Default / fallback — ordinary everyday characters

interface VoiceWithPersonality {
  voiceId: string;
  personalities: VoicePersonality[];
}

/** English character voice pool with personality tags. */
const CHARACTER_VOICE_POOL: { male: VoiceWithPersonality[]; female: VoiceWithPersonality[] } = {
  male: [
    { voiceId: 'en-US-ChristopherNeural', personalities: ['deep', 'commanding', 'refined'] },
    { voiceId: 'en-US-GuyNeural',         personalities: ['commanding', 'deep'] },
    { voiceId: 'en-US-EricNeural',        personalities: ['warm', 'neutral'] },
    { voiceId: 'en-US-DavisNeural',       personalities: ['deep', 'gruff', 'commanding'] },
    { voiceId: 'en-US-TonyNeural',        personalities: ['energetic', 'neutral'] },
    { voiceId: 'en-US-JasonNeural',       personalities: ['warm', 'soft'] },
    { voiceId: 'en-US-RogerNeural',       personalities: ['refined', 'commanding'] },
    { voiceId: 'en-GB-RyanNeural',        personalities: ['refined', 'neutral'] },
    { voiceId: 'en-GB-ThomasNeural',      personalities: ['refined', 'warm'] },
    { voiceId: 'en-AU-WilliamNeural',     personalities: ['gruff', 'commanding'] },
    { voiceId: 'en-US-AndrewNeural',      personalities: ['warm', 'neutral'] },
    { voiceId: 'en-US-BrianNeural',       personalities: ['deep', 'refined'] },
  ],
  female: [
    { voiceId: 'en-US-JennyNeural',       personalities: ['warm', 'neutral'] },
    { voiceId: 'en-US-AriaNeural',        personalities: ['neutral', 'refined'] },
    { voiceId: 'en-US-MichelleNeural',    personalities: ['energetic', 'warm'] },
    { voiceId: 'en-US-SaraNeural',        personalities: ['soft', 'warm'] },
    { voiceId: 'en-US-AnaNeural',         personalities: ['youthful', 'energetic'] },
    { voiceId: 'en-US-NancyNeural',       personalities: ['commanding', 'refined'] },
    { voiceId: 'en-US-EmmaNeural',        personalities: ['warm', 'energetic'] },
    { voiceId: 'en-US-AmberNeural',       personalities: ['warm', 'soft'] },
    { voiceId: 'en-US-AshleyNeural',      personalities: ['soft', 'youthful'] },
    { voiceId: 'en-GB-SoniaNeural',       personalities: ['refined', 'commanding'] },
    { voiceId: 'en-GB-LibbyNeural',       personalities: ['refined', 'warm'] },
    { voiceId: 'en-AU-NatashaNeural',     personalities: ['energetic', 'neutral'] },
    { voiceId: 'en-US-CoraNeural',        personalities: ['sultry', 'refined'] },
  ],
};

/** Narrator voices — used for scene description / action lines. Distinct from characters. */
const NARRATOR_VOICES: Record<string, string> = {
  dramatic: 'en-US-GuyNeural',
  neutral:  'en-US-AriaNeural',
  warm:     'en-US-JennyNeural',
};

export interface CharacterVoiceAssignment {
  characterName: string;
  voiceId: string;
  voiceName: string;
  gender: 'male' | 'female';
  personality: VoicePersonality;
}

export interface VoiceCast {
  narratorVoice: string;
  characterVoices: Record<string, CharacterVoiceAssignment>; // keyed by character name (uppercase)
}

/** Guess character gender from their attributes. */
function guessGender(character: {
  name: string;
  faceDescription?: string | null;
  bodyType?: string | null;
  styleNotes?: string | null;
  age?: string | null;
}): 'male' | 'female' {
  const text = [
    character.faceDescription,
    character.bodyType,
    character.styleNotes,
    character.age,
    character.name,
  ].filter(Boolean).join(' ').toLowerCase();

  const femaleSignals = /\b(she|her|hers|woman|girl|lady|female|feminine|queen|princess|mother|sister|daughter|wife|miss|mrs|madam|sorceress|witch|priestess|heroine|empress|duchess|countess|nun|maid|waitress|bride|granddaughter|niece|aunt|grandma|grandmother)\b/;
  const maleSignals = /\b(he|him|his|man|boy|gentleman|male|masculine|king|prince|father|brother|son|husband|sir|mr|wizard|warlock|priest|hero|emperor|duke|count|lord|monk|knight|soldier|captain|grandson|nephew|uncle|grandpa|grandfather)\b/;

  const femaleScore = (text.match(femaleSignals) || []).length;
  const maleScore = (text.match(maleSignals) || []).length;

  if (femaleScore > maleScore) return 'female';
  if (maleScore > femaleScore) return 'male';
  // Default based on common name endings
  if (/a$|ia$|elle$|ette$|ine$|ina$|elly$|enny$|anna$/.test(character.name.toLowerCase())) return 'female';
  return 'male';
}

/** Guess the personality of a character from their attributes — used for voice matching. */
function guessPersonality(character: {
  name: string;
  faceDescription?: string | null;
  bodyType?: string | null;
  styleNotes?: string | null;
  age?: string | null;
}): VoicePersonality {
  const text = [
    character.age,
    character.bodyType,
    character.faceDescription,
    character.styleNotes,
    character.name,
  ].filter(Boolean).join(' ').toLowerCase();

  // Keyword-based scoring — whoever matches the most keywords wins.
  const scores: Record<VoicePersonality, number> = {
    deep: 0, commanding: 0, warm: 0, soft: 0, energetic: 0, youthful: 0,
    sultry: 0, gruff: 0, refined: 0, neutral: 0,
  };

  const keywords: Record<VoicePersonality, RegExp> = {
    deep:       /\b(villain|evil|dark|ancient|elder|giant|large|huge|menacing|deep voice|imposing|lord|tall|bass)\b/,
    commanding: /\b(king|queen|captain|general|warrior|hero|heroine|leader|commander|strong|confident|bold|powerful|brave)\b/,
    warm:       /\b(kind|warm|gentle|motherly|fatherly|mentor|caring|friend|ally|supportive|nurturing|grandma|grandpa|grandmother|grandfather)\b/,
    soft:       /\b(shy|quiet|timid|gentle|soft-spoken|meek|frail|delicate|young woman|young man|innocent)\b/,
    energetic:  /\b(energetic|excited|enthusiastic|bubbly|cheerful|lively|upbeat|hyperactive|funny|comedic|playful|spirited|jester)\b/,
    youthful:   /\b(child|kid|young|teen|teenage|boy|girl|youth|small|little|youngling)\b/,
    sultry:     /\b(seductress|seductive|mysterious|smooth|alluring|femme fatale|charming|enchantress|temptress)\b/,
    gruff:      /\b(rough|rugged|weathered|old sailor|warrior|rogue|pirate|outlaw|hard-boiled|grizzled|scarred|mercenary)\b/,
    refined:    /\b(noble|aristocrat|duchess|count|countess|duke|elegant|sophisticated|polished|scholar|royal|monarch|lady|prince|princess|queen|king)\b/,
    neutral:    /\b/, // fallback
  };

  for (const [personality, re] of Object.entries(keywords) as Array<[VoicePersonality, RegExp]>) {
    const matches = (text.match(re) || []).length;
    scores[personality] = matches;
  }

  let best: VoicePersonality = 'neutral';
  let bestScore = 0;
  for (const [personality, score] of Object.entries(scores) as Array<[VoicePersonality, number]>) {
    if (score > bestScore) {
      bestScore = score;
      best = personality;
    }
  }
  return best;
}

/**
 * Assign distinct personality-matched voices to characters from a book.
 * Each character gets a unique voice that differs from the narrator and other characters.
 */
export function assignCharacterVoices(
  characters: Array<{ name: string; faceDescription?: string | null; bodyType?: string | null; styleNotes?: string | null; age?: string | null }>,
  voiceStyle: string = 'dramatic'
): VoiceCast {
  const narratorVoice = NARRATOR_VOICES[voiceStyle] || NARRATOR_VOICES.dramatic;

  const usedVoices = new Set<string>([narratorVoice]);
  const characterVoices: Record<string, CharacterVoiceAssignment> = {};

  for (const char of characters) {
    const gender = guessGender(char);
    const personality = guessPersonality(char);
    const pool = gender === 'female' ? CHARACTER_VOICE_POOL.female : CHARACTER_VOICE_POOL.male;

    // 1st pass: look for an unused voice that explicitly matches the personality
    let voiceId: string | null = null;
    for (const v of pool) {
      if (!usedVoices.has(v.voiceId) && v.personalities.includes(personality)) {
        voiceId = v.voiceId;
        break;
      }
    }

    // 2nd pass: any unused voice in the preferred gender pool
    if (!voiceId) {
      for (const v of pool) {
        if (!usedVoices.has(v.voiceId)) {
          voiceId = v.voiceId;
          break;
        }
      }
    }

    // 3rd pass: cross-gender fallback (any unused voice)
    if (!voiceId) {
      const crossPool = gender === 'female' ? CHARACTER_VOICE_POOL.male : CHARACTER_VOICE_POOL.female;
      for (const v of crossPool) {
        if (!usedVoices.has(v.voiceId)) {
          voiceId = v.voiceId;
          break;
        }
      }
    }

    // Absolute fallback: reuse first voice in pool
    if (!voiceId) voiceId = pool[0].voiceId;

    usedVoices.add(voiceId);
    const voiceInfo = VOICE_LIBRARY.find(v => v.voiceId === voiceId);
    characterVoices[char.name.toUpperCase()] = {
      characterName: char.name,
      voiceId,
      voiceName: voiceInfo?.name || voiceId,
      gender,
      personality,
    };
  }

  return { narratorVoice, characterVoices };
}

/**
 * A single screenplay line — speaker + optional parenthetical emotional cue + dialogue/action.
 * Example formats we parse:
 *   NARRATOR: The door creaked open slowly.
 *   MARY: "I'm sorry."
 *   MARY (whispering): "I'm sorry."
 *   MARY (angry, shouting): "Get out!"
 */
export interface DialogueLine {
  speaker: string;    // "NARRATOR" or character name (uppercase)
  text: string;       // The spoken text (no emotional cues)
  emotion?: string;   // Optional emotional cue (e.g. "whispering", "angry")
}

/**
 * Parse a screenplay-formatted script into individual dialogue/action lines.
 * Handles formats like:
 *   SPEAKER: text
 *   SPEAKER (emotion): text
 *   SPEAKER (emotion1, emotion2): text
 */
export function parseDialogueScript(script: string): DialogueLine[] {
  const lines: DialogueLine[] = [];
  // Speaker names: ALL CAPS, can have spaces/underscores (e.g. "OLD MAN")
  // Emotion cue (optional): parenthetical before the colon
  const linePattern = /^([A-Z][A-Z\s_]{0,30}?)\s*(?:\(([^)]+)\))?\s*:\s*(.+)$/gm;
  let match;
  while ((match = linePattern.exec(script)) !== null) {
    const speaker = match[1].trim();
    const emotion = match[2]?.trim();
    // Strip surrounding quotes and any stage direction parentheticals inside the text
    let text = match[3].trim().replace(/^[""']|[""']$/g, '').trim();
    // Also strip any mid-line parentheticals (stage directions) from the spoken text
    text = text.replace(/\([^)]*\)/g, '').replace(/\s{2,}/g, ' ').trim();
    if (text.length > 0) {
      lines.push({ speaker, text, emotion });
    }
  }

  // If parsing failed (no structured lines), treat the whole thing as narration
  if (lines.length === 0 && script.trim().length > 0) {
    lines.push({ speaker: 'NARRATOR', text: script.trim() });
  }

  return lines;
}

/**
 * Map an emotion cue to edge-tts rate/pitch adjustments.
 * edge-tts doesn't support SSML express-as styles reliably, so we simulate
 * emotion by adjusting pace (rate) and pitch slightly.
 */
export interface EmotionAudioSettings {
  rate: string;   // e.g. '+15%', '-10%'
  pitch: string;  // e.g. '+2Hz', '-3Hz'
  volume: string; // e.g. '+0%'
}

export function getEmotionSettings(emotion?: string): EmotionAudioSettings {
  if (!emotion) return { rate: '+0%', pitch: '+0Hz', volume: '+0%' };
  const e = emotion.toLowerCase();

  // Whisper / soft / quiet
  if (/whisper|soft|quiet|gentle|hushed|murmur/.test(e)) {
    return { rate: '-12%', pitch: '-4Hz', volume: '-20%' };
  }
  // Angry / shouting / yelling
  if (/angry|rage|furious|shout|yell|scream|bellow|roar/.test(e)) {
    return { rate: '+18%', pitch: '+6Hz', volume: '+10%' };
  }
  // Excited / joyful / cheerful
  if (/excited|joy|happy|cheer|laugh|delight|ecstatic|giddy/.test(e)) {
    return { rate: '+12%', pitch: '+4Hz', volume: '+5%' };
  }
  // Sad / crying / mournful
  if (/sad|cry|sob|mourn|grief|sorrow|tearful|weeping/.test(e)) {
    return { rate: '-15%', pitch: '-3Hz', volume: '-10%' };
  }
  // Fearful / scared / nervous
  if (/fear|scared|afraid|nervous|anxious|trembl|panic/.test(e)) {
    return { rate: '+10%', pitch: '+3Hz', volume: '-5%' };
  }
  // Serious / stern / commanding
  if (/serious|stern|command|firm|determin|resolved/.test(e)) {
    return { rate: '-5%', pitch: '-2Hz', volume: '+5%' };
  }
  // Sarcastic / mocking
  if (/sarcast|mock|smug|dry|ironic|sardonic|teas/.test(e)) {
    return { rate: '-5%', pitch: '+1Hz', volume: '+0%' };
  }
  // Surprised / shocked
  if (/surpris|shock|astonish|amazed|stunned|aghast/.test(e)) {
    return { rate: '+15%', pitch: '+5Hz', volume: '+5%' };
  }
  // Seductive / sultry / flirty
  if (/seduc|sultry|flirt|sensual|alluring/.test(e)) {
    return { rate: '-10%', pitch: '-2Hz', volume: '-5%' };
  }
  // Tired / exhausted / weary
  if (/tired|exhaust|weary|sleepy|drowsy|fatigu/.test(e)) {
    return { rate: '-18%', pitch: '-4Hz', volume: '-10%' };
  }
  // Urgent / rushed / worried
  if (/urgent|rush|hurri|worri|frantic|desper/.test(e)) {
    return { rate: '+15%', pitch: '+2Hz', volume: '+0%' };
  }
  // Default: slight expressiveness for any cue
  return { rate: '+0%', pitch: '+0Hz', volume: '+0%' };
}
