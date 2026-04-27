# Semona's Dreams — Full Replication Guide

> **Last updated:** April 27, 2026  
> **Backed up by:** Abacus AI Agent  
> **Owner:** Antonio Villanueva (atone1977@yahoo.com)

---

## 1. What This App Is

**Semona's Dreams** is a book-to-cinematic-movie AI platform. Users upload (or create) a book, select a chapter, choose a visual aesthetic, and the AI generates a fully rendered cinematic short film — with AI-generated illustrations, character-voiced dialogue (screenplay format), scored music, and Ken Burns camera motion — in under 12 minutes.

The platform targets:
- **Indie authors** who need book trailers and visual content
- **Book lovers** who want to "watch" their favorite novels
- **Educators** bringing literature to life for students

**Business model:** Freemium with a $199 "Founding Member" lifetime deal, plus per-project credits and add-on purchases.

---

## 2. Tech Stack

| Layer | Technology | Version |
|---|---|---|
| Framework | Next.js (App Router) | 14.2.28 |
| Language | TypeScript | 5.x |
| React | React | 18.2.0 |
| Auth | NextAuth.js (JWT strategy, Credentials provider) | 4.24.11 |
| Database | PostgreSQL 17.9 | — |
| ORM | Prisma | 6.7.0 |
| CSS | Tailwind CSS | 3.3.3 |
| Animation | Framer Motion | 10.18.0 |
| Icons | Lucide React | 0.446.0 |
| File Storage | AWS S3 (presigned URLs) | @aws-sdk/client-s3 ^3.0 |
| Payments | Stripe (Checkout + Webhooks) | stripe npm |
| AI/LLM | Abacus AI (OpenAI-compatible API via ABACUSAI_API_KEY) | — |
| Video AI | Kling AI, Luma AI, Higgsfield (external APIs) | — |
| TTS | Edge-TTS (multi-voice screenplay dialogue) | — |
| Email | Abacus AI Notification API | — |
| Analytics | Google Analytics 4 | — |
| SMS | Twilio | — |
| PDF Gen | Abacus AI HTML2PDF API (Playwright-based) | — |
| Audio/Video | Abacus AI FFmpeg API | — |
| Package Mgr | Yarn (symlinked to /opt/hostedapp) | — |
| Hosting | Abacus AI App Platform | — |

---

## 3. Color Palette & Typography

### Colors (Tailwind custom)

```
gold-50:  #FDF8E8    gold-100: #FAF0C8    gold-200: #F5E08E
gold-300: #E8CC5A    gold-400: #D4AF37 ← PRIMARY ACCENT
gold-500: #B8972E    gold-600: #9A7B24    gold-700: #7C5F1A
gold-800: #5E4310    gold-900: #3F2706

platinum-50:  #F8F8F7    platinum-100: #F0EFEE    platinum-200: #E5E4E2
platinum-300: #D1D0CE    platinum-400: #B8B7B5 ← BODY TEXT
platinum-500: #9E9D9B    platinum-600: #7A7977    platinum-700: #5C5B5A
platinum-800: #3E3D3C    platinum-900: #1F1F1E

Background: #0a0a0a (near-black)
Cards/Panels: #111111
Borders: white/5 or white/10
Purple accents: purple-400 (premium/Studio features)
```

### Typography

| Usage | Font | Class |
|---|---|---|
| Body/UI | Inter | (Next.js default font) |
| Formal/Brand | Cormorant Garamond | `.font-formal` |
| Display/Hero | Playfair Display | `.font-display` |

### CSS Custom Utilities
- `.btn-primary-gold` — Gold gradient button with hover lift
- `.header-link-shimmer` — Shimmer hover effect on nav links
- `.header-gold-hover` — Gold text on hover
- `.avatar-gold-hover` — Gold ring glow on avatar hover
- `.hummingbird-icon` — Tiny inline hummingbird icon in buttons
- `.animate-slide-in-left` — Mobile nav slide-in
- Ken Burns keyframes: `kenBurns0` through `kenBurns3`

---

## 4. Full Page/Route Structure

