// Language detection utility for auto-filling voice selection
// Uses simple heuristics and character set detection

export interface LanguageDetectionResult {
  language: string;          // ISO language code
  languageName: string;      // Human readable name
  confidence: number;        // 0-1 confidence score
  suggestedVoice?: string;   // Suggested voice ID
}

// Character ranges for different scripts
const SCRIPT_PATTERNS = {
  japanese: /[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FAF]/,
  chinese: /[\u4E00-\u9FFF\u3400-\u4DBF]/,
  korean: /[\uAC00-\uD7AF\u1100-\u11FF]/,
  arabic: /[\u0600-\u06FF]/,
  hebrew: /[\u0590-\u05FF]/,
  cyrillic: /[\u0400-\u04FF]/,
  greek: /[\u0370-\u03FF]/,
  thai: /[\u0E00-\u0E7F]/,
  hindi: /[\u0900-\u097F]/,
  tamil: /[\u0B80-\u0BFF]/,
  bengali: /[\u0980-\u09FF]/,
};

// Common word patterns for Latin-script languages
const LANGUAGE_PATTERNS: Record<string, RegExp[]> = {
  spanish: [
    /\b(el|la|los|las|un|una|de|que|y|en|es|por|con|para)\b/gi,
    /\b(está|tiene|hace|puede|como|más|pero|este|esta)\b/gi,
    /[áéíóúñ¿¡]/gi,
  ],
  french: [
    /\b(le|la|les|un|une|de|et|en|est|que|pour|dans|ce|qui)\b/gi,
    /\b(avec|sur|pas|plus|tout|fait|être|avoir|sont|était)\b/gi,
    /[àâçéèêëîïôùûü]/gi,
  ],
  german: [
    /\b(der|die|das|und|ist|von|mit|sich|auf|für|nicht)\b/gi,
    /\b(haben|werden|sein|kann|werden|nach|bei|auch|nur)\b/gi,
    /[äöüß]/gi,
  ],
  italian: [
    /\b(il|la|i|gli|le|un|una|di|che|e|in|a|per|non|con)\b/gi,
    /\b(sono|essere|avere|questo|quella|come|più|anche)\b/gi,
    /[àèéìòù]/gi,
  ],
  portuguese: [
    /\b(o|a|os|as|um|uma|de|que|e|em|é|para|com|não)\b/gi,
    /\b(está|tem|foi|ser|ter|como|mais|mas|muito|também)\b/gi,
    /[ãõçáéíóúâêô]/gi,
  ],
  dutch: [
    /\b(de|het|een|en|van|in|is|op|te|dat|voor|met|zijn)\b/gi,
    /\b(niet|maar|als|aan|er|ook|naar|dit|wat|wordt)\b/gi,
    /[ëïé]/gi,
  ],
  polish: [
    /\b(i|w|na|z|do|nie|to|jest|się|że|jak|co|tak|o|ale)\b/gi,
    /[ąćęłńóśźż]/gi,
  ],
  turkish: [
    /\b(ve|bir|bu|için|ile|de|da|ne|var|olan|gibi|daha)\b/gi,
    /[çğıöşü]/gi,
  ],
  swedish: [
    /\b(och|i|att|det|en|är|av|för|på|med|som|den|till)\b/gi,
    /[åäö]/gi,
  ],
  norwegian: [
    /\b(og|i|det|er|en|av|for|på|med|som|til|har|de|ikke)\b/gi,
    /[æøå]/gi,
  ],
};

// Default voice mapping by language
const DEFAULT_VOICES: Record<string, string> = {
  'en-US': 'en-US-GuyNeural',
  'en-GB': 'en-GB-RyanNeural',
  'es-ES': 'es-ES-AlvaroNeural',
  'es-MX': 'es-MX-JorgeNeural',
  'fr-FR': 'fr-FR-HenriNeural',
  'de-DE': 'de-DE-ConradNeural',
  'it-IT': 'it-IT-DiegoNeural',
  'pt-BR': 'pt-BR-AntonioNeural',
  'pt-PT': 'pt-PT-DuarteNeural',
  'ja-JP': 'ja-JP-KeitaNeural',
  'zh-CN': 'zh-CN-YunxiNeural',
  'ko-KR': 'ko-KR-InJoonNeural',
  'ar-SA': 'ar-SA-HamedNeural',
  'ru-RU': 'ru-RU-DmitryNeural',
  'nl-NL': 'nl-NL-MaartenNeural',
  'pl-PL': 'pl-PL-MarekNeural',
  'tr-TR': 'tr-TR-AhmetNeural',
  'sv-SE': 'sv-SE-MattiasNeural',
  'hi-IN': 'hi-IN-MadhurNeural',
  'th-TH': 'th-TH-NiwatNeural',
};

export function detectLanguage(text: string): LanguageDetectionResult {
  if (!text || text.trim().length === 0) {
    return {
      language: 'en-US',
      languageName: 'English (US)',
      confidence: 0,
      suggestedVoice: DEFAULT_VOICES['en-US'],
    };
  }

  const sample = text.slice(0, 2000); // Analyze first 2000 chars

  // Check for non-Latin scripts first
  const scriptResults = detectScript(sample);
  if (scriptResults) return scriptResults;

  // For Latin scripts, analyze word patterns
  const patternResults = analyzePatterns(sample);
  if (patternResults.confidence > 0.3) return patternResults;

  // Default to English
  return {
    language: 'en-US',
    languageName: 'English (US)',
    confidence: 0.5,
    suggestedVoice: DEFAULT_VOICES['en-US'],
  };
}

