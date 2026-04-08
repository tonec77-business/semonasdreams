# Technical Architecture Document
## Patent Application: AI-Powered Literary-to-Cinematic Content Generation System

**Application Title:** System and Method for Automated Synchronization of AI-Generated Narration, Visual Assets, and Character-Consistent Video from Literary Source Material

**Applicant:** Semona's Dreams

**Filing Date:** March 15, 2026

---

## 1. ABSTRACT

A novel computer-implemented system and method for automatically transforming literary content (books, manuscripts, written narratives) into synchronized audio-visual cinematic presentations. The invention employs a multi-stage artificial intelligence pipeline that maintains character visual consistency across generated scenes, synchronizes AI-generated narration with visual content, applies configurable aesthetic styling engines, and enables branching narrative generation for alternative storyline visualization.

---

## 2. TECHNICAL FIELD

This invention relates to artificial intelligence systems, specifically to methods and apparatus for:
- Natural language processing of literary content
- AI-driven scene decomposition and analysis
- Character-consistent image generation across multiple frames
- Text-to-speech synthesis with multi-language support
- Automated audio-visual synchronization
- Branching narrative visualization

---

## 3. BACKGROUND OF THE INVENTION

### 3.1 Problem Statement

Traditional book-to-film adaptation requires extensive human creative labor, costing millions of dollars and taking years to produce. Existing AI image and video generation tools operate in isolation, lacking:

1. **Character Consistency:** Generated images of the same character vary dramatically in appearance across frames
2. **Narrative Coherence:** No automated understanding of plot structure, character arcs, or scene transitions
3. **Audio-Visual Synchronization:** Manual alignment of voiceover with visual content
4. **Stylistic Uniformity:** No mechanism to maintain consistent visual aesthetics across an entire production
5. **Alternative Narrative Exploration:** No system for visualizing "what-if" scenarios from key plot decision points

### 3.2 Prior Art Limitations

- **Static Image Generators (DALL-E, Midjourney):** Produce isolated images without temporal or character consistency
- **Video Generators (Runway, Pika):** Require explicit visual input; cannot process text-only source material
- **TTS Systems:** Operate independently without scene-aware timing or pacing
- **Traditional Animation Software:** Requires manual keyframing and character rigging

---

## 4. SUMMARY OF THE INVENTION

The present invention provides an integrated system comprising:

1. **Literary Analysis Engine:** Decomposes text into cinematically-viable scenes with extracted character descriptions, settings, and emotional tone

2. **Character Consistency Module:** Maintains persistent visual attributes for characters across all generated frames through a "Character Lock-In" mechanism

3. **Aesthetic Engine System:** Applies configurable visual style transforms (e.g., "Vintage Noir," "Cyberpunk Neon," "Hand-Drawn Sketch") uniformly across all generated imagery

4. **Multi-Language Narration Synthesizer:** Generates voice narration in 40+ languages with configurable voice characteristics, automatically synchronized to scene duration

5. **Multi-Provider Video Generation System:** Employs a failover chain of AI video providers (Higgsfield AI, Luma AI, Kling AI) with automatic Ken Burns motion fallback, ensuring resilient video generation without single-provider dependency

6. **Audio-Visual Assembly Pipeline:** Combines generated images or AI motion video clips with narration audio, applying cinematic crossfade transitions to create cohesive video output

7. **Branching Narrative Generator:** Identifies key plot decision points and generates alternative storyline visualizations

8. **Full Movie Mode:** Orchestrates multi-chapter video generation to produce feature-length cinematic presentations from entire books, with chapter-by-chapter assembly and unified output

---

## 5. DETAILED DESCRIPTION OF THE INVENTION

