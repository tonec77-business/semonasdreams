import { prisma } from '../lib/prisma';

/**
 * Seeds the 4 Aliana "Book-to-Movie Show" Week 1 scripts into the Social Hub
 * as draft SocialPost records so Antonio can manage them in /admin/social.
 *
 * Dropped Fourth Wing — Rebecca Yarros is aggressive about IP.
 * Episodes: Dracula, Gatsby, Frankenstein, Alice in Wonderland (replaced ACOTAR — SJM is also aggressive).
 */

interface EpisodeScript {
  episodeNumber: number;
  book: string;
  emoji: string;
  audience: string;
  hookText: string;
  setupText: string;
  brollBeats: string[];
  reveal: string;
  verdictText: string;
  verdictScore: string;
  ctaText: string;
  tiktokCaption: string;
  reelsCaption: string;
  shortsCaption: string;
  hashtags: string;
}

const episodes: EpisodeScript[] = [
  {
    episodeNumber: 1,
    book: 'Dracula',
    emoji: '🧛',
    audience: 'Horror fans, classic lit readers, gothic aesthetics crowd',
    hookText: 'I gave a 129-year-old horror novel to an AI. It got DARK.',
    setupText: "Bram Stoker's Dracula. Chapter 2. Jonathan Harker arrives at the castle. I set the aesthetic to Gothic Noir and told the AI: make it terrifying.",
    brollBeats: [
      'Carriage racing through Carpathian mountains at night',
      'Wolves howling, torches flickering',
      'The castle silhouette against a blood moon',
      'Massive wooden doors creaking open',
      "Dracula's pale face emerging from shadow",
      "Harker's terrified reaction",
    ],
    reveal: 'The carriage ride. The wolves. The CASTLE. And then — him. The count. Standing in the doorway, candlelight flickering. Absolute nightmare fuel. And zero budget.',
    verdictText: "Ten out of ten. I'm not sleeping tonight. The AI nailed Victorian horror.",
    verdictScore: '10/10 SHIVERS 👻',
    ctaText: 'What classic should I resurrect next? Drop it below.',
    tiktokCaption: 'I gave an AI a 129-year-old horror novel and it got DARK 🧛 Link in bio. #booktok #classicbooks #dracula #aimovie #gothichorror #bookstagram',
    reelsCaption: 'Bram Stoker wrote Dracula in 1897. I turned Chapter 2 into a cinematic horror scene in 12 minutes. Link in bio to try your own book at Semona\'s Dreams. #booktok #horrorbooks #classicliterature #aistorytelling',
    shortsCaption: 'Dracula (1897) → 2026 cinematic movie, generated in 12 minutes. Try it free at SemonasDreams.com #Shorts #Dracula #AIVideo #BookTok',
    hashtags: '#booktok #dracula #classicbooks #aimovie #gothichorror #bookstagram #horrorbooks #classicliterature',
  },
  {
    episodeNumber: 2,
    book: 'The Great Gatsby',
    emoji: '🥂',
    audience: 'Literary fiction fans, AP English kids, Jazz Age aesthetic crowd',
    hookText: "I turned Gatsby into a movie. And Leonardo DiCaprio can't sue me.",
    setupText: 'Chapter 3 — the party scene. Hundreds of guests, champagne, jazz, that green light across the bay. I set aesthetic to Art Deco Cinematic. Let it cook.',
    brollBeats: [
      'Aerial of the Gatsby mansion at night, lit up like a dream',
      'Jazz band, saxophonist mid-solo',
      'Crowds of flappers and men in tuxedos dancing',
      'Gatsby himself, champagne glass raised, watching from a balcony',
      'The green light pulsing across the water',
      'Daisy stepping out of a car',
    ],
    reveal: 'The mansion. The jazz band. The champagne towers. Gatsby on the balcony. That green light. Every visual Fitzgerald wrote — now real.',
    verdictText: "Eight out of ten. Docked two points because the AI doesn't quite get Gatsby's tragic loneliness yet — but visually? Stunning.",
    verdictScore: '8/10 🥂',
    ctaText: "English teachers — are you watching this? Comment 'yes' if you'd use this in class.",
    tiktokCaption: 'I turned Gatsby into a movie and Leo cannot sue me 🥂 #booktok #gatsby #classicbooks #aimovie #artdeco #englishteacher #bookstagram',
    reelsCaption: 'The Great Gatsby (1925) → a full cinematic scene generated in minutes. Fitzgerald\'s words, actual visuals. Link in bio to try it. #booktok #classicliterature #aistorytelling #gatsby',
    shortsCaption: 'The Great Gatsby Chapter 3 party scene → AI-generated cinematic movie. Try your own book at SemonasDreams.com #Shorts #Gatsby #AIVideo',
    hashtags: '#booktok #gatsby #classicbooks #aimovie #artdeco #englishteacher #bookstagram #classicliterature',
  },
  {
    episodeNumber: 3,
    book: 'Frankenstein',
    emoji: '⚡',
    audience: 'Horror fans, sci-fi nerds, Mary Shelley / feminist lit crowd',
    hookText: 'Mary Shelley wrote this in 1818. I turned it into a movie in 12 minutes.',
    setupText: 'Chapter 5 — the creation scene. Victor in his lab, the storm, the lightning, the moment the monster opens its eyes. Aesthetic: Gothic Horror. Hit go.',
    brollBeats: [
      "Victor's lab, candles flickering, storm outside",
      'Lightning striking the tower',
      'Close-up: machinery, tubes, electricity sparking',
      "The creature's body on the table, sheet draped over it",
      'The eyes snap open — yellow, watery, terrifying',
      "Victor's horrified reaction, backing away",
    ],
    reveal: "The lab. The storm. The lightning. The moment those yellow eyes opened. Victor's face when he realized what he'd done. Chills. Literal chills.",
    verdictText: 'Nine out of ten. Mary Shelley would be PROUD. Also terrified. But proud.',
    verdictScore: '9/10 ⚡',
    ctaText: "What's the scariest book I should do next? Stephen King? Shirley Jackson? Tell me.",
    tiktokCaption: 'Mary Shelley wrote this in 1818. I made it a movie in 12 minutes ⚡ #booktok #frankenstein #maryshelley #classicbooks #aimovie #horror #gothichorror',
    reelsCaption: 'Frankenstein (1818) → AI-generated cinematic horror. The creation scene, the lightning, those yellow eyes. All from the original text. Link in bio. #booktok #classicliterature #horrorbooks #maryshelley',
    shortsCaption: 'Frankenstein Chapter 5 creation scene → AI cinematic horror. Mary Shelley would be proud. Try your own book at SemonasDreams.com #Shorts #Frankenstein #AIVideo',
    hashtags: '#booktok #frankenstein #maryshelley #classicbooks #aimovie #horror #gothichorror #classicliterature',
  },
  {
    episodeNumber: 4,
    book: 'Alice in Wonderland',
    emoji: '🫖',
    audience: 'Classic lit fans, fantasy crowd, aesthetic-lovers, teachers',
    hookText: "I let an AI adapt Alice in Wonderland. It's somehow weirder than the original.",
    setupText: "Lewis Carroll, 1865. Chapter 7 — the Mad Tea Party. I set the aesthetic to Whimsical Surreal and asked the AI: give me a fever dream.",
    brollBeats: [
      'Alice tumbling through a spiral of floating objects',
      "The Mad Hatter's tea table — teapots, cakes, chaos",
      "The March Hare mid-leap, knocking over a cup",
      "The Dormouse asleep in a teapot",
      'Oversized flowers whispering in a garden',
      'The Cheshire Cat grin materializing in midair',
    ],
    reveal: "The spiral. The tea table. The Hatter. The Hare. That Cheshire grin appearing out of nothing. Every nonsensical word Carroll wrote — rendered in impossible color.",
    verdictText: "Nine out of ten. I'm a little scared. But it's ART.",
    verdictScore: '9/10 🫖',
    ctaText: "What's your favorite childhood book? Tell me and I'll adapt it.",
    tiktokCaption: 'I let AI adapt Alice in Wonderland and it got WEIRD 🫖 #booktok #aliceinwonderland #classicbooks #aimovie #whimsical #fantasy #bookstagram',
    reelsCaption: "Lewis Carroll's Mad Tea Party → a cinematic fever dream in 12 minutes. The Cheshire Cat grin alone is worth it. Link in bio. #booktok #classicliterature #fantasy #aistorytelling",
    shortsCaption: 'Alice in Wonderland Mad Tea Party → AI cinematic fever dream. Try your own book at SemonasDreams.com #Shorts #AliceInWonderland #AIVideo',
    hashtags: '#booktok #aliceinwonderland #classicbooks #aimovie #whimsical #fantasy #bookstagram #classicliterature',
  },
];

