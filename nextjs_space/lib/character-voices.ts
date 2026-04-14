/**
 * Character Voice Mapping System
 * Maps book characters to distinct Edge TTS voices for multi-voice narration.
 * The narrator always gets a dedicated voice; characters get voices based on their
 * attributes (gender, age) to create a diverse audio cast.
 */

import { VOICE_LIBRARY, Voice } from './voices';

/** A voice pool designed for character assignment — distinct, varied voices */
const EN_CHARACTER_VOICES: { male: string[]; female: string[]; neutral: string[] } = {
  male: [
    'en-US-ChristopherNeural',  // Deep, authoritative
    'en-US-GuyNeural',          // Dramatic
    'en-US-EricNeural',         // Friendly
    'en-GB-RyanNeural',         // British
    'en-AU-WilliamNeural',      // Australian
  ],
  female: [
    'en-US-JennyNeural',        // Warm
    'en-US-AriaNeural',         // Neutral/clear
    'en-US-MichelleNeural',     // Cheerful
    'en-GB-SoniaNeural',        // British
    'en-AU-NatashaNeural',      // Australian
  ],
  neutral: [
    'en-US-AriaNeural',
    'en-US-EricNeural',
    'en-US-JennyNeural',
    'en-US-ChristopherNeural',
  ],
};

/** Narrator voice options (always separate from character voices) */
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
}

export interface VoiceCast {
  narratorVoice: string;
  characterVoices: Record<string, CharacterVoiceAssignment>; // keyed by character name (uppercase)
}

/**
 * Guess character gender from their attributes.
 * Uses simple heuristics: explicit gender fields, name patterns, or defaults.
 */
function guessGender(character: {
  name: string;
  faceDescription?: string | null;
  bodyType?: string | null;
  styleNotes?: string | null;
}): 'male' | 'female' {
  const text = [
    character.faceDescription,
    character.bodyType,
    character.styleNotes,
    character.name,
  ].filter(Boolean).join(' ').toLowerCase();

  const femaleSignals = /\b(she|her|woman|girl|lady|female|feminine|queen|princess|mother|sister|daughter|wife|miss|mrs|madam|sorceress|witch|priestess|heroine|empress|duchess|countess)\b/;
  const maleSignals = /\b(he|him|man|boy|gentleman|male|masculine|king|prince|father|brother|son|husband|sir|mr|wizard|warlock|priest|hero|emperor|duke|count|lord)\b/;

  const femaleScore = (text.match(femaleSignals) || []).length;
  const maleScore = (text.match(maleSignals) || []).length;

  if (femaleScore > maleScore) return 'female';
  if (maleScore > femaleScore) return 'male';
  // Default based on common name endings
  if (/a$|ia$|elle$|ette$|ine$|ina$/.test(character.name.toLowerCase())) return 'female';
  return 'male';
}

/**
 * Assign distinct voices to characters from a book.
 * Each character gets a unique voice that differs from the narrator and other characters.
 */
export function assignCharacterVoices(
  characters: Array<{ name: string; faceDescription?: string | null; bodyType?: string | null; styleNotes?: string | null }>,
  voiceStyle: string = 'dramatic'
): VoiceCast {
  const narratorVoice = NARRATOR_VOICES[voiceStyle] || NARRATOR_VOICES.dramatic;

  // Track which voices have been used (to avoid duplicates)
  const usedVoices = new Set<string>([narratorVoice]);
  const characterVoices: Record<string, CharacterVoiceAssignment> = {};

  // Male/female pools — copy so we can track index
  const malePool = [...EN_CHARACTER_VOICES.male].filter(v => v !== narratorVoice);
  const femalePool = [...EN_CHARACTER_VOICES.female].filter(v => v !== narratorVoice);
  let maleIdx = 0;
  let femaleIdx = 0;

  for (const char of characters) {
    const gender = guessGender(char);
    const pool = gender === 'female' ? femalePool : malePool;
    const idx = gender === 'female' ? femaleIdx : maleIdx;

    // Pick next unused voice from the pool
    let voiceId: string | null = null;
    for (let i = 0; i < pool.length; i++) {
      const candidate = pool[(idx + i) % pool.length];
      if (!usedVoices.has(candidate)) {
        voiceId = candidate;
        break;
      }
    }

    // If all voices in the preferred pool are used, pick from neutral
    if (!voiceId) {
      for (const candidate of EN_CHARACTER_VOICES.neutral) {
        if (!usedVoices.has(candidate)) {
          voiceId = candidate;
          break;
        }
      }
    }

    // Absolute fallback — reuse with a different pool position
    if (!voiceId) {
      voiceId = pool[idx % pool.length];
    }

    usedVoices.add(voiceId);
    if (gender === 'female') femaleIdx++; else maleIdx++;

    const voiceInfo = VOICE_LIBRARY.find(v => v.voiceId === voiceId);
    characterVoices[char.name.toUpperCase()] = {
      characterName: char.name,
      voiceId: voiceId!,
      voiceName: voiceInfo?.name || voiceId!,
      gender,
    };
  }

  return { narratorVoice, characterVoices };
}

/**
 * Parse a structured dialogue script into individual lines.
 * Expected format:
 *   NARRATOR: The elevator chimed softly.
 *   ELARA: Something's wrong. I can feel them.
 *   LYSANDER: Then we don't have much time.
 *
 * Returns array of { speaker, text } where speaker is uppercase name.
 */
export interface DialogueLine {
  speaker: string;  // "NARRATOR" or character name (uppercase)
  text: string;
}

export function parseDialogueScript(script: string): DialogueLine[] {
  const lines: DialogueLine[] = [];
  // Match lines like "SPEAKER_NAME: dialogue text"
  // Speaker names can contain spaces (e.g., "OLD MAN") but must be ALL CAPS
  const linePattern = /^([A-Z][A-Z\s]{0,30}?):\s*(.+)$/gm;
  let match;
  while ((match = linePattern.exec(script)) !== null) {
    const speaker = match[1].trim();
    const text = match[2].trim().replace(/^"|"$/g, '');
    if (text.length > 0) {
      lines.push({ speaker, text });
    }
  }

  // If parsing failed (no structured lines found), treat the whole thing as narration
  if (lines.length === 0 && script.trim().length > 0) {
    lines.push({ speaker: 'NARRATOR', text: script.trim() });
  }

  return lines;
}