### Public Pages
| Route | Description |
|---|---|
| `/` | Landing page (hero, how-it-works, features, testimonials, CTA) |
| `/login` | Email/password login |
| `/signup` | Registration (supports `?role=author` and `?invite=CODE`) |
| `/showcase` | Public gallery of generated cinematic videos |
| `/blog` | SEO blog with static articles |
| `/blog/[slug]` | Individual blog post |
| `/for-authors` | Author-specific landing page |
| `/founding-member` | $199 lifetime deal landing page |
| `/pricing` | Pricing tiers (toggle-controlled visibility) |
| `/compare` | Feature comparison |
| `/faq` | FAQ page |
| `/terms` | Terms of Service |
| `/privacy` | Privacy Policy |
| `/donate` | Donation page (Stripe) |
| `/donate/thank-you` | Post-donation thank you |
| `/early-access` | Legacy waitlist page |
| `/branding` | Brand guide |
| `/offline` | PWA offline fallback |
| `/comic/portland-heroes` | One-off comic showcase |
| `/account/delete` | GDPR/Play Store account deletion flow |

### Authenticated Pages
| Route | Description |
|---|---|
| `/dashboard` | User dashboard — projects, stats |
| `/books` | My uploaded books |
| `/books/[id]` | Book detail (chapters, characters, projects) |
| `/create` | New project wizard |
| `/projects/[id]` | Project detail/player |
| `/site-library` | Public domain books library |
| `/director` | Director Studio (advanced project controls) |
| `/snap` | Snap-a-Page (photograph → scene) |
| `/snap/[id]` | Snap project detail |
| `/full-movie` | Full movie projects list |
| `/full-movie/[id]` | Full movie detail |
| `/animated` | Animated stories list |
| `/animated/[id]` | Animated project detail |
| `/animated/new` | Create animated story |
| `/what-if` | Alternate storylines |
| `/what-if/[bookId]` | What-If for specific book |
| `/book-club` | Community book clubs |
| `/book-club/[id]` | Book club detail |
| `/challenges` | Creative challenges |
| `/challenges/[id]` | Challenge detail |
| `/workspace` | Collaboration workspaces |
| `/friends` | Social / messaging |
| `/profile` | User profile |
| `/profile/[id]` | Public profile |
| `/marketing` | Admin marketing tools |

### Admin Pages (role=admin only)
| Route | Description |
|---|---|
| `/admin/users` | User management + Settings (feature toggles) |
| `/admin/financials` | Revenue/financial dashboard |
| `/admin/ideas` | Feature ideas pipeline |
| `/admin/outreach` | CRM/outreach contacts |
| `/admin/social` | Social media content management |
| `/admin/social/assets` | Social media assets |
| `/admin/todos` | Admin task list |
| `/admin/video-compare` | Video provider comparison |

### Author Pages
| Route | Description |
|---|---|
| `/author` | Author dashboard |
| `/author/books` | Author's published books |
| `/author/upload` | Author book upload |
| `/author/chapter-drops` | Serial chapter releases |
| `/author/referrals` | Author referral program |

---

## 5. Database Models (Prisma)

44 models total:

```
User, Friendship, Message, SharedContent, Book, Project, Scene,
Character, VoiceConfig, Workspace, WorkspaceMember, WorkspaceAsset,
AssetVersion, AestheticEngine, CommunityBook, CommunityChapter,
UsageRecord, CreditTransaction, PricingTier, PlotPoint,
NarrativeBranch, ChapterDrop, AuthorSubscription, SavedAvatar,
UserLibrary, FamilyInvite, SceneRemix, AuthorChallenge,
ChallengeSubmission, SubmissionLike, AdminIdea, Referral,
AnimatedProject, AnimatedCharacter, IssueReport, AddOnPurchase,
Waitlist, FullMovie, FullMovieChapter, SocialPost, SocialTask,
OutreachContact, AdminTodo, SiteSetting, SnapProject
```

Key relationships:
- `User` → has many `Book`, `Project`, `Referral`, `Friendship`
- `Book` → has many `Project`, `Character`, `Chapter` (JSON)
- `Project` → has many `Scene`, has one `VoiceConfig`
- `Scene` → belongs to `Project`, has optional `SceneRemix`
- `SiteSetting` → key/value store for feature flags

Full schema: `prisma/schema.prisma`