### 5.1 System Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────────┐
│                        LITERARY INPUT LAYER                              │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐     │
│  │    EPUB     │  │     PDF     │  │     TXT     │  │    DOCX     │     │
│  └──────┬──────┘  └──────┬──────┘  └──────┬──────┘  └──────┬──────┘     │
│         └────────────────┴────────────────┴────────────────┘            │
│                                  │                                       │
│                                  ▼                                       │
│                    ┌─────────────────────────┐                          │
│                    │   TEXT EXTRACTION &     │                          │
│                    │   CHAPTER SEGMENTATION  │                          │
│                    └────────────┬────────────┘                          │
└─────────────────────────────────┼───────────────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                    SCENE ANALYSIS ENGINE (LLM-Powered)                   │
│  ┌────────────────────────────────────────────────────────────────────┐ │
│  │  INPUT: Raw chapter text                                           │ │
│  │  PROCESS:                                                          │ │
│  │    1. Identify narrative segments suitable for visualization       │ │
│  │    2. Extract character appearances with physical descriptions     │ │
│  │    3. Determine setting/environment details                        │ │
│  │    4. Analyze emotional tone and lighting suggestions              │ │
│  │    5. Generate narration-optimized text summaries                  │ │
│  │  OUTPUT: Structured scene array with metadata                      │ │
│  └────────────────────────────────────────────────────────────────────┘ │
│                                                                          │
│  Scene Output Schema:                                                    │
│  {                                                                       │
│    "sceneIndex": number,                                                │
│    "visualPrompt": string,      // Detailed image generation prompt    │
│    "narration": string,         // Voice-over text                     │
│    "characters": string[],      // Character names in scene            │
│    "setting": string,           // Location description                │
│    "mood": string,              // Emotional tone                      │
│    "timeOfDay": string          // Lighting reference                  │
│  }                                                                       │
└─────────────────────────────────┬───────────────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                    CHARACTER CONSISTENCY MODULE                          │
│  ┌────────────────────────────────────────────────────────────────────┐ │
│  │  CHARACTER LOCK-IN SYSTEM                                          │ │
│  │                                                                    │ │
│  │  1. INITIAL GENERATION:                                            │ │
│  │     - First appearance triggers character description extraction   │ │
│  │     - LLM generates detailed physical attribute prompt:            │ │
│  │       "[Name]: [age] year old [gender], [ethnicity], [hair],      │ │
│  │        [eyes], [build], [distinctive features], [clothing style]" │ │
│  │                                                                    │ │
│  │  2. LOCK-IN MECHANISM:                                             │ │
│  │     - User reviews generated character image                       │ │
│  │     - "Lock" action stores character prompt + reference image      │ │
│  │     - Locked prompt becomes immutable template                     │ │
│  │                                                                    │ │
│  │  3. CONSISTENCY INJECTION:                                         │ │
│  │     - All subsequent scenes query character registry               │ │
│  │     - Locked character descriptions prepended to image prompts     │ │
│  │     - Format: "[Locked Description]. Scene: [Visual Prompt]"       │ │
│  │                                                                    │ │
│  │  DATABASE SCHEMA:                                                  │ │
│  │  Character {                                                       │ │
│  │    id, bookId, name, description, visualPrompt,                    │ │
│  │    referenceImageUrl, isLocked, lockedAt, lockedPrompt             │ │
│  │  }                                                                 │ │
│  └────────────────────────────────────────────────────────────────────┘ │
└─────────────────────────────────┬───────────────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                    AESTHETIC ENGINE SYSTEM                               │
│  ┌────────────────────────────────────────────────────────────────────┐ │
│  │  PURPOSE: Apply consistent visual styling across all images        │ │
│  │                                                                    │ │
│  │  PRESET ENGINES:                                                   │ │
│  │  ┌─────────────────┬─────────────────────────────────────────────┐ │ │
│  │  │ Engine Name     │ Style Prompt Injection                      │ │ │
│  │  ├─────────────────┼─────────────────────────────────────────────┤ │ │
│  │  │ Cinematic       │ "cinematic lighting, movie still, 35mm,    │ │ │
│  │  │                 │  shallow depth of field, dramatic shadows" │ │ │
│  │  ├─────────────────┼─────────────────────────────────────────────┤ │ │
│  │  │ Vintage Noir    │ "black and white, film noir, high contrast,│ │ │
│  │  │                 │  dramatic shadows, 1940s aesthetic"        │ │ │
│  │  ├─────────────────┼─────────────────────────────────────────────┤ │ │
│  │  │ Cyberpunk Neon  │ "neon lights, cyberpunk, rain-slicked,     │ │ │
│  │  │                 │  holographic, blade runner aesthetic"      │ │ │
│  │  ├─────────────────┼─────────────────────────────────────────────┤ │ │
│  │  │ Watercolor      │ "soft watercolor painting, gentle washes,  │ │ │
│  │  │                 │  artistic brushstrokes, dreamy quality"    │ │ │
│  │  ├─────────────────┼─────────────────────────────────────────────┤ │ │
│  │  │ Hand-Drawn      │ "pencil sketch, hand-drawn illustration,   │ │ │
│  │  │                 │  crosshatching, artistic linework"         │ │ │
│  │  ├─────────────────┼─────────────────────────────────────────────┤ │ │
│  │  │ Anime           │ "anime style, vibrant colors, cel-shaded,  │ │ │
│  │  │                 │  studio ghibli inspired"                   │ │ │
│  │  └─────────────────┴─────────────────────────────────────────────┘ │ │
│  │                                                                    │ │
│  │  CUSTOM ENGINE SUPPORT:                                            │ │
│  │  - Authors can define custom LoRA-style prompts                    │ │
│  │  - Custom prompts stored per-book in database                      │ │
│  │  - Applied identically to character lock-in injection              │ │
│  │                                                                    │ │
│  │  INJECTION FORMAT:                                                 │ │
│  │  Final Prompt = [Character Lock] + [Scene Prompt] + [Aesthetic]   │ │
│  └────────────────────────────────────────────────────────────────────┘ │
└─────────────────────────────────┬───────────────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                    IMAGE GENERATION ENGINE                               │
│  ┌────────────────────────────────────────────────────────────────────┐ │
│  │  MODEL: GPT-5.1 with image generation modality (RouteLLM API)      │ │
│  │  RESOLUTION: 1792x1024 (HD cinematic aspect ratio)                 │ │
│  │                                                                    │ │
│  │  PROMPT CONSTRUCTION:                                              │ │
│  │  ┌─────────────────────────────────────────────────────────────┐   │ │
│  │  │ PREFIX: "Create a highly detailed, photorealistic image."  │   │ │
│  │  │                                                             │   │ │
│  │  │ CHARACTER BLOCK (if locked characters present):             │   │ │
│  │  │ "The following characters MUST appear exactly as described: │   │ │
│  │  │  [Character 1 locked prompt]. [Character 2 locked prompt]." │   │ │
│  │  │                                                             │   │ │
│  │  │ SCENE BLOCK:                                                │   │ │
│  │  │ "Scene: [Visual prompt from scene analysis]"                │   │ │
│  │  │                                                             │   │ │
│  │  │ AESTHETIC BLOCK:                                            │   │ │
│  │  │ "Style: [Aesthetic engine prompt injection]"                │   │ │
│  │  │                                                             │   │ │
│  │  │ SUFFIX: "Cinematic composition, professional quality."      │   │ │
│  │  └─────────────────────────────────────────────────────────────┘   │ │
│  │                                                                    │ │
│  │  OUTPUT: High-resolution image URL stored in Scene record          │ │
│  └────────────────────────────────────────────────────────────────────┘ │
└─────────────────────────────────┬───────────────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                    NARRATION SYNTHESIS ENGINE                            │
│  ┌────────────────────────────────────────────────────────────────────┐ │
│  │  TECHNOLOGY: Microsoft Edge Neural TTS                             │ │
│  │                                                                    │ │
│  │  CAPABILITIES:                                                     │ │
│  │  - 40+ languages supported                                         │ │
│  │  - 80+ distinct voice profiles                                     │ │
│  │  - Configurable parameters: pitch, rate, style                     │ │
│  │                                                                    │ │
│  │  VOICE CONFIGURATION SCHEMA:                                       │ │
│  │  VoiceConfig {                                                     │ │
│  │    voiceName: string,      // e.g., "en-US-AriaNeural"            │ │
│  │    language: string,       // ISO language code                    │ │
│  │    style: string,          // e.g., "narrative", "dramatic"       │ │
│  │    pitch: number,          // -50 to +50 semitones                │ │
│  │    rate: number            // 0.5x to 2.0x speed                  │ │
│  │  }                                                                 │ │
│  │                                                                    │ │
│  │  LANGUAGE AUTO-DETECTION:                                          │ │
│  │  - System analyzes source text script patterns                     │ │
│  │  - Automatically suggests appropriate voice based on:              │ │
│  │    - Character set detection (Latin, Cyrillic, CJK, Arabic, etc.) │ │
│  │    - Common word pattern matching                                  │ │
│  │    - N-gram frequency analysis                                     │ │
│  │                                                                    │ │
│  │  PROCESSING FLOW:                                                  │ │
│  │  1. Receive narration text for scene                               │ │
│  │  2. Apply voice configuration                                      │ │
│  │  3. Generate audio buffer via TTS API                              │ │
│  │  4. Upload to cloud storage (S3)                                   │ │
│  │  5. Store public URL in scene record                               │ │
│  │  6. Calculate audio duration for video timing                      │ │
│  └────────────────────────────────────────────────────────────────────┘ │
└─────────────────────────────────┬───────────────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                    MULTI-PROVIDER VIDEO GENERATION ENGINE                │
│  ┌────────────────────────────────────────────────────────────────────┐ │
│  │  FAILOVER CHAIN (tried in order):                                  │ │
│  │                                                                    │ │
│  │  1. HIGGSFIELD AI (via Segmind API)                                │ │
│  │     - Image-to-video generation                                    │ │
│  │     - Direct binary response (~150s)                               │ │
│  │     - Uploaded to S3 for delivery                                  │ │
│  │                                                                    │ │
│  │  2. LUMA AI (Ray Flash 2)                                          │ │
│  │     - 720p, 5-second clips                                         │ │
│  │     - Async generation with polling                                │ │
│  │     - ~$0.24 per clip                                              │ │
│  │                                                                    │ │
│  │  3. KLING AI (via JWT authentication)                              │ │
│  │     - Image-to-video with motion control                           │ │
│  │     - Async generation with polling                                │ │
│  │                                                                    │ │
│  │  4. KEN BURNS FALLBACK                                             │ │
│  │     - Applied if all AI providers fail for a scene                 │ │
│  │     - Cinematic pan/zoom on static image                           │ │
│  │     - Zero additional cost                                         │ │
│  │                                                                    │ │
│  │  ACCESS TIERS:                                                     │ │
│  │  - Storyteller: Ken Burns cinematic only                           │ │
│  │  - Visionary: AI motion (10/month cap)                             │ │
│  │  - Studio: Unlimited AI motion                                     │ │
│  └────────────────────────────────────────────────────────────────────┘ │
└─────────────────────────────────┬───────────────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                    AUDIO-VISUAL SYNCHRONIZATION ENGINE                   │
│  ┌────────────────────────────────────────────────────────────────────┐ │
│  │  CORE INNOVATION: Automated timing alignment without manual input  │ │
│  │                                                                    │ │
│  │  SYNCHRONIZATION ALGORITHM:                                        │ │
│  │                                                                    │ │
│  │  FOR EACH SCENE (i = 0 to N):                                      │ │
│  │    1. Retrieve audio_duration[i] from TTS generation metadata      │ │
│  │    2. Set image_display_duration[i] = audio_duration[i]            │ │
│  │    3. Add transition_buffer = 0.5 seconds                          │ │
│  │    4. Calculate scene_start_time[i] = SUM(previous durations)      │ │
│  │                                                                    │ │
│  │  MOTION EFFECTS (Ken Burns):                                       │ │
│  │  - Applied to paid tier ("Cinematic") videos                       │ │
│  │  - Parameters per scene:                                           │ │
│  │    - zoom_start: 1.0 to 1.1 (random)                              │ │
│  │    - zoom_end: 1.05 to 1.15 (random, > zoom_start)                │ │
│  │    - pan_direction: calculated from scene mood                     │ │
│  │                                                                    │ │
│  │  FFMPEG ASSEMBLY COMMAND CONSTRUCTION:                             │ │
│  │  ┌─────────────────────────────────────────────────────────────┐   │ │
│  │  │ ffmpeg -i image_0.jpg -i audio_0.mp3 -i image_1.jpg ...     │   │ │
│  │  │   -filter_complex "                                         │   │ │
│  │  │     [0:v]scale=1920:1080,zoompan=z='1+0.001*in':d=300[v0];  │   │ │
│  │  │     [2:v]scale=1920:1080,zoompan=z='1+0.001*in':d=250[v1];  │   │ │
│  │  │     [v0][v1]concat=n=N:v=1:a=0[outv];                       │   │ │
│  │  │     [1:a][3:a]concat=n=N:v=0:a=1[outa]                      │   │ │
│  │  │   " -map "[outv]" -map "[outa]" output.mp4                  │   │ │
│  │  └─────────────────────────────────────────────────────────────┘   │ │
│  │                                                                    │ │
│  │  TRANSITION TYPES:                                                 │ │
│  │  - Crossfade (0.5s default)                                        │ │
│  │  - Fade to black (dramatic scenes)                                 │ │
│  │  - Direct cut (action sequences)                                   │ │
│  └────────────────────────────────────────────────────────────────────┘ │
└─────────────────────────────────┬───────────────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                    BRANCHING NARRATIVE SYSTEM                            │
│  ┌────────────────────────────────────────────────────────────────────┐ │
│  │  NOVEL FEATURE: "What If" Alternative Storyline Visualization      │ │
│  │                                                                    │ │
│  │  PLOT POINT IDENTIFICATION:                                        │ │
│  │  - LLM analyzes chapter text for decision points                   │ │
│  │  - Decision types classified:                                      │ │
│  │    - CHOICE: Character makes explicit decision                     │ │
│  │    - CONFLICT: Two opposing forces/characters                      │ │
│  │    - REVELATION: Information that changes trajectory               │ │
│  │    - TURNING_POINT: Major plot shift                               │ │
│  │  - Stakes level assessed: LOW, MEDIUM, HIGH, CRITICAL              │ │
│  │                                                                    │ │
│  │  ALTERNATIVE GENERATION:                                           │ │
│  │  For each identified plot point, LLM generates 2-4 alternatives:   │ │
│  │  {                                                                 │ │
│  │    "title": "Alternative scenario title",                         │ │
│  │    "premise": "What if [alternative condition]?",                 │ │
│  │    "consequence": "Brief description of altered outcome"          │ │
│  │  }                                                                 │ │
│  │                                                                    │ │
│  │  BRANCH VIDEO GENERATION PIPELINE:                                 │ │
│  │  1. User selects plot point + alternative premise                  │ │
│  │  2. LLM rewrites narrative segment (300-500 words)                 │ │
│  │  3. Scene analysis on rewritten text                               │ │
│  │  4. Image generation with same character locks + aesthetic         │ │
│  │  5. TTS generation with same voice config                          │ │
│  │  6. Video assembly                                                 │ │
│  │                                                                    │ │
│  │  SOCIAL FEATURES:                                                  │ │
│  │  - Branch videos are shareable                                     │ │
│  │  - Like/view tracking                                              │ │
│  │  - Community exploration of alternatives                           │ │
│  └────────────────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 6. CLAIMS