function buildCaption(ep: EpisodeScript): string {
  return `📘 EPISODE ${ep.episodeNumber}: ${ep.book} ${ep.emoji}\n\n🎯 Audience: ${ep.audience}\n\n━━━━━━━━━━━━━━━━━━━━━━━━\n🎬 FULL SCRIPT (50-60 sec vertical)\n━━━━━━━━━━━━━━━━━━━━━━━━\n\n[0:00-0:05] HOOK\nAliana on screen | Overlay: "${ep.book.toUpperCase()} → A MOVIE ${ep.emoji}"\nALIANA: "${ep.hookText}"\n\n[0:05-0:15] SETUP\nALIANA: "${ep.setupText}"\n\n[0:15-0:45] THE REVEAL (B-roll only, Aliana VO)\nB-roll beats:\n${ep.brollBeats.map((b, i) => `  ${i + 1}. ${b}`).join('\n')}\n\nALIANA (VO): "${ep.reveal}"\n\n[0:45-0:55] VERDICT\nOverlay: "${ep.verdictScore}"\nALIANA: "${ep.verdictText}"\n\n[0:55-1:00] CTA\nOverlay: SEMONASDREAMS.COM\nALIANA: "${ep.ctaText}"\n\n━━━━━━━━━━━━━━━━━━━━━━━━\n📱 PLATFORM CAPTIONS\n━━━━━━━━━━━━━━━━━━━━━━━━\n\nTIKTOK:\n${ep.tiktokCaption}\n\nINSTAGRAM REELS:\n${ep.reelsCaption}\n\nYOUTUBE SHORTS:\n${ep.shortsCaption}`;
}