function detectScript(text: string): LanguageDetectionResult | null {
  const charCount = text.replace(/\s/g, '').length;
  if (charCount === 0) return null;

  for (const [script, pattern] of Object.entries(SCRIPT_PATTERNS)) {
    const matches = text.match(pattern) || [];
    const ratio = matches.length / charCount;
    
    if (ratio > 0.1) {
      switch (script) {
        case 'japanese':
          return {
            language: 'ja-JP',
            languageName: 'Japanese',
            confidence: Math.min(ratio * 3, 0.95),
            suggestedVoice: DEFAULT_VOICES['ja-JP'],
          };
        case 'chinese':
          return {
            language: 'zh-CN',
            languageName: 'Chinese (Mandarin)',
            confidence: Math.min(ratio * 3, 0.95),
            suggestedVoice: DEFAULT_VOICES['zh-CN'],
          };
        case 'korean':
          return {
            language: 'ko-KR',
            languageName: 'Korean',
            confidence: Math.min(ratio * 3, 0.95),
            suggestedVoice: DEFAULT_VOICES['ko-KR'],
          };
        case 'arabic':
          return {
            language: 'ar-SA',
            languageName: 'Arabic',
            confidence: Math.min(ratio * 3, 0.95),
            suggestedVoice: DEFAULT_VOICES['ar-SA'],
          };
        case 'cyrillic':
          return {
            language: 'ru-RU',
            languageName: 'Russian',
            confidence: Math.min(ratio * 3, 0.95),
            suggestedVoice: DEFAULT_VOICES['ru-RU'],
          };
        case 'hindi':
          return {
            language: 'hi-IN',
            languageName: 'Hindi',
            confidence: Math.min(ratio * 3, 0.95),
            suggestedVoice: DEFAULT_VOICES['hi-IN'],
          };
        case 'thai':
          return {
            language: 'th-TH',
            languageName: 'Thai',
            confidence: Math.min(ratio * 3, 0.95),
            suggestedVoice: DEFAULT_VOICES['th-TH'],
          };
      }
    }
  }

  return null;
}

function analyzePatterns(text: string): LanguageDetectionResult {
  const results: { lang: string; score: number }[] = [];
  
  for (const [lang, patterns] of Object.entries(LANGUAGE_PATTERNS)) {
    let totalMatches = 0;
    for (const pattern of patterns) {
      const matches = text.match(pattern) || [];
      totalMatches += matches.length;
    }
    results.push({ lang, score: totalMatches });
  }

  results.sort((a, b) => b.score - a.score);
  const topResult = results[0];
  const secondResult = results[1];

  if (!topResult || topResult.score === 0) {
    return {
      language: 'en-US',
      languageName: 'English (US)',
      confidence: 0.5,
      suggestedVoice: DEFAULT_VOICES['en-US'],
    };
  }

  const langMap: Record<string, { code: string; name: string }> = {
    spanish: { code: 'es-ES', name: 'Spanish (Spain)' },
    french: { code: 'fr-FR', name: 'French (France)' },
    german: { code: 'de-DE', name: 'German' },
    italian: { code: 'it-IT', name: 'Italian' },
    portuguese: { code: 'pt-BR', name: 'Portuguese (Brazil)' },
    dutch: { code: 'nl-NL', name: 'Dutch' },
    polish: { code: 'pl-PL', name: 'Polish' },
    turkish: { code: 'tr-TR', name: 'Turkish' },
    swedish: { code: 'sv-SE', name: 'Swedish' },
    norwegian: { code: 'nb-NO', name: 'Norwegian' },
  };

  const langInfo = langMap[topResult.lang];
  if (!langInfo) {
    return {
      language: 'en-US',
      languageName: 'English (US)',
      confidence: 0.5,
      suggestedVoice: DEFAULT_VOICES['en-US'],
    };
  }

  // Calculate confidence based on difference between top two
  const scoreDiff = secondResult ? (topResult.score - secondResult.score) / topResult.score : 1;
  const confidence = Math.min(0.4 + scoreDiff * 0.5, 0.95);

  return {
    language: langInfo.code,
    languageName: langInfo.name,
    confidence,
    suggestedVoice: DEFAULT_VOICES[langInfo.code],
  };
}

export function getAvailableLanguages(): { code: string; name: string; voice: string }[] {
  return Object.entries(DEFAULT_VOICES).map(([code, voice]) => ({
    code,
    name: getLanguageName(code),
    voice,
  }));
}

function getLanguageName(code: string): string {
  const names: Record<string, string> = {
    'en-US': 'English (US)',
    'en-GB': 'English (UK)',
    'es-ES': 'Spanish (Spain)',
    'es-MX': 'Spanish (Mexico)',
    'fr-FR': 'French (France)',
    'de-DE': 'German',
    'it-IT': 'Italian',
    'pt-BR': 'Portuguese (Brazil)',
    'pt-PT': 'Portuguese (Portugal)',
    'ja-JP': 'Japanese',
    'zh-CN': 'Chinese (Mandarin)',
    'ko-KR': 'Korean',
    'ar-SA': 'Arabic',
    'ru-RU': 'Russian',
    'nl-NL': 'Dutch',
    'pl-PL': 'Polish',
    'tr-TR': 'Turkish',
    'sv-SE': 'Swedish',
    'hi-IN': 'Hindi',
    'th-TH': 'Thai',
  };
  return names[code] || code;
}