---

## 6. Key Features

### Core Video Pipeline
1. **Chapter → Screenplay**: LLM analyzes chapter text, extracts characters, generates movie-script format dialogue with speaker labels and emotional cues
2. **Character Face Lock**: AI generates consistent character faces across all scenes
3. **Scene Generation**: Each scene gets AI-generated illustration with aesthetic-engine style prompts
4. **Multi-Voice TTS**: Edge-TTS with personality-matched voice casting, emotion-driven rate/pitch/volume
5. **Video Assembly**: FFmpeg API stitches scenes + audio + Ken Burns motion into final MP4
6. **Streaming Progress**: SSE (Server-Sent Events) with 15s heartbeats for real-time generation updates

### Aesthetic Engines
Pre-configured visual styles: Gothic Horror, Studio Ghibli, Photorealistic, Art Deco, Classic Cinema, Dark Fantasy, Cyberpunk, Watercolor, etc.

### Feature Flags (Admin-Controlled)
All secondary features are toggle-controlled via `SiteSetting` model:
- `pricing_page_enabled`, `feature_snap`, `feature_full_movie`, `feature_animated`
- `feature_showcase`, `feature_what_if`, `feature_challenges`
- `feature_book_club`, `feature_collab`, `feature_friends`
- `feature_blog`, `feature_faq`, `feature_compare`

Toggle in: Admin Panel → Settings tab

### Other Features
- Stripe payments (checkout, webhooks, customer portal)
- Google Analytics 4
- PWA with service worker + install prompt
- Referral system with credit rewards
- Family & Friends invite system (SMS via Twilio)
- Author portal with book publishing, chapter drops, subscriptions
- Social media content generation (admin)
- Automated email notifications (12+ types)
- Account deletion flow (GDPR/Play Store compliant)
- Android TWA (Trusted Web Activity) with `assetlinks.json`

---

## 7. Required Environment Variables

> ⚠️ **Values are NOT included.** Store separately and securely.

```env
# === Database ===
DATABASE_URL=                       # PostgreSQL connection string

# === Auth ===
NEXTAUTH_SECRET=                    # NextAuth JWT signing secret
# NEXTAUTH_URL is auto-set by Abacus AI platform

# === AI / LLM ===
ABACUSAI_API_KEY=                   # Abacus AI API key for LLM, image gen, TTS

# === AWS S3 (File Storage) ===
AWS_BUCKET_NAME=                    # S3 bucket name
AWS_FOLDER_PREFIX=                  # S3 key prefix
AWS_REGION=                         # e.g. us-west-2
AWS_PROFILE=                        # AWS credentials profile

# === Stripe (Payments) ===
STRIPE_SECRET_KEY=                  # Stripe secret key
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY= # Stripe publishable key (client-safe)
STRIPE_WEBHOOK_SECRET=              # Stripe webhook signing secret

# === Video AI Providers ===
KLING_ACCESS_KEY=                   # Kling AI access key
KLING_SECRET_KEY=                   # Kling AI secret key
LUMA_API_KEY=                       # Luma AI API key
SEGMIND_API_KEY=                    # Segmind API key

# === Google Analytics ===
NEXT_PUBLIC_GA_MEASUREMENT_ID=      # GA4 measurement ID

# === Twilio (SMS) ===
TWILIO_ACCOUNT_SID=                 # Twilio account SID
TWILIO_AUTH_TOKEN=                  # Twilio auth token
TWILIO_PHONE_NUMBER=                # Twilio phone number

# === Notifications (Abacus AI) ===
NOTIF_ID_WELCOME_EMAIL=
NOTIF_ID_MOVIE_PROJECT_COMPLETE=
NOTIF_ID_EARLY_ACCESS_WAITLIST_SIGNUP=
NOTIF_ID_AUTHOR_BOOK_UPLOAD=
NOTIF_ID_FRIENDS_FAMILY_INVITE=
NOTIF_ID_ONBOARDING_DRIP_EMAIL=
NOTIF_ID_NEW_AUTHOR_SIGNUP=
NOTIF_ID_NEW_ISSUE_REPORT=
NOTIF_ID_LINKEDIN_CONTENT_READY=
NOTIF_ID_DAILY_SOCIAL_MEDIA_TASKS=
NOTIF_ID_INACTIVE_USER_REENGAGEMENT=
NOTIF_ID_ABANDONED_PROJECT_RECOVERY=

# === Misc ===
CRON_SECRET=                        # Secret for cron job API auth
PLAY_STORE_SHA256_FINGERPRINT=      # Android TWA signing cert fingerprint
WEB_APP_ID=                         # Abacus AI web app ID
```