function buildNotes(ep: EpisodeScript): string {
  return `Production checklist for Ep ${ep.episodeNumber} (${ep.book}):\n1. Generate ${ep.book} movie in Semona's Dreams — pick 6 best cinematic frames matching the B-roll beats\n2. Paste HOOK + SETUP + VERDICT + CTA into HeyGen with Aliana avatar\n3. Edit in CapCut: Aliana hook @ 0:00, B-roll montage @ 0:15 (Aliana VO continues), Aliana verdict @ 0:45, CTA @ 0:55\n4. Export 1080x1920 vertical @ 30fps\n5. Upload natively to TikTok + Reels + Shorts (NO watermarks)\n6. Post at 6pm Pacific`;
}

async function main() {
  console.log('🎬 Seeding Aliana Week 1 scripts into Social Hub...');

  // Compute scheduled dates: Monday-Thursday next week at 6pm Pacific (1am UTC next day)
  const now = new Date();
  const daysUntilMonday = (1 - now.getDay() + 7) % 7 || 7; // days until next Monday
  const nextMonday = new Date(now);
  nextMonday.setDate(now.getDate() + daysUntilMonday);
  nextMonday.setHours(18, 0, 0, 0); // 6pm local time

  for (const ep of episodes) {
    const scheduledDate = new Date(nextMonday);
    scheduledDate.setDate(nextMonday.getDate() + (ep.episodeNumber - 1));

    const caption = buildCaption(ep);
    const notes = buildNotes(ep);
    const imagePrompt = `Cinematic key frame for ${ep.book} — ${ep.brollBeats[0]}. Dramatic lighting, film-like composition, rich colors, high production value, 9:16 vertical aspect ratio.`;

    // Check if already exists to avoid duplicates
    const existing = await prisma.socialPost.findFirst({
      where: {
        caption: { contains: `EPISODE ${ep.episodeNumber}: ${ep.book}` },
      },
    });

    if (existing) {
      await prisma.socialPost.update({
        where: { id: existing.id },
        data: {
          platform: 'tiktok',
          postType: 'tiktok_video',
          caption,
          hashtags: ep.hashtags,
          imagePrompt,
          notes,
          scheduledFor: scheduledDate,
          status: 'draft',
        },
      });
      console.log(`✓ Updated Ep ${ep.episodeNumber}: ${ep.book}`);
    } else {
      await prisma.socialPost.create({
        data: {
          platform: 'tiktok',
          postType: 'tiktok_video',
          caption,
          hashtags: ep.hashtags,
          imagePrompt,
          notes,
          scheduledFor: scheduledDate,
          status: 'draft',
        },
      });
      console.log(`✓ Created Ep ${ep.episodeNumber}: ${ep.book}`);
    }
  }

  console.log(`\n✅ Done. ${episodes.length} scripts loaded into the Social Hub.`);
  console.log('📍 View them at: /admin/social (Posts tab)');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