### Independent Claims

**Claim 1:** A computer-implemented method for generating synchronized audio-visual content from literary source material, comprising:
- (a) receiving digital text content representing a literary work;
- (b) analyzing said text content using a large language model to identify discrete visual scenes, extracting for each scene: visual description, narration text, character appearances, setting, and emotional tone;
- (c) maintaining a character consistency registry storing locked visual descriptions for recurring characters;
- (d) generating images for each identified scene by constructing prompts that incorporate locked character descriptions, scene visual descriptions, and aesthetic style parameters;
- (e) synthesizing audio narration for each scene using text-to-speech;
- (f) automatically synchronizing image display duration to match corresponding audio narration duration;
- (g) assembling a video output by concatenating images with synchronized audio, applying transition effects.

**Claim 2:** A system for literary-to-cinematic content generation, comprising:
- a text extraction module configured to process multiple document formats;
- a scene analysis engine powered by large language model inference;
- a character consistency database storing visual attribute prompts;
- an image generation interface with prompt construction logic;
- a text-to-speech synthesis module with multi-language support;
- a video assembly engine implementing automatic audio-visual timing;
- a user interface for character lock-in and aesthetic selection.

**Claim 3:** A method for generating alternative narrative visualizations from literary content, comprising:
- (a) analyzing narrative text to identify plot decision points;
- (b) classifying decision points by type and stakes level;
- (c) generating alternative scenario premises for selected decision points;
- (d) rewriting narrative segments according to alternative premises;
- (e) processing rewritten narratives through the video generation pipeline of Claim 1;
- (f) storing and presenting alternative videos as branching narrative options.

