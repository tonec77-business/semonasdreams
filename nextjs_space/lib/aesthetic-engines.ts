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
    id: 'vintage-noir',
    name: 'vintage-noir',
    displayName: 'Vintage Noir',
    description: 'Classic black and white film noir aesthetic with dramatic shadows, high contrast lighting, and 1940s-50s detective movie atmosphere.',
    category: 'standard',
    stylePrompt: 'black and white film noir style, dramatic chiaroscuro lighting, deep shadows, high contrast, 1940s detective movie aesthetic, venetian blind shadows, foggy atmosphere, cigarette smoke, moody and mysterious, grain film texture, classic Hollywood cinematography',
    negativePrompt: 'color, vibrant, bright, cheerful, modern, digital, clean',
    colorPalette: { primary: '#1a1a1a', secondary: '#4a4a4a', accent: '#d4d4d4' },
    isPremium: false,
  },
  {
    id: 'cyberpunk',
    name: 'cyberpunk',
    displayName: 'Cyberpunk Neon',
    description: 'Futuristic neon-drenched cityscapes with electric blues, hot pinks, and the gritty aesthetic of a high-tech dystopia.',
    category: 'standard',
    stylePrompt: 'cyberpunk aesthetic, neon lights, electric blue and hot pink color palette, rain-soaked streets, holographic advertisements, futuristic cityscape, Blade Runner style, synthwave atmosphere, chrome and glass architecture, glowing signs, dystopian future, night scene',
    negativePrompt: 'natural, organic, daylight, rural, historical, vintage, warm colors',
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
    description: 'Soft, flowing watercolor paintings with gentle color bleeds, ethereal atmosphere, and romantic impressionist qualities.',
    category: 'standard',
    stylePrompt: 'watercolor painting style, soft color bleeds, wet-on-wet technique, transparent washes, ethereal atmosphere, romantic impressionist, delicate brush strokes, flowing pigments, paper texture visible, dreamy and soft focus, pastel tones with rich accents',
    negativePrompt: 'sharp, digital, hard edges, photorealistic, dark, harsh',
    colorPalette: { primary: '#f0e6d3', secondary: '#7eb5d6', accent: '#d4a5a5' },
    isPremium: false,
  },
  {
    id: 'anime-cinematic',
    name: 'anime-cinematic',
    displayName: 'Anime Cinematic',
    description: 'High-quality anime film aesthetic inspired by Studio Ghibli and Makoto Shinkai, with beautiful lighting and emotional depth.',
    category: 'premium',
    stylePrompt: 'anime film quality, Studio Ghibli inspired, Makoto Shinkai lighting, cinematic composition, detailed backgrounds, expressive characters, soft ambient lighting, beautiful sky gradients, emotional atmosphere, high-quality anime production, Japanese animation style',
    negativePrompt: 'western cartoon, low quality, chibi, simple, flat colors',
    colorPalette: { primary: '#1e3a5f', secondary: '#f4a460', accent: '#87ceeb' },
    isPremium: true,
  },
  {
    id: 'oil-painting-classic',
    name: 'oil-painting-classic',
    displayName: 'Classic Oil Painting',
    description: 'Rich, textured oil paintings reminiscent of Renaissance and Baroque masters with deep colors and dramatic composition.',
    category: 'premium',
    stylePrompt: 'classical oil painting style, rich impasto texture, Renaissance and Baroque inspired, dramatic chiaroscuro, deep saturated colors, visible brush strokes, canvas texture, museum quality fine art, Rembrandt lighting, classical composition, old masters technique',
    negativePrompt: 'digital, flat, modern, minimalist, cartoon, photograph',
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
    displayName: 'Gothic Dark',
    description: 'Dark romantic gothic aesthetic with Victorian architecture, moody atmospheres, and hauntingly beautiful imagery.',
    category: 'premium',
    stylePrompt: 'dark gothic aesthetic, Victorian architecture, moody atmosphere, candlelit scenes, ornate decorations, ravens and gargoyles, haunted beauty, deep purple and black palette, dramatic shadows, romantic darkness, Tim Burton inspired, elegant decay',
    negativePrompt: 'bright, cheerful, modern, minimalist, sunny, colorful',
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
    id: 'minimalist-zen',
    name: 'minimalist-zen',
    displayName: 'Minimalist Zen',
    description: 'Clean, serene compositions with abundant white space, subtle textures, and Japanese-inspired simplicity.',
    category: 'standard',
    stylePrompt: 'minimalist zen aesthetic, abundant white space, clean composition, Japanese inspired simplicity, subtle textures, muted earth tones, peaceful atmosphere, wabi-sabi beauty, single focal point, negative space as design element, calm and meditative',
    negativePrompt: 'cluttered, busy, colorful, complex, detailed, ornate',
    colorPalette: { primary: '#f5f5f0', secondary: '#8b8b7a', accent: '#2c2c2c' },
    isPremium: false,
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
