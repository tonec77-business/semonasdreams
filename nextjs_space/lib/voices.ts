// Comprehensive voice library for msedge-tts
// All available voices grouped by language

export interface Voice {
  name: string;       // Display name
  voiceId: string;    // msedge-tts voice identifier
  language: string;   // Language code (e.g., 'en-US')
  languageName: string; // Human readable language name
  gender: 'male' | 'female';
  style?: string;     // Voice style (dramatic, warm, neutral, etc.)
}

export const VOICE_LIBRARY: Voice[] = [
  // English (US)
  { name: 'Guy (Dramatic)', voiceId: 'en-US-GuyNeural', language: 'en-US', languageName: 'English (US)', gender: 'male', style: 'dramatic' },
  { name: 'Aria (Neutral)', voiceId: 'en-US-AriaNeural', language: 'en-US', languageName: 'English (US)', gender: 'female', style: 'neutral' },
  { name: 'Jenny (Warm)', voiceId: 'en-US-JennyNeural', language: 'en-US', languageName: 'English (US)', gender: 'female', style: 'warm' },
  { name: 'Christopher (Deep)', voiceId: 'en-US-ChristopherNeural', language: 'en-US', languageName: 'English (US)', gender: 'male', style: 'deep' },
  { name: 'Michelle (Cheerful)', voiceId: 'en-US-MichelleNeural', language: 'en-US', languageName: 'English (US)', gender: 'female', style: 'cheerful' },
  { name: 'Eric (Friendly)', voiceId: 'en-US-EricNeural', language: 'en-US', languageName: 'English (US)', gender: 'male', style: 'friendly' },
  { name: 'Ana (Young)', voiceId: 'en-US-AnaNeural', language: 'en-US', languageName: 'English (US)', gender: 'female', style: 'professional' },
  
  // English (UK)
  { name: 'Ryan (British)', voiceId: 'en-GB-RyanNeural', language: 'en-GB', languageName: 'English (UK)', gender: 'male', style: 'dramatic' },
  { name: 'Sonia (British)', voiceId: 'en-GB-SoniaNeural', language: 'en-GB', languageName: 'English (UK)', gender: 'female', style: 'warm' },
  { name: 'Libby (British)', voiceId: 'en-GB-LibbyNeural', language: 'en-GB', languageName: 'English (UK)', gender: 'female', style: 'neutral' },
  
  // English (Australia)
  { name: 'William (Australian)', voiceId: 'en-AU-WilliamNeural', language: 'en-AU', languageName: 'English (Australia)', gender: 'male', style: 'neutral' },
  { name: 'Natasha (Australian)', voiceId: 'en-AU-NatashaNeural', language: 'en-AU', languageName: 'English (Australia)', gender: 'female', style: 'warm' },
  
  // Spanish
  { name: 'Alvaro (Spanish)', voiceId: 'es-ES-AlvaroNeural', language: 'es-ES', languageName: 'Spanish (Spain)', gender: 'male', style: 'dramatic' },
  { name: 'Elvira (Spanish)', voiceId: 'es-ES-ElviraNeural', language: 'es-ES', languageName: 'Spanish (Spain)', gender: 'female', style: 'warm' },
  { name: 'Jorge (Mexican)', voiceId: 'es-MX-JorgeNeural', language: 'es-MX', languageName: 'Spanish (Mexico)', gender: 'male', style: 'neutral' },
  { name: 'Dalia (Mexican)', voiceId: 'es-MX-DaliaNeural', language: 'es-MX', languageName: 'Spanish (Mexico)', gender: 'female', style: 'warm' },
  
  // French
  { name: 'Henri (French)', voiceId: 'fr-FR-HenriNeural', language: 'fr-FR', languageName: 'French (France)', gender: 'male', style: 'dramatic' },
  { name: 'Denise (French)', voiceId: 'fr-FR-DeniseNeural', language: 'fr-FR', languageName: 'French (France)', gender: 'female', style: 'warm' },
  { name: 'Antoine (Canadian French)', voiceId: 'fr-CA-AntoineNeural', language: 'fr-CA', languageName: 'French (Canada)', gender: 'male', style: 'neutral' },
  { name: 'Sylvie (Canadian French)', voiceId: 'fr-CA-SylvieNeural', language: 'fr-CA', languageName: 'French (Canada)', gender: 'female', style: 'warm' },
  
  // German
  { name: 'Conrad (German)', voiceId: 'de-DE-ConradNeural', language: 'de-DE', languageName: 'German', gender: 'male', style: 'dramatic' },
  { name: 'Katja (German)', voiceId: 'de-DE-KatjaNeural', language: 'de-DE', languageName: 'German', gender: 'female', style: 'warm' },
  { name: 'Amala (German)', voiceId: 'de-DE-AmalaNeural', language: 'de-DE', languageName: 'German', gender: 'female', style: 'neutral' },
  
  // Italian
  { name: 'Diego (Italian)', voiceId: 'it-IT-DiegoNeural', language: 'it-IT', languageName: 'Italian', gender: 'male', style: 'dramatic' },
  { name: 'Elsa (Italian)', voiceId: 'it-IT-ElsaNeural', language: 'it-IT', languageName: 'Italian', gender: 'female', style: 'warm' },
  { name: 'Isabella (Italian)', voiceId: 'it-IT-IsabellaNeural', language: 'it-IT', languageName: 'Italian', gender: 'female', style: 'neutral' },
  
  // Portuguese
  { name: 'Duarte (Portuguese)', voiceId: 'pt-PT-DuarteNeural', language: 'pt-PT', languageName: 'Portuguese (Portugal)', gender: 'male', style: 'neutral' },
  { name: 'Raquel (Portuguese)', voiceId: 'pt-PT-RaquelNeural', language: 'pt-PT', languageName: 'Portuguese (Portugal)', gender: 'female', style: 'warm' },
  { name: 'Antonio (Brazilian)', voiceId: 'pt-BR-AntonioNeural', language: 'pt-BR', languageName: 'Portuguese (Brazil)', gender: 'male', style: 'dramatic' },
  { name: 'Francisca (Brazilian)', voiceId: 'pt-BR-FranciscaNeural', language: 'pt-BR', languageName: 'Portuguese (Brazil)', gender: 'female', style: 'warm' },
  
  // Japanese
  { name: 'Keita (Japanese)', voiceId: 'ja-JP-KeitaNeural', language: 'ja-JP', languageName: 'Japanese', gender: 'male', style: 'dramatic' },
  { name: 'Nanami (Japanese)', voiceId: 'ja-JP-NanamiNeural', language: 'ja-JP', languageName: 'Japanese', gender: 'female', style: 'warm' },
  
  // Chinese (Mandarin)
  { name: 'Yunyang (Mandarin)', voiceId: 'zh-CN-YunyangNeural', language: 'zh-CN', languageName: 'Chinese (Mandarin)', gender: 'male', style: 'dramatic' },
  { name: 'Xiaoxiao (Mandarin)', voiceId: 'zh-CN-XiaoxiaoNeural', language: 'zh-CN', languageName: 'Chinese (Mandarin)', gender: 'female', style: 'warm' },
  { name: 'Xiaoyi (Mandarin)', voiceId: 'zh-CN-XiaoyiNeural', language: 'zh-CN', languageName: 'Chinese (Mandarin)', gender: 'female', style: 'neutral' },
  
  // Chinese (Cantonese)
  { name: 'HiuMaan (Cantonese)', voiceId: 'zh-HK-HiuMaanNeural', language: 'zh-HK', languageName: 'Chinese (Cantonese)', gender: 'female', style: 'warm' },
  { name: 'WanLung (Cantonese)', voiceId: 'zh-HK-WanLungNeural', language: 'zh-HK', languageName: 'Chinese (Cantonese)', gender: 'male', style: 'neutral' },
  
  // Korean
  { name: 'InJoon (Korean)', voiceId: 'ko-KR-InJoonNeural', language: 'ko-KR', languageName: 'Korean', gender: 'male', style: 'dramatic' },
  { name: 'SunHi (Korean)', voiceId: 'ko-KR-SunHiNeural', language: 'ko-KR', languageName: 'Korean', gender: 'female', style: 'warm' },
  
  // Hindi
  { name: 'Madhur (Hindi)', voiceId: 'hi-IN-MadhurNeural', language: 'hi-IN', languageName: 'Hindi', gender: 'male', style: 'dramatic' },
  { name: 'Swara (Hindi)', voiceId: 'hi-IN-SwaraNeural', language: 'hi-IN', languageName: 'Hindi', gender: 'female', style: 'warm' },
  
  // Arabic
  { name: 'Hamed (Arabic)', voiceId: 'ar-SA-HamedNeural', language: 'ar-SA', languageName: 'Arabic (Saudi)', gender: 'male', style: 'dramatic' },
  { name: 'Zariyah (Arabic)', voiceId: 'ar-SA-ZariyahNeural', language: 'ar-SA', languageName: 'Arabic (Saudi)', gender: 'female', style: 'warm' },
  
  // Russian
  { name: 'Dmitry (Russian)', voiceId: 'ru-RU-DmitryNeural', language: 'ru-RU', languageName: 'Russian', gender: 'male', style: 'dramatic' },
  { name: 'Svetlana (Russian)', voiceId: 'ru-RU-SvetlanaNeural', language: 'ru-RU', languageName: 'Russian', gender: 'female', style: 'warm' },
  
  // Dutch
  { name: 'Maarten (Dutch)', voiceId: 'nl-NL-MaartenNeural', language: 'nl-NL', languageName: 'Dutch', gender: 'male', style: 'neutral' },
  { name: 'Colette (Dutch)', voiceId: 'nl-NL-ColetteNeural', language: 'nl-NL', languageName: 'Dutch', gender: 'female', style: 'warm' },
  
  // Polish
  { name: 'Marek (Polish)', voiceId: 'pl-PL-MarekNeural', language: 'pl-PL', languageName: 'Polish', gender: 'male', style: 'neutral' },
  { name: 'Agnieszka (Polish)', voiceId: 'pl-PL-AgnieszkaNeural', language: 'pl-PL', languageName: 'Polish', gender: 'female', style: 'warm' },
  
  // Turkish
  { name: 'Ahmet (Turkish)', voiceId: 'tr-TR-AhmetNeural', language: 'tr-TR', languageName: 'Turkish', gender: 'male', style: 'neutral' },
  { name: 'Emel (Turkish)', voiceId: 'tr-TR-EmelNeural', language: 'tr-TR', languageName: 'Turkish', gender: 'female', style: 'warm' },
  
  // Vietnamese
  { name: 'NamMinh (Vietnamese)', voiceId: 'vi-VN-NamMinhNeural', language: 'vi-VN', languageName: 'Vietnamese', gender: 'male', style: 'neutral' },
  { name: 'HoaiMy (Vietnamese)', voiceId: 'vi-VN-HoaiMyNeural', language: 'vi-VN', languageName: 'Vietnamese', gender: 'female', style: 'warm' },
  
  // Thai
  { name: 'Niwat (Thai)', voiceId: 'th-TH-NiwatNeural', language: 'th-TH', languageName: 'Thai', gender: 'male', style: 'neutral' },
  { name: 'Premwadee (Thai)', voiceId: 'th-TH-PremwadeeNeural', language: 'th-TH', languageName: 'Thai', gender: 'female', style: 'warm' },
  
  // Indonesian
  { name: 'Ardi (Indonesian)', voiceId: 'id-ID-ArdiNeural', language: 'id-ID', languageName: 'Indonesian', gender: 'male', style: 'neutral' },
  { name: 'Gadis (Indonesian)', voiceId: 'id-ID-GadisNeural', language: 'id-ID', languageName: 'Indonesian', gender: 'female', style: 'warm' },
  
  // Swedish
  { name: 'Mattias (Swedish)', voiceId: 'sv-SE-MattiasNeural', language: 'sv-SE', languageName: 'Swedish', gender: 'male', style: 'neutral' },
  { name: 'Sofie (Swedish)', voiceId: 'sv-SE-SofieNeural', language: 'sv-SE', languageName: 'Swedish', gender: 'female', style: 'warm' },
  
  // Norwegian
  { name: 'Finn (Norwegian)', voiceId: 'nb-NO-FinnNeural', language: 'nb-NO', languageName: 'Norwegian', gender: 'male', style: 'neutral' },
  { name: 'Pernille (Norwegian)', voiceId: 'nb-NO-PernilleNeural', language: 'nb-NO', languageName: 'Norwegian', gender: 'female', style: 'warm' },
  
  // Danish
  { name: 'Jeppe (Danish)', voiceId: 'da-DK-JeppeNeural', language: 'da-DK', languageName: 'Danish', gender: 'male', style: 'neutral' },
  { name: 'Christel (Danish)', voiceId: 'da-DK-ChristelNeural', language: 'da-DK', languageName: 'Danish', gender: 'female', style: 'warm' },
  
  // Finnish
  { name: 'Harri (Finnish)', voiceId: 'fi-FI-HarriNeural', language: 'fi-FI', languageName: 'Finnish', gender: 'male', style: 'neutral' },
  { name: 'Noora (Finnish)', voiceId: 'fi-FI-NooraNeural', language: 'fi-FI', languageName: 'Finnish', gender: 'female', style: 'warm' },
  
  // Greek
  { name: 'Nestoras (Greek)', voiceId: 'el-GR-NestorasNeural', language: 'el-GR', languageName: 'Greek', gender: 'male', style: 'neutral' },
  { name: 'Athina (Greek)', voiceId: 'el-GR-AthinaNeural', language: 'el-GR', languageName: 'Greek', gender: 'female', style: 'warm' },
  
  // Hebrew
  { name: 'Avri (Hebrew)', voiceId: 'he-IL-AvriNeural', language: 'he-IL', languageName: 'Hebrew', gender: 'male', style: 'neutral' },
  { name: 'Hila (Hebrew)', voiceId: 'he-IL-HilaNeural', language: 'he-IL', languageName: 'Hebrew', gender: 'female', style: 'warm' },
  
  // Czech
  { name: 'Antonin (Czech)', voiceId: 'cs-CZ-AntoninNeural', language: 'cs-CZ', languageName: 'Czech', gender: 'male', style: 'neutral' },
  { name: 'Vlasta (Czech)', voiceId: 'cs-CZ-VlastaNeural', language: 'cs-CZ', languageName: 'Czech', gender: 'female', style: 'warm' },
  
  // Hungarian
  { name: 'Tamas (Hungarian)', voiceId: 'hu-HU-TamasNeural', language: 'hu-HU', languageName: 'Hungarian', gender: 'male', style: 'neutral' },
  { name: 'Noemi (Hungarian)', voiceId: 'hu-HU-NoemiNeural', language: 'hu-HU', languageName: 'Hungarian', gender: 'female', style: 'warm' },
  
  // Romanian
  { name: 'Emil (Romanian)', voiceId: 'ro-RO-EmilNeural', language: 'ro-RO', languageName: 'Romanian', gender: 'male', style: 'neutral' },
  { name: 'Alina (Romanian)', voiceId: 'ro-RO-AlinaNeural', language: 'ro-RO', languageName: 'Romanian', gender: 'female', style: 'warm' },
  
  // Ukrainian
  { name: 'Ostap (Ukrainian)', voiceId: 'uk-UA-OstapNeural', language: 'uk-UA', languageName: 'Ukrainian', gender: 'male', style: 'neutral' },
  { name: 'Polina (Ukrainian)', voiceId: 'uk-UA-PolinaNeural', language: 'uk-UA', languageName: 'Ukrainian', gender: 'female', style: 'warm' },
  
  // Bengali
  { name: 'Bashkar (Bengali)', voiceId: 'bn-IN-BashkarNeural', language: 'bn-IN', languageName: 'Bengali', gender: 'male', style: 'neutral' },
  { name: 'Tanishaa (Bengali)', voiceId: 'bn-IN-TanishaaNeural', language: 'bn-IN', languageName: 'Bengali', gender: 'female', style: 'warm' },
  
  // Tamil
  { name: 'Valluvar (Tamil)', voiceId: 'ta-IN-ValluvarNeural', language: 'ta-IN', languageName: 'Tamil', gender: 'male', style: 'neutral' },
  { name: 'Pallavi (Tamil)', voiceId: 'ta-IN-PallaviNeural', language: 'ta-IN', languageName: 'Tamil', gender: 'female', style: 'warm' },
  
  // Telugu
  { name: 'Mohan (Telugu)', voiceId: 'te-IN-MohanNeural', language: 'te-IN', languageName: 'Telugu', gender: 'male', style: 'neutral' },
  { name: 'Shruti (Telugu)', voiceId: 'te-IN-ShrutiNeural', language: 'te-IN', languageName: 'Telugu', gender: 'female', style: 'warm' },
  
  // Marathi
  { name: 'Manohar (Marathi)', voiceId: 'mr-IN-ManoharNeural', language: 'mr-IN', languageName: 'Marathi', gender: 'male', style: 'neutral' },
  { name: 'Aarohi (Marathi)', voiceId: 'mr-IN-AarohiNeural', language: 'mr-IN', languageName: 'Marathi', gender: 'female', style: 'warm' },
  
  // Gujarati
  { name: 'Niranjan (Gujarati)', voiceId: 'gu-IN-NiranjanNeural', language: 'gu-IN', languageName: 'Gujarati', gender: 'male', style: 'neutral' },
  { name: 'Dhwani (Gujarati)', voiceId: 'gu-IN-DhwaniNeural', language: 'gu-IN', languageName: 'Gujarati', gender: 'female', style: 'warm' },
  
  // Malay
  { name: 'Osman (Malay)', voiceId: 'ms-MY-OsmanNeural', language: 'ms-MY', languageName: 'Malay', gender: 'male', style: 'neutral' },
  { name: 'Yasmin (Malay)', voiceId: 'ms-MY-YasminNeural', language: 'ms-MY', languageName: 'Malay', gender: 'female', style: 'warm' },
  
  // Filipino
  { name: 'Angelo (Filipino)', voiceId: 'fil-PH-AngeloNeural', language: 'fil-PH', languageName: 'Filipino', gender: 'male', style: 'neutral' },
  { name: 'Blessica (Filipino)', voiceId: 'fil-PH-BlessicaNeural', language: 'fil-PH', languageName: 'Filipino', gender: 'female', style: 'warm' },
  
  // Swahili
  { name: 'Rafiki (Swahili)', voiceId: 'sw-KE-RafikiNeural', language: 'sw-KE', languageName: 'Swahili', gender: 'male', style: 'neutral' },
  { name: 'Zuri (Swahili)', voiceId: 'sw-KE-ZuriNeural', language: 'sw-KE', languageName: 'Swahili', gender: 'female', style: 'warm' },
  
  // Afrikaans
  { name: 'Willem (Afrikaans)', voiceId: 'af-ZA-WillemNeural', language: 'af-ZA', languageName: 'Afrikaans', gender: 'male', style: 'neutral' },
  { name: 'Adri (Afrikaans)', voiceId: 'af-ZA-AdriNeural', language: 'af-ZA', languageName: 'Afrikaans', gender: 'female', style: 'warm' },
];

// Get unique languages
export function getAvailableLanguages(): { code: string; name: string }[] {
  const seen = new Set<string>();
  return VOICE_LIBRARY.filter(v => {
    if (seen.has(v.language)) return false;
    seen.add(v.language);
    return true;
  }).map(v => ({ code: v.language, name: v.languageName }));
}

// Get voices for a specific language
export function getVoicesForLanguage(languageCode: string): Voice[] {
  return VOICE_LIBRARY.filter(v => v.language === languageCode);
}

// Get a voice by ID
export function getVoiceById(voiceId: string): Voice | undefined {
  return VOICE_LIBRARY.find(v => v.voiceId === voiceId);
}

// Get default voice for a style
export function getDefaultVoiceForStyle(style: string): Voice {
  const found = VOICE_LIBRARY.find(v => v.style === style && v.language === 'en-US');
  return found || VOICE_LIBRARY[0];
}