### Dependent Claims

**Claim 4:** The method of Claim 1, wherein the character consistency registry further comprises:
- storing a reference image for each locked character;
- enabling user modification of character descriptions before locking;
- supporting regeneration of character appearances until satisfactory.

**Claim 5:** The method of Claim 1, wherein the aesthetic style parameters comprise:
- a selection from preset aesthetic engines including cinematic, vintage noir, cyberpunk, watercolor, hand-drawn, and anime styles;
- support for user-defined custom aesthetic prompts.

**Claim 6:** The system of Claim 2, wherein the text-to-speech synthesis module:
- supports 40 or more languages;
- provides configurable voice parameters including pitch, rate, and style;
- automatically detects source text language for voice recommendation.

**Claim 7:** The method of Claim 3, wherein the plot decision points are classified into categories comprising:
- character choice decisions;
- conflict between opposing forces;
- revelations altering narrative trajectory;
- major turning points in plot.

---

## 7. TECHNICAL ADVANTAGES

| Feature | Prior Art | Present Invention |
|---------|-----------|-------------------|
| Character Consistency | None (each image independent) | Lock-in system with persistent prompts |
| Narrative Understanding | Manual scene breakdown | Automated LLM scene analysis |
| Audio-Visual Sync | Manual alignment | Automatic duration matching |
| Style Consistency | Per-image styling | Global aesthetic engine injection |
| Alternative Narratives | Not available | Branching "What If" generation |
| Multi-language Support | Limited | 40+ languages, auto-detection |