---

## 8. Seed Script Run Order

From `nextjs_space/scripts/`:

```bash
# 1. Main seed — creates admin user, default books, aesthetic engines, pricing tiers, site settings
yarn ts-node scripts/seed.ts

# 2. Public domain books (Gutenberg classics)
yarn ts-node scripts/public-domain-books.ts

# 3. Targeted Gutenberg chapters
yarn ts-node scripts/fetch-gutenberg-targeted.ts

# 4. Populate full book chapters
yarn ts-node scripts/populate-full-books.ts

# 5. Social media content hub (Aliana scripts)
yarn ts-node scripts/seed-aliana-scripts.ts

# 6. Safe seed (idempotent re-run)
yarn ts-node scripts/safe-seed.ts
```

---

## 9. Design Rules

1. **Dark theme only** — `#0a0a0a` background, no light mode
2. **Gold = action** — Primary CTAs, highlights, active states
3. **Purple = premium** — Studio features, VIP badges
4. **Minimal borders** — Use `border-white/5` or `white/10`, prefer shadows
5. **Font hierarchy**: Display headers (Playfair) → Section headers (Cormorant) → Body (Inter)
6. **10-year-old rule** — Every label, button, and flow should be understandable by a child
7. **Progressive disclosure** — Show 3 things, let power users discover 30
8. **Mobile-first** — All layouts must work on 375px+ screens
9. **Feature flags over deletion** — Hide features via SiteSetting, never remove routes
10. **Hummingbird logo everywhere** — Watermark backgrounds, button accents, loading states

---

## 10. Restore-from-Backup Instructions

### A. Restore Database

```bash
# Option 1: Plain SQL
psql "postgresql://USER:PASS@HOST:PORT/DBNAME" < backup_database.sql

# Option 2: Binary (recommended — faster, supports parallel restore)
pg_restore -d "postgresql://USER:PASS@HOST:PORT/DBNAME" --no-owner --no-privileges backup_database.dump
```

### B. Restore Application Code

```bash
# 1. Unzip the backup
unzip semonas-dreams-full-backup.zip -d semonas-dreams

# 2. Enter the project
cd semonas-dreams/nextjs_space

# 3. Install dependencies
yarn install

# 4. Create .env file with all required variables (see Section 7)
cp .env.example .env  # Then fill in values

# 5. Generate Prisma client
yarn prisma generate

# 6. Push schema to database (if starting fresh)
yarn prisma db push

# 7. Seed the database
yarn ts-node scripts/seed.ts

# 8. Run dev server
yarn dev
```

### C. Key Files to Verify After Restore
- `prisma/schema.prisma` — Database schema
- `.env` — All environment variables populated
- `public/manifest.json` — PWA config
- `public/.well-known/assetlinks.json` — Android TWA
- `middleware.ts` — Auth + canonical redirect logic

---

## 11. Domains

- **Primary:** `semonasdreams.com` (custom domain)
- **Secondary:** `semonasdreams.abacusai.app` (Abacus default, redirects to primary via middleware 301)
- **Canonical:** All SEO tags and sitemap point to `semonasdreams.com`

---

## 12. Important Architecture Notes

- **Screenplay format is the DEFAULT** for all video generation (`voiceMode = 'character_voices'`)
- **SSE streaming** with 15-second heartbeats prevents browser disconnects during generation
- **Aesthetic engines** are stored in the DB and resolved at generation time (project → book fallback)
- **Cloud storage only** — never save files to local filesystem
- **Feature flags** control nav visibility; routes themselves always exist
- **Admin account:** `atone1977@yahoo.com` (role: admin, isVIP: true)

---

*This document was auto-generated from the live codebase. For the most current state, always refer to the actual source code.*
