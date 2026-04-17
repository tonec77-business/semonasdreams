// Aesthetic Engines - Visual themes for video generation
// These style prompts get injected into the image generation process

export interface AestheticEngine {
  id: string;
  name: string;
  displayName: string;
  description: string;
  category: 'standard' | 'premium' | 'custom';
  stylePrompt: string;
  negativePrompt: string;
  colorPalette: {
    primary: string;
    secondary: string;
    accent: string;
  };
  previewImageUrl?: string;
  isPremium: boolean;
}

export const AESTHETIC_ENGINES: AestheticEngine[] = [
  {
    id: 'cinematic-realism',
    name: 'cinematic-realism',
    displayName: 'Cinematic Photorealistic',
    description: 'Shot on Arri Alexa 65 with anamorphic lenses — photorealistic, film-grain textures, shallow depth of field, and naturalistic color grading.',
    category: 'standard',
    stylePrompt: 'Shot on Arri Alexa 65, anamorphic Cooke lens, 35mm focal length. Cinematic lighting, soft diffused ambient light, rim lighting. Shallow depth of field, photorealistic, 8k resolution, highly detailed textures, subtle film grain. Color grade: naturalistic, balanced contrast, rich cinematic tones.',
    negativePrompt: 'illustration, painting, cartoon, 3d render, anime, overly saturated, flat lighting, plastic skin, artificial, distorted features, text, watermark',
    colorPalette: { primary: '#1a1a2e', secondary: '#c9a96e', accent: '#e8d5b5' },
    isPremium: false,
  },
  {
    id: 'vintage-noir',
    name: 'vintage-noir',
    displayName: 'Vintage Noir',
    description: '1940s Hollywood film noir with chiaroscuro lighting, deep shadows, and atmospheric black-and-white cinematography.',
    category: 'standard',
    stylePrompt: '1940s Hollywood film noir cinematography. High-contrast chiaroscuro lighting, deep harsh shadows, dramatic shafts of light through venetian blinds. Shot on vintage 35mm black and white film stock, heavy film grain, slight vignette. Atmospheric, moody, tense, classic detective movie aesthetic.',
    negativePrompt: 'color, modern, bright lighting, flat lighting, illustration, digital art, cartoon, low contrast, smooth textures',
    colorPalette: { primary: '#1a1a1a', secondary: '#4a4a4a', accent: '#d4d4d4' },
    isPremium: false,
  },
  {
    id: 'cyberpunk',
    name: 'cyberpunk',
    displayName: 'Cyberpunk Neon',
    description: 'Blade Runner 2049 inspired — neon-drenched cityscapes, wet streets reflecting vivid lights, atmospheric fog and volumetric lighting.',
    category: 'standard',
    stylePrompt: 'Cinematic cyberpunk aesthetic, Blade Runner 2049 style. Shot on anamorphic lens, shallow depth of field. Wet streets reflecting neon signs, atmospheric fog, volumetric lighting. Color palette: vivid cyan, magenta, deep violet, and dark shadows. High-tech low-life atmosphere, hyper-detailed.',
    negativePrompt: 'daylight, natural lighting, rustic, fantasy, medieval, bright sky, cartoon, painting, low resolution',
    colorPalette: { primary: '#0a0a2e', secondary: '#ff006e', accent: '#00d4ff' },
    isPremium: false,
  },
  {
    id: 'hand-drawn-sketch',
    name: 'hand-drawn-sketch',
    displayName: 'Hand-Drawn Sketch',
    description: 'Artistic pencil sketch style with visible line work, crosshatching, and the intimate feel of an artist\'s notebook.',
    category: 'standard',
    stylePrompt: 'hand-drawn pencil sketch style, artistic line work, crosshatching shading, sketch texture, paper background, graphite drawing, illustrative style, loose gestural strokes, artist notebook aesthetic, expressive lines, traditional art medium',
    negativePrompt: 'photorealistic, digital, 3D render, photograph, clean lines, vector',
    colorPalette: { primary: '#f5f5dc', secondary: '#2c2c2c', accent: '#8b7355' },
    isPremium: false,
  },
  {
    id: 'watercolor-dream',
    name: 'watercolor-dream',
    displayName: 'Watercolor Dream',
    description: 'Studio Ghibli inspired ethereal watercolors — soft bleeding edges, translucent washes, visible paper texture, and dreamy pastel atmospheres.',
    category: 'standard',
    stylePrompt: 'Ethereal watercolor painting style, Studio Ghibli inspired background art. Soft bleeding edges, translucent color washes, visible watercolor paper texture. Dreamy, magical atmosphere, gentle pastel color palette, luminous lighting, highly detailed traditional art medium.',
    negativePrompt: 'photorealistic, 3d render, sharp edges, dark shadows, harsh lighting, photograph, modern, digital painting',
    colorPalette: { primary: '#f0e6d3', secondary: '#7eb5d6', accent: '#d4a5a5' },
    isPremium: false,
  },
  {
    id: 'anime-cinematic',
    name: 'anime-cinematic',
    displayName: 'Anime Cinematic',
    description: 'High-budget anime feature film — Makoto Shinkai style with breathtaking backgrounds, golden hour lighting, and lush vibrant colors.',
    category: 'premium',
    stylePrompt: 'High-budget anime feature film screenshot, Makoto Shinkai style. Breathtaking detailed background, lush vibrant colors, dramatic golden hour lighting, lens flares, glowing dust motes. Crisp cel-shaded characters integrated perfectly with hyper-detailed painted environments.',
    negativePrompt: 'photograph, 3d render, western comic, low quality anime, flat colors, rough sketch, live action',
    colorPalette: { primary: '#1e3a5f', secondary: '#f4a460', accent: '#87ceeb' },
    isPremium: true,
  },
  {
    id: 'oil-painting-classic',
    name: 'oil-painting-classic',
    displayName: 'Classic Oil Painting',
    description: 'Museum-quality masterpiece — Rembrandt lighting, thick impasto brushstrokes, deep rich colors, and dramatic chiaroscuro on canvas.',
    category: 'premium',
    stylePrompt: 'Masterpiece classical oil painting, Rembrandt lighting style. Visible thick impasto brushstrokes, rich deep colors, dramatic chiaroscuro. Canvas texture, varnished finish, museum quality fine art. Timeless, elegant, moody atmosphere.',
    negativePrompt: 'photograph, digital art, flat, vector, modern, bright lighting, smooth surface, 3d render',
    colorPalette: { primary: '#2c1810', secondary: '#8b4513', accent: '#daa520' },
    isPremium: true,
  },
  {
    id: 'pop-art',
    name: 'pop-art',
    displayName: 'Pop Art',
    description: 'Bold Andy Warhol and Roy Lichtenstein inspired visuals with halftone dots, primary colors, and graphic novel aesthetics.',
    category: 'standard',
    stylePrompt: 'pop art style, Andy Warhol and Roy Lichtenstein inspired, bold primary colors, halftone dot pattern, comic book aesthetic, thick black outlines, flat graphic design, 1960s visual culture, screen print look, vibrant and punchy',
    negativePrompt: 'subtle, muted, realistic, soft, natural, 3D',
    colorPalette: { primary: '#ffff00', secondary: '#ff0000', accent: '#0000ff' },
    isPremium: false,
  },
  {
    id: 'gothic-dark',
    name: 'gothic-dark',
    displayName: 'Gothic Horror',
    description: 'Guillermo del Toro inspired — oppressive gloom, moonlit dead branches, ground fog, and desaturated horror cinematography.',
    category: 'premium',
    stylePrompt: 'Cinematic gothic horror cinematography, Guillermo del Toro style. Gloomy, oppressive atmosphere, rolling ground fog, pale moonlight piercing through dead branches. Cool desaturated color palette with deep crushed blacks and sickly cyan highlights. Macabre, eerie, highly detailed.',
    negativePrompt: 'bright, cheerful, warm lighting, sunny, comedy, cartoon, vibrant colors, flat lighting',
    colorPalette: { primary: '#1a0a1a', secondary: '#4a0e4e', accent: '#8b0000' },
    isPremium: true,
  },
  {
    id: 'retro-80s',
    name: 'retro-80s',
    displayName: 'Retro 80s',
    description: 'Nostalgic 1980s aesthetic with VHS grain, synthwave colors, geometric patterns, and outrun visual style.',
    category: 'standard',
    stylePrompt: '1980s retro aesthetic, VHS grain texture, synthwave color palette, geometric patterns, outrun visual style, sunset gradients, chrome text effects, grid lines, palm trees silhouettes, arcade game feel, miami vice colors, nostalgic and vibrant',
    negativePrompt: 'modern, minimal, monochrome, realistic, subtle',
    colorPalette: { primary: '#2d1b4e', secondary: '#ff6b9d', accent: '#05d9e8' },
    isPremium: false,
  },
  {
    id: 'minimalist-a24',
    name: 'minimalist-a24',
    displayName: 'Minimalist (A24)',
    description: 'A24 indie film aesthetic — 35mm film, natural lighting, muted palette, negative space, and quiet atmospheric tension.',
    category: 'standard',
    stylePrompt: 'A24 indie film cinematography, minimalist composition. Shot on 35mm film, natural available lighting, soft muted color palette, low contrast. Negative space, quiet atmospheric tension, authentic and grounded, subtle film grain.',
    negativePrompt: 'action movie, highly saturated, artificial lighting, CGI, busy composition, neon, high contrast',
    colorPalette: { primary: '#f5f5f0', secondary: '#8b8b7a', accent: '#2c2c2c' },
    isPremium: false,
  },
  {
    id: 'comic-book',
    name: 'comic-book',
    displayName: 'Comic Book',
    description: 'Premium graphic novel — Frank Miller style with heavy ink shadows, high-contrast flat colors, halftone textures, and forced perspective.',
    category: 'standard',
    stylePrompt: 'Premium graphic novel panel, Frank Miller style. Heavy black ink shadows, high-contrast flat colors, dynamic forced perspective, halftone dot textures. Dramatic action-oriented composition, crisp line art, dramatic lighting.',
    negativePrompt: 'photorealistic, soft shading, 3d render, watercolor, oil painting, photograph, blurry',
    colorPalette: { primary: '#D32F2F', secondary: '#1565C0', accent: '#FFC107' },
    isPremium: false,
  },
  {
    id: 'art-deco',
    name: 'art-deco',
    displayName: 'Art Deco',
    description: '1920s Great Gatsby opulence — geometric patterns, gleaming gold and brass, deep emerald and black, glamorous warm lighting.',
    category: 'premium',
    stylePrompt: '1920s Art Deco cinematic aesthetic, The Great Gatsby style. Opulent luxury, geometric patterns, gleaming gold and brass accents against deep black and emerald green. Glamorous warm incandescent lighting, soft focus glow, lavish atmosphere.',
    negativePrompt: 'modern, futuristic, cyberpunk, rustic, poor, dirty, minimalist, flat lighting',
    colorPalette: { primary: '#1a1a1a', secondary: '#006400', accent: '#daa520' },
    isPremium: true,
  },
  {
    id: 'epic-fantasy',
    name: 'epic-fantasy',
    displayName: 'Epic Fantasy',
    description: 'Peter Jackson style high-fantasy cinema — sweeping majestic scale, golden hour volumetric rays, lush natural environments.',
    category: 'premium',
    stylePrompt: 'High-fantasy epic cinema, Peter Jackson style. Sweeping majestic scale, golden hour lighting, volumetric light rays, lush natural environments. Rich saturated earth tones, highly detailed armor and textures, majestic atmosphere, 8k resolution.',
    negativePrompt: 'sci-fi, modern, urban, cyberpunk, minimalist, cartoon, low detail, flat lighting',
    colorPalette: { primary: '#2d4a1e', secondary: '#8b6914', accent: '#daa520' },
    isPremium: true,
  },
  {
    id: 'dark-academia',
    name: 'dark-academia',
    displayName: 'Dark Academia',
    description: 'Ivy league gothic — candlelit libraries, leather-bound books, warm tungsten lighting, and rich autumnal tones.',
    category: 'premium',
    stylePrompt: 'Dark academia cinematic aesthetic. Ivy league gothic architecture, candlelit libraries, leather-bound books, dark mahogany wood. Warm tungsten lighting casting long shadows, dusty atmosphere. Color palette: rich browns, deep burgundy, forest green, warm gold.',
    negativePrompt: 'modern, bright, neon, sci-fi, futuristic, sterile, minimalist, daylight',
    colorPalette: { primary: '#3c2415', secondary: '#722f37', accent: '#c9a96e' },
    isPremium: true,
  },
  // --- Animation Art Style Engines (used when converting animated stories to movies) ---
  {
    id: 'pixar-3d',
    name: 'pixar-3d',
    displayName: 'Pixar / 3D Animation',
    description: 'Polished 3D cartoon style inspired by Pixar and DreamWorks, with vibrant colors, expressive characters, and detailed environments.',
    category: 'standard',
    stylePrompt: 'Pixar 3D animation style, polished 3D rendered, vibrant saturated colors, smooth rounded character designs, expressive cartoon faces, detailed textured environments, cinematic Pixar lighting, subsurface scattering on skin, Disney Pixar quality, DreamWorks animation aesthetic, soft global illumination, whimsical 3D world',
    negativePrompt: 'flat, 2D, sketch, watercolor, photorealistic, dark, gritty, anime, hand-drawn',
    colorPalette: { primary: '#4A90D9', secondary: '#FF6B35', accent: '#FFD700' },
    isPremium: false,
  },
  {
    id: 'anime-animation',
    name: 'anime-animation',
    displayName: 'Anime Animation',
    description: 'Japanese anime style with expressive characters, dynamic action poses, and bold color palettes.',
    category: 'standard',
    stylePrompt: 'high quality anime animation style, Japanese anime aesthetic, vibrant colors, detailed character designs, expressive eyes, dynamic poses, clean line art, cel-shaded coloring, anime background art, cinematic anime composition, manga-inspired, professional anime production quality',
    negativePrompt: '3D render, photorealistic, western cartoon, oil painting, sketch, low quality',
    colorPalette: { primary: '#E91E63', secondary: '#2196F3', accent: '#FFEB3B' },
    isPremium: false,
  },
  {
    id: 'ghibli-animation',
    name: 'ghibli-animation',
    displayName: 'Studio Ghibli',
    description: 'Whimsical, hand-drawn style inspired by Studio Ghibli with lush natural environments and gentle character designs.',
    category: 'premium',
    stylePrompt: 'Studio Ghibli animation style, hand-drawn aesthetic, lush watercolor-like backgrounds, whimsical and magical atmosphere, soft natural lighting, detailed nature scenes, gentle character designs, Miyazaki-inspired environments, warm inviting colors, nostalgic and dreamlike, European countryside meets Japanese animation',
    negativePrompt: '3D render, photorealistic, dark, gritty, cyberpunk, minimalist, sharp digital',
    colorPalette: { primary: '#4CAF50', secondary: '#87CEEB', accent: '#FFB74D' },
    isPremium: true,
  },
  {
    id: 'comic-book',
    name: 'comic-book',
    displayName: 'Comic Book',
    description: 'Bold comic book style with strong ink lines, vibrant panels, and dynamic action compositions.',
    category: 'standard',
    stylePrompt: 'comic book illustration style, bold black ink outlines, vibrant panel colors, dynamic action composition, halftone shading, speech bubble aesthetic, Marvel DC comic art quality, graphic novel illustration, dramatic angles, strong shadows, superhero comic aesthetic',
    negativePrompt: 'photorealistic, 3D render, watercolor, soft, muted, anime, minimalist',
    colorPalette: { primary: '#D32F2F', secondary: '#1565C0', accent: '#FFC107' },
    isPremium: false,
  },
  {
    id: 'dark-fantasy-animation',
    name: 'dark-fantasy-animation',
    displayName: 'Dark Fantasy',
    description: 'Moody, atmospheric dark fantasy with detailed environments, dramatic lighting, and a sense of danger.',
    category: 'premium',
    stylePrompt: 'dark fantasy animation style, moody atmospheric lighting, dramatic shadows, detailed gothic environments, mystical and dangerous atmosphere, muted dark color palette with glowing accents, fantasy creature designs, enchanted forests, crumbling castles, ethereal magic effects, cinematic dark fantasy composition',
    negativePrompt: 'bright, cheerful, cartoon, Pixar, minimalist, flat colors, sunny',
    colorPalette: { primary: '#1B1B2F', secondary: '#7B2D8E', accent: '#00E5FF' },
    isPremium: true,
  },
];

// Maps animated project artStyle values to aesthetic engine IDs
const ART_STYLE_TO_ENGINE: Record<string, string> = {
  'pixar': 'pixar-3d',
  'anime': 'anime-animation',
  'ghibli': 'ghibli-animation',
  'comic': 'comic-book',
  'dark-fantasy': 'dark-fantasy-animation',
  'watercolor': 'watercolor-dream',
};

export function mapArtStyleToEngine(artStyle: string): string | null {
  return ART_STYLE_TO_ENGINE[artStyle] || null;
}

export function getAestheticEngine(id: string): AestheticEngine | undefined {
  return AESTHETIC_ENGINES.find(e => e.id === id || e.name === id);
}

export function getAestheticEnginesByCategory(category: 'standard' | 'premium' | 'custom'): AestheticEngine[] {
  return AESTHETIC_ENGINES.filter(e => e.category === category);
}

export function getFreeEngines(): AestheticEngine[] {
  return AESTHETIC_ENGINES.filter(e => !e.isPremium);
}

export function getPremiumEngines(): AestheticEngine[] {
  return AESTHETIC_ENGINES.filter(e => e.isPremium);
}