---

## 8. IMPLEMENTATION DETAILS

### 8.1 Technology Stack

- **Frontend:** Next.js 14, React 18, TypeScript, Tailwind CSS
- **Backend:** Next.js API Routes, Prisma ORM
- **Database:** PostgreSQL
- **AI Models:** GPT-4.1 (analysis), GPT-5.1 (image generation via RouteLLM API)
- **Video Generation:** Multi-provider failover: Higgsfield AI (Segmind), Luma AI (Ray Flash 2), Kling AI
- **TTS:** Microsoft Edge Neural TTS (msedge-tts)
- **Video Processing:** FFmpeg via cloud API (Abacus)
- **Storage:** AWS S3 with presigned URLs

### 8.2 Data Models

```typescript
// Core entities supporting the invention
interface Book {
  id: string;
  title: string;
  content: string;
  chapters: string[];
  aestheticEngine?: string;
  customLoraPrompt?: string;
}

interface Character {
  id: string;
  bookId: string;
  name: string;
  description: string;
  visualPrompt: string;
  isLocked: boolean;
  lockedPrompt?: string;
  referenceImageUrl?: string;
}

interface Scene {
  id: string;
  projectId: string;
  sceneIndex: number;
  visualPrompt: string;
  narration: string;
  imageUrl?: string;
  audioUrl?: string;
  duration?: number;
}

interface PlotPoint {
  id: string;
  bookId: string;
  chapterIndex: number;
  title: string;
  description: string;
  decisionType: 'choice' | 'conflict' | 'revelation' | 'turning_point';
  stakesLevel: 'low' | 'medium' | 'high' | 'critical';
  alternatives: AlternativeScenario[];
}

interface NarrativeBranch {
  id: string;
  plotPointId: string;
  userId: string;
  title: string;
  premise: string;
  rewrittenText?: string;
  scenes: Scene[];
  videoUrl?: string;
  status: 'draft' | 'generating' | 'ready' | 'video_ready';
}
```

### 8.3 API Endpoints

| Endpoint | Method | Purpose |
|----------|--------|--------|
| `/api/projects/[id]/generate` | POST | Master video generation pipeline |
| `/api/projects/[id]/analyze` | POST | Scene analysis phase |
| `/api/projects/[id]/generate-images` | POST | Image generation phase |
| `/api/projects/[id]/generate-audio` | POST | TTS narration phase |
| `/api/projects/[id]/assemble-video` | POST | Video assembly phase |
| `/api/books/[id]/plot-points` | GET/POST | Plot point management |
| `/api/branches/[id]/generate` | POST | Branch video generation |

---

## 9. FIGURES

**Figure 1:** System Architecture Block Diagram (see Section 5.1)

**Figure 2:** Character Lock-In User Flow
```
[Generate Initial] → [Review Image] → [Modify Description?] 
        ↓                                    ↓
   [Lock Character] ←──── [Regenerate] ←────┘
        ↓
   [Stored in Registry]
        ↓
   [Applied to All Future Scenes]
```

**Figure 3:** Video Generation Pipeline Sequence
```
[Text Input] → [Scene Analysis] → [Character Lock Injection]
                                          ↓
[Final Video] ← [Assembly] ← [TTS Audio] ← [Image Generation]
```

**Figure 4:** Branching Narrative Flow
```
[Chapter Text] → [Plot Point Detection] → [Alternative Generation]
                                                  ↓
[Video Library] ← [Branch Video] ← [User Selection]
```

---

## 10. GLOSSARY

- **Character Lock-In:** The process of finalizing a character's visual description to ensure consistency across all generated images
- **Aesthetic Engine:** A configurable style preset that applies uniform visual characteristics to all generated imagery
- **Scene Analysis:** LLM-powered decomposition of narrative text into discrete visual scenes
- **Plot Point:** A identified moment in the narrative where the story could diverge based on different decisions
- **Narrative Branch:** An alternative storyline generated from a specific plot point with a different premise

---

## 11. INVENTOR DECLARATION

I hereby declare that I am the original inventor of the system and methods described herein, that this specification is accurate to the best of my knowledge, and that the invention is novel and non-obvious over the prior art.

**Date:** March 15, 2026

**Signature:** _______________________

---

*This document is prepared for patent application purposes and contains proprietary technical information.*
