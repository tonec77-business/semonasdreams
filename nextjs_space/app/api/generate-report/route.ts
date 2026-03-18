import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

async function generatePdf(htmlContent: string, filename: string): Promise<NextResponse> {
  // Step 1: Create PDF request
  const createResponse = await fetch('https://apps.abacus.ai/api/createConvertHtmlToPdfRequest', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      deployment_token: process.env.ABACUSAI_API_KEY,
      html_content: htmlContent,
      pdf_options: { format: 'A4', print_background: true, margin: { top: '40px', bottom: '40px', left: '40px', right: '40px' } },
    }),
  });

  if (!createResponse.ok) {
    return NextResponse.json({ error: 'Failed to create PDF request' }, { status: 500 });
  }

  const { request_id } = await createResponse.json();
  if (!request_id) {
    return NextResponse.json({ error: 'No request ID' }, { status: 500 });
  }

  // Step 2: Poll for completion
  let attempts = 0;
  while (attempts < 120) {
    await new Promise(r => setTimeout(r, 1500));
    const statusRes = await fetch('https://apps.abacus.ai/api/getConvertHtmlToPdfStatus', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ request_id, deployment_token: process.env.ABACUSAI_API_KEY }),
    });
    const statusResult = await statusRes.json();
    if (statusResult?.status === 'SUCCESS' && statusResult?.result?.result) {
      const pdfBuffer = Buffer.from(statusResult.result.result, 'base64');
      return new NextResponse(pdfBuffer, {
        headers: {
          'Content-Type': 'application/pdf',
          'Content-Disposition': `attachment; filename="${filename}"`,
        },
      });
    } else if (statusResult?.status === 'FAILED') {
      return NextResponse.json({ error: 'PDF generation failed' }, { status: 500 });
    }
    attempts++;
  }
  return NextResponse.json({ error: 'PDF generation timed out' }, { status: 500 });
}

const COMPETITIVE_ANALYSIS_HTML = `
<!DOCTYPE html>
<html><head><style>
  body { font-family: 'Georgia', serif; color: #1a1a1a; line-height: 1.7; padding: 20px; }
  h1 { color: #0a0a0a; font-size: 28px; border-bottom: 3px solid #D4AF37; padding-bottom: 10px; margin-bottom: 30px; }
  h2 { color: #333; font-size: 20px; margin-top: 30px; border-left: 4px solid #D4AF37; padding-left: 12px; }
  h3 { color: #555; font-size: 16px; margin-top: 20px; }
  .gold { color: #D4AF37; font-weight: bold; }
  .competitor { background: #f8f6f0; border-radius: 8px; padding: 16px; margin: 12px 0; border-left: 3px solid #ccc; }
  .competitor.highlight { border-left-color: #D4AF37; background: #fdf9f0; }
  .badge { display: inline-block; padding: 2px 8px; border-radius: 4px; font-size: 11px; font-weight: bold; margin-left: 8px; }
  .badge-ai { background: #e8d5f5; color: #6b21a8; }
  .badge-creator { background: #d5f5e3; color: #166534; }
  .badge-video { background: #dbeafe; color: #1e40af; }
  .advantage { background: linear-gradient(135deg, #fdf9f0 0%, #f0ead6 100%); border: 1px solid #D4AF37; border-radius: 8px; padding: 16px; margin: 10px 0; }
  .footer { margin-top: 40px; padding-top: 20px; border-top: 2px solid #D4AF37; text-align: center; color: #888; font-size: 12px; }
  table { width: 100%; border-collapse: collapse; margin: 15px 0; }
  th { background: #0a0a0a; color: #D4AF37; padding: 10px; text-align: left; font-size: 13px; }
  td { padding: 10px; border-bottom: 1px solid #eee; font-size: 13px; }
  tr:nth-child(even) td { background: #fafafa; }
  ul { padding-left: 20px; }
  li { margin-bottom: 6px; font-size: 14px; }
</style></head><body>

<h1>&#127916; Semona's Dreams &mdash; Competitive Landscape Analysis</h1>
<p style="color:#666; font-style:italic;">Prepared for Semona &middot; March 2026</p>

<h2>Executive Summary</h2>
<p>Semona's Dreams occupies a <span class="gold">unique position</span> at the intersection of book intelligence, cinematic AI, creative control, and community &mdash; a combination no competitor currently offers. While several players focus on individual pieces (video generation, filmmaker tools, or story adaptation), none combine all pillars into a single premium platform with an author economy.</p>

<h2>Competitive Landscape</h2>

<div class="competitor">
  <h3>Focal <span class="badge badge-ai">AI Movie Studio</span> (YC-backed)</h3>
  <p><strong>What they do:</strong> AI-powered movie studio for creators. Generates short films from scripts using AI actors, scenes, and consistent characters.</p>
  <p><strong>Pricing:</strong> Free tier (0 credits), Personal $20/mo, Standard $40/mo, Pro $100/mo. Credit-based system for video generation.</p>
  <p><strong>Strengths:</strong> Strong VC backing (Fluorescent Labs), polished AI video output, script-to-film pipeline, commercial use on paid plans.</p>
  <p><strong>Weakness:</strong> No book intelligence, no community features, no character face-casting from descriptions, no author economy, no What-If branching, no book clubs. Script-first only &mdash; cannot process actual books.</p>
</div>

<div class="competitor">
  <h3>LTX Studio <span class="badge badge-video">AI Filmmaking</span></h3>
  <p><strong>What they do:</strong> AI filmmaking toolkit &mdash; storyboarding, shot planning, video generation with consistent characters via multiple AI models (LTX-2, Veo, Kling).</p>
  <p><strong>Pricing:</strong> Free (800 one-time credits), Lite $15/mo, Standard $35/mo, Pro $125/mo. Commercial use requires Standard+.</p>
  <p><strong>Strengths:</strong> Professional filmmaker focus, character consistency (Elements system), shot-by-shot control, pitch deck generation, multiple AI model access.</p>
  <p><strong>Weakness:</strong> No book integration, no social/community layer, no subscription author model, no What-If narratives, no book clubs, no author challenges. Purely a filmmaker tool &mdash; no literary intelligence.</p>
</div>

<div class="competitor">
  <h3>Runway <span class="badge badge-video">General AI Video</span></h3>
  <p><strong>What they do:</strong> Industry-leading general-purpose AI video generator (Gen-4, Aleph models). Text-to-video, image-to-video, and advanced editing workflows.</p>
  <p><strong>Pricing:</strong> Free (125 credits), Standard $15/mo, Pro $35/mo, Unlimited $95/mo. Credit-based, no rollover.</p>
  <p><strong>Strengths:</strong> Cutting-edge video quality (Gen-4.5, Aleph), massive investment (~$600M valuation), broad creative tools, Act-Two for character animation, large user base.</p>
  <p><strong>Weakness:</strong> Generic tool &mdash; no book awareness, no character persistence across projects, no community layer, no author economy, no literary analysis. Users must handle everything themselves with no guided pipeline.</p>
</div>

<div class="competitor">
  <h3>Pika <span class="badge badge-video">AI Video</span></h3>
  <p><strong>What they do:</strong> AI video generation platform with Pika 2.5 model. Text/image to video with creative effects (Pikascenes, Pikatwists, Pikadditions).</p>
  <p><strong>Pricing:</strong> Free (80 credits), Standard $8/mo, Pro $28/mo, Fancy $76/mo. Credit-based with resolution tiers.</p>
  <p><strong>Strengths:</strong> Affordable entry point, creative effects tools, fast generation, ~$470M valuation.</p>
  <p><strong>Weakness:</strong> No narrative intelligence, no book processing, no community features, no character management across projects. Effects-focused rather than story-focused.</p>
</div>

<div class="competitor">
  <h3>Synthesia <span class="badge badge-ai">AI Avatars</span></h3>
  <p><strong>What they do:</strong> AI avatar-based video creation platform. Creates professional videos with AI presenters for training, marketing, and corporate communications.</p>
  <p><strong>Pricing:</strong> Free (limited), Starter $18/mo, Creator $64/mo, Enterprise custom. Minute-based rather than credit-based.</p>
  <p><strong>Strengths:</strong> 240+ stock AI avatars, personal avatar creation, 160+ languages, enterprise-grade features (SCORM, SSO), strong corporate adoption.</p>
  <p><strong>Weakness:</strong> Corporate/training focus &mdash; not designed for creative storytelling. No book intelligence, no narrative branching, no community, no art style variety. Avatar-centric, not story-centric.</p>
</div>

<div class="competitor">
  <h3>Creatorwood <span class="badge badge-creator">Story-to-Film</span></h3>
  <p><strong>What they do:</strong> Converts written stories into animated/live-action short films. Closest conceptual competitor.</p>
  <p><strong>Strengths:</strong> Story-first approach, simple UX for non-technical users.</p>
  <p><strong>Weakness:</strong> Limited creative control, no face-casting, no community, no What-If branching, no author economy, no book clubs, no animated studio with multiple art styles.</p>
</div>

<h2>Feature Comparison Matrix</h2>
<table>
  <tr><th>Feature</th><th>Semona's Dreams</th><th>Focal</th><th>LTX Studio</th><th>Runway</th><th>Pika</th></tr>
  <tr><td>Book Intelligence (upload &amp; analyze)</td><td>&#9989;</td><td>&#10060;</td><td>&#10060;</td><td>&#10060;</td><td>&#10060;</td></tr>
  <tr><td>Face-Cast Characters from Book</td><td>&#9989;</td><td>&#10060;</td><td>Partial</td><td>&#10060;</td><td>&#10060;</td></tr>
  <tr><td>Animated Studio (8+ Art Styles)</td><td>&#9989;</td><td>Partial</td><td>&#10060;</td><td>&#10060;</td><td>&#10060;</td></tr>
  <tr><td>What-If Branching Narratives</td><td>&#9989;</td><td>&#10060;</td><td>&#10060;</td><td>&#10060;</td><td>&#10060;</td></tr>
  <tr><td>Dream Posters &amp; Visual Art</td><td>&#9989;</td><td>&#10060;</td><td>&#10060;</td><td>&#10060;</td><td>&#10060;</td></tr>
  <tr><td>Book Club / Social Layer</td><td>&#9989;</td><td>&#10060;</td><td>&#10060;</td><td>&#10060;</td><td>&#10060;</td></tr>
  <tr><td>Author Challenges &amp; Economy</td><td>&#9989;</td><td>&#10060;</td><td>&#10060;</td><td>&#10060;</td><td>&#10060;</td></tr>
  <tr><td>Site Library (Free Classics)</td><td>&#9989;</td><td>&#10060;</td><td>&#10060;</td><td>&#10060;</td><td>&#10060;</td></tr>
  <tr><td>Workspace Collaboration</td><td>&#9989;</td><td>&#10060;</td><td>Partial</td><td>&#10060;</td><td>&#10060;</td></tr>
  <tr><td>Cash Referral Rewards</td><td>&#9989;</td><td>&#10060;</td><td>&#10060;</td><td>&#10060;</td><td>&#10060;</td></tr>
  <tr><td>VIP Access System</td><td>&#9989;</td><td>&#10060;</td><td>&#10060;</td><td>&#10060;</td><td>&#10060;</td></tr>
  <tr><td>Starting Price</td><td><strong>$0/mo</strong></td><td>$20/mo</td><td>$15/mo</td><td>$15/mo</td><td>$8/mo</td></tr>
</table>

<h2>Semona's Dreams &mdash; Unique Advantages</h2>
<div class="advantage">
  <h3>&#127942; The Five Pillars No One Else Has</h3>
  <ul>
    <li><strong>Book Intelligence:</strong> Upload any book &rarr; AI understands characters, plot, themes, and mood. Competitors start from scripts or prompts &mdash; Semona's Dreams starts from <em>the actual book</em>.</li>
    <li><strong>Creative Control:</strong> Face-cast characters, choose from 8+ art styles in Animated Studio, set voice styles, explore What-If alternate storylines, generate Dream Posters. This is a director's chair, not a one-click generator.</li>
    <li><strong>Community:</strong> Book clubs, friend connections, shared workspaces, collaborative adaptation, and a curated Site Library of free classics. No competitor has a social layer.</li>
    <li><strong>Author Economy:</strong> Author Challenges, Chapter Drops, referral rewards ($10/referral + ambassador tier bonuses up to $100), and VIP tiers &mdash; authors can monetize their audience directly.</li>
    <li><strong>Premium Brand:</strong> Dark luxury aesthetic with gold/platinum accents, PWA support, and an exclusive-club experience that positions us above commodity video tools.</li>
  </ul>
</div>

<div class="advantage">
  <h3>&#128142; Key Differentiators vs. Competitors</h3>
  <ul>
    <li><strong>vs. Focal ($20-$100/mo):</strong> Focal is script-first with no book intelligence. We process actual books, offer community features, and start free.</li>
    <li><strong>vs. LTX Studio ($15-$125/mo):</strong> LTX is a filmmaker toolkit. We offer guided book-to-video pipelines, social features, and author monetization they can't match.</li>
    <li><strong>vs. Runway ($15-$95/mo):</strong> Runway is a powerful generic tool. We provide an opinionated, story-first experience with persistent characters, branching narratives, and community.</li>
    <li><strong>vs. Pika ($8-$76/mo):</strong> Pika focuses on short-form effects. We offer full narrative adaptation, book analysis, and an entire creator economy.</li>
    <li><strong>vs. Synthesia ($18-$64/mo):</strong> Synthesia targets corporate training. We target creative storytellers with art styles, book clubs, and literary adaptation.</li>
  </ul>
</div>

<div class="footer">
  <p>Semona's Dreams &copy; 2026 &middot; Confidential Competitive Analysis<br/>"Where Books Come Alive"</p>
</div>

</body></html>
`;

const FUTURE_TODOS_HTML = `
<!DOCTYPE html>
<html><head><style>
  body { font-family: 'Georgia', serif; color: #1a1a1a; line-height: 1.7; padding: 20px; }
  h1 { color: #0a0a0a; font-size: 28px; border-bottom: 3px solid #D4AF37; padding-bottom: 10px; margin-bottom: 30px; }
  h2 { color: #333; font-size: 20px; margin-top: 35px; border-left: 4px solid #D4AF37; padding-left: 12px; }
  .phase { background: #f8f6f0; border-radius: 10px; padding: 20px; margin: 15px 0; }
  .phase-near { border-left: 4px solid #22c55e; }
  .phase-mid { border-left: 4px solid #3b82f6; }
  .phase-long { border-left: 4px solid #a855f7; }
  .phase-label { font-size: 11px; font-weight: bold; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 8px; }
  .near-label { color: #16a34a; }
  .mid-label { color: #2563eb; }
  .long-label { color: #9333ea; }
  .item { display: flex; align-items: flex-start; gap: 10px; margin: 10px 0; padding: 10px; background: white; border-radius: 6px; border: 1px solid #eee; }
  .item-icon { font-size: 18px; flex-shrink: 0; }
  .item-title { font-weight: bold; font-size: 14px; color: #333; }
  .item-desc { font-size: 13px; color: #666; margin-top: 3px; }
  .priority { display: inline-block; padding: 1px 6px; border-radius: 3px; font-size: 10px; font-weight: bold; margin-left: 6px; }
  .p-high { background: #fecaca; color: #991b1b; }
  .p-med { background: #fef08a; color: #854d0e; }
  .p-nice { background: #bbf7d0; color: #166534; }
  .gold { color: #D4AF37; font-weight: bold; }
  .footer { margin-top: 40px; padding-top: 20px; border-top: 2px solid #D4AF37; text-align: center; color: #888; font-size: 12px; }
  .summary-box { background: linear-gradient(135deg, #fdf9f0 0%, #f0ead6 100%); border: 1px solid #D4AF37; border-radius: 10px; padding: 20px; margin: 20px 0; }
</style></head><body>

<h1>📋 Semona's Dreams — Product Roadmap & Future Todos</h1>
<p style="color:#666; font-style:italic;">Strategic Development Plan · March 2026</p>

<div class="summary-box">
  <h3 style="color:#D4AF37; margin-top:0;">Vision Statement</h3>
  <p>Transform Semona's Dreams from a premium book-to-movie platform into the <span class="gold">definitive ecosystem</span> where stories come alive — with real-time collaboration, a thriving author marketplace, multi-language reach, and AI that feels like a creative partner, not just a tool.</p>
</div>

<h2>🟢 Near-Term (Next 1-3 Months)</h2>

<div class="phase phase-near">
  <div class="phase-label near-label">Immediate Priorities</div>
  
  <div class="item">
    <div class="item-icon">📖</div>
    <div><div class="item-title">Reader Chapter Drops Feed <span class="priority p-high">HIGH</span></div>
    <div class="item-desc">A reader-facing feed showing latest chapter drops from authors they follow. Think Instagram Stories but for book chapters — swipeable, visual, with "Read Now" CTAs.</div></div>
  </div>
  
  <div class="item">
    <div class="item-icon">📱</div>
    <div><div class="item-title">PWA Service Worker + Offline <span class="priority p-high">HIGH</span></div>
    <div class="item-desc">Full offline support via service worker caching. Users can read cached books, view saved projects, and queue actions while offline. Critical for mobile-first users.</div></div>
  </div>
  
  <div class="item">
    <div class="item-icon">💳</div>
    <div><div class="item-title">Stripe Payments Integration <span class="priority p-high">HIGH</span></div>
    <div class="item-desc">Complete payment flow for subscriptions (Dreamer → Storyteller → Director → Studio tiers). Webhook-driven plan upgrades, invoice management, trial periods.</div></div>
  </div>
  
  <div class="item">
    <div class="item-icon">📲</div>
    <div><div class="item-title">Twilio SMS Notifications <span class="priority p-med">MEDIUM</span></div>
    <div class="item-desc">SMS alerts for key events: new chapter drops from followed authors, video rendering complete, friend requests, and referral conversions.</div></div>
  </div>
  
  <div class="item">
    <div class="item-icon">🔔</div>
    <div><div class="item-title">In-App Notification Center <span class="priority p-med">MEDIUM</span></div>
    <div class="item-desc">Centralized notification hub with real-time updates via WebSocket. Consolidates friend activity, project updates, referral events, and system announcements.</div></div>
  </div>
  
  <div class="item">
    <div class="item-icon">🔍</div>
    <div><div class="item-title">Enhanced Book Search & Discovery <span class="priority p-med">MEDIUM</span></div>
    <div class="item-desc">Global search with filters (genre, author, mood). AI-powered "Books Like This" recommendations based on reading history and preferences.</div></div>
  </div>
</div>

<h2>🔵 Mid-Term (3-6 Months)</h2>

<div class="phase phase-mid">
  <div class="phase-label mid-label">Growth & Engagement</div>
  
  <div class="item">
    <div class="item-icon">🗺️</div>
    <div><div class="item-title">Google Maps Literary Events <span class="priority p-med">MEDIUM</span></div>
    <div class="item-desc">Interactive map showing local book events, author signings, reading circles. Community can create and RSVP to events. Uses Google Maps API integration.</div></div>
  </div>
  
  <div class="item">
    <div class="item-icon">🏪</div>
    <div><div class="item-title">Public Author Storefronts <span class="priority p-high">HIGH</span></div>
    <div class="item-desc">Each author gets a customizable public page showcasing their books, Chapter Drops, subscriber count, and sample videos. SEO-optimized for organic discovery.</div></div>
  </div>
  
  <div class="item">
    <div class="item-icon">🎬</div>
    <div><div class="item-title">Video Sharing & Social Graph <span class="priority p-high">HIGH</span></div>
    <div class="item-desc">Share completed videos to social media with branded overlays. Public gallery of community creations. "Trending Adaptations" feed.</div></div>
  </div>
  
  <div class="item">
    <div class="item-icon">📊</div>
    <div><div class="item-title">Reading Progress & Analytics <span class="priority p-med">MEDIUM</span></div>
    <div class="item-desc">Track reading streaks, books completed, time spent. Gamification with badges (Bookworm, Night Owl, Speed Reader). Authors see engagement analytics.</div></div>
  </div>
  
  <div class="item">
    <div class="item-icon">🎭</div>
    <div><div class="item-title">AI Voice Cloning <span class="priority p-nice">NICE-TO-HAVE</span></div>
    <div class="item-desc">Users can create custom voice profiles for narration. Record 30 seconds → AI generates a unique voice for character dialogue in videos.</div></div>
  </div>
  
  <div class="item">
    <div class="item-icon">🤝</div>
    <div><div class="item-title">Real-Time Workspace Collaboration <span class="priority p-med">MEDIUM</span></div>
    <div class="item-desc">Live cursors, real-time editing, in-workspace chat. Think Figma for book-to-movie adaptation — multiple team members working simultaneously.</div></div>
  </div>
</div>

<h2>🟣 Long-Term (6-12 Months)</h2>

<div class="phase phase-long">
  <div class="phase-label long-label">Platform Evolution</div>
  
  <div class="item">
    <div class="item-icon">🏬</div>
    <div><div class="item-title">Creator Marketplace <span class="priority p-high">HIGH</span></div>
    <div class="item-desc">Full marketplace for buying/selling: character packs, voice presets, aesthetic themes, video templates, music scores. Revenue share model for creators.</div></div>
  </div>
  
  <div class="item">
    <div class="item-icon">🤖</div>
    <div><div class="item-title">AI Director Co-Pilot <span class="priority p-high">HIGH</span></div>
    <div class="item-desc">Conversational AI that guides users through the adaptation process: "Your book's climax in Chapter 8 would look stunning as a slow-motion sequence with warm lighting." Acts as a creative collaborator.</div></div>
  </div>
  
  <div class="item">
    <div class="item-icon">🌍</div>
    <div><div class="item-title">Multi-Language Support <span class="priority p-med">MEDIUM</span></div>
    <div class="item-desc">Full i18n: UI in 10+ languages, book analysis in any language, AI-generated subtitles and dubbed narration. Opens massive international markets.</div></div>
  </div>
  
  <div class="item">
    <div class="item-icon">📈</div>
    <div><div class="item-title">Author Analytics Dashboard <span class="priority p-med">MEDIUM</span></div>
    <div class="item-desc">Comprehensive analytics: subscriber growth, Chapter Drop engagement, revenue tracking, audience demographics, content performance heatmaps.</div></div>
  </div>
  
  <div class="item">
    <div class="item-icon">🎵</div>
    <div><div class="item-title">AI Score Composer <span class="priority p-nice">NICE-TO-HAVE</span></div>
    <div class="item-desc">Generate original background music matched to book mood and scene pacing. Users select genre/tempo → AI composes unique soundtracks for their videos.</div></div>
  </div>
  
  <div class="item">
    <div class="item-icon">📺</div>
    <div><div class="item-title">Streaming Channel <span class="priority p-nice">NICE-TO-HAVE</span></div>
    <div class="item-desc">Curated channel of the best community-created adaptations. Think "Netflix for AI Book Movies" — users can browse, rate, and discover content.</div></div>
  </div>
</div>

<h2>Recommended Unique Features to Stand Out</h2>
<div class="summary-box">
  <ul style="padding-left:18px;">
    <li><strong>"Dream Cast" AI Poster Generator:</strong> Auto-generate movie-style posters featuring face-cast characters + book title in cinematic layouts. Shareable on social media.</li>
    <li><strong>"Book DNA" Profile:</strong> Each book gets a visual DNA fingerprint showing its genre blend, mood spectrum, and theme intensity — a unique visual identity.</li>
    <li><strong>"Adaptation Score":</strong> AI rates how well a book would translate to screen (1-100) with reasoning — helps users discover the most cinematic books.</li>
    <li><strong>"Time Capsule" Projects:</strong> Users can lock a video adaptation and set a future reveal date — like a creative time capsule for friends/family.</li>
    <li><strong>"Scene Remix":</strong> Take any completed scene and remix it — change the era (1920s noir, cyberpunk, fantasy), swap character outfits, alter the soundtrack.</li>
    <li><strong>"Author Challenges":</strong> Monthly challenges where authors post a prompt → community creates competing adaptations → winner gets featured + cash prize.</li>
  </ul>
</div>

<div class="footer">
  <p>Semona's Dreams © 2026 · Product Roadmap<br/>"Where Books Come Alive"</p>
</div>

</body></html>
`;

const FREE_BOOKS_HTML = `
<!DOCTYPE html>
<html><head><style>
  body { font-family: 'Georgia', serif; color: #1a1a1a; line-height: 1.7; padding: 20px; }
  h1 { color: #0a0a0a; font-size: 28px; border-bottom: 3px solid #D4AF37; padding-bottom: 10px; margin-bottom: 30px; }
  h2 { color: #333; font-size: 20px; margin-top: 30px; border-left: 4px solid #D4AF37; padding-left: 12px; }
  h3 { color: #555; font-size: 16px; margin-top: 20px; }
  .gold { color: #D4AF37; font-weight: bold; }
  .source { background: #f8f6f0; border-radius: 8px; padding: 16px; margin: 12px 0; border-left: 3px solid #D4AF37; }
  .url { color: #1e40af; text-decoration: none; font-size: 13px; }
  .tag { display: inline-block; padding: 2px 8px; border-radius: 4px; font-size: 11px; font-weight: bold; margin-left: 6px; }
  .tag-free { background: #d5f5e3; color: #166534; }
  .tag-legal { background: #dbeafe; color: #1e40af; }
  .tag-rare { background: #e8d5f5; color: #6b21a8; }
  .tag-audio { background: #fef3c7; color: #92400e; }
  .tip { background: linear-gradient(135deg, #fdf9f0 0%, #f0ead6 100%); border: 1px solid #D4AF37; border-radius: 8px; padding: 16px; margin: 15px 0; }
  .footer { margin-top: 40px; padding-top: 20px; border-top: 2px solid #D4AF37; text-align: center; color: #888; font-size: 12px; }
  ul { padding-left: 20px; }
  li { margin-bottom: 8px; font-size: 14px; }
</style></head><body>

<h1>📚 Free Books Guide — Where to Find Books for Free (Legally!)</h1>
<p style="color:#666; font-style:italic;">Curated by Semona's Dreams · March 2026</p>

<div class="tip">
  <p><strong>🎬 Pro Tip:</strong> All books from these sources are <span class="gold">public domain</span> — meaning their copyright has expired and they are 100% free and legal to use, read, adapt, and even turn into cinematic videos on Semona's Dreams!</p>
</div>

<h2>🏛️ Tier 1: The Big Three (Best Quality & Selection)</h2>

<div class="source">
  <h3>1. Project Gutenberg <span class="tag tag-free">FREE</span> <span class="tag tag-legal">PUBLIC DOMAIN</span></h3>
  <p class="url">🔗 gutenberg.org</p>
  <p>The grandfather of free ebook libraries. Over <strong>70,000+</strong> free ebooks including classics by Shakespeare, Jane Austen, Mark Twain, Edgar Allan Poe, Charles Dickens, and more.</p>
  <ul>
    <li><strong>Formats:</strong> EPUB, Kindle, HTML, Plain Text</li>
    <li><strong>Best for:</strong> Classic literature, foundational works, drama, poetry</li>
    <li><strong>Highlights:</strong> Pride and Prejudice, Moby Dick, Frankenstein, Dracula, The Great Gatsby, Alice in Wonderland</li>
    <li><strong>Tip:</strong> Use the "Top 100" list for the most popular downloads</li>
  </ul>
</div>

<div class="source">
  <h3>2. Standard Ebooks <span class="tag tag-free">FREE</span> <span class="tag tag-legal">PUBLIC DOMAIN</span></h3>
  <p class="url">🔗 standardebooks.org</p>
  <p>Beautifully formatted, carefully proofread editions of public domain books. Think of it as the <span class="gold">premium version</span> of Project Gutenberg.</p>
  <ul>
    <li><strong>Formats:</strong> EPUB, Kindle-compatible, advanced typography</li>
    <li><strong>Best for:</strong> Readers who want gorgeous formatting and professional quality</li>
    <li><strong>Highlights:</strong> The Picture of Dorian Gray, Heart of Darkness, The War of the Worlds, The Count of Monte Cristo</li>
    <li><strong>Tip:</strong> Every book has custom cover art and is meticulously edited</li>
  </ul>
</div>

<div class="source">
  <h3>3. Internet Archive / Open Library <span class="tag tag-free">FREE</span> <span class="tag tag-rare">RARE TEXTS</span></h3>
  <p class="url">🔗 archive.org/details/texts &amp; openlibrary.org</p>
  <p>The world's largest digital library with <strong>millions</strong> of books, including rare and out-of-print texts you won't find anywhere else.</p>
  <ul>
    <li><strong>Formats:</strong> PDF, EPUB, DAISY, Full Text</li>
    <li><strong>Best for:</strong> Rare books, historical documents, academic texts, out-of-print works</li>
    <li><strong>Borrowing:</strong> Open Library offers a "Controlled Digital Lending" program for copyrighted books (1-hour to 14-day loans)</li>
    <li><strong>Tip:</strong> Search for "full text available" to find freely downloadable books</li>
  </ul>
</div>

<h2>📖 Tier 2: More Amazing Free Sources</h2>

<div class="source">
  <h3>4. LibriVox <span class="tag tag-free">FREE</span> <span class="tag tag-audio">AUDIOBOOKS</span></h3>
  <p class="url">🔗 librivox.org</p>
  <p>Free public domain <strong>audiobooks</strong> read by volunteers. Perfect for listening and discovering new books to adapt!</p>
  <ul>
    <li><strong>Collection:</strong> 18,000+ audiobooks</li>
    <li><strong>Best for:</strong> Discovering books through audio, getting inspiration for cinematic narration styles</li>
  </ul>
</div>

<div class="source">
  <h3>5. ManyBooks <span class="tag tag-free">FREE</span></h3>
  <p class="url">🔗 manybooks.net</p>
  <p>Curated collection of 50,000+ free ebooks with user reviews and ratings to help you find the best reads.</p>
  <ul>
    <li><strong>Best for:</strong> Discovering hidden gems, genre browsing, user-rated selections</li>
  </ul>
</div>

<div class="source">
  <h3>6. Feedbooks <span class="tag tag-free">FREE</span></h3>
  <p class="url">🔗 feedbooks.com/publicdomain</p>
  <p>Clean, well-formatted public domain books organized by genre. Great mobile-friendly interface.</p>
  <ul>
    <li><strong>Best for:</strong> Mobile reading, genre discovery, well-curated collections</li>
  </ul>
</div>

<div class="source">
  <h3>7. Your Local Library (Digital) <span class="tag tag-free">FREE</span></h3>
  <p class="url">🔗 Check your library's website for Libby/OverDrive access</p>
  <p>Most public libraries offer <strong>free ebook and audiobook loans</strong> through apps like Libby, OverDrive, and Hoopla. You just need a library card!</p>
  <ul>
    <li><strong>Best for:</strong> Modern bestsellers, new releases, and copyrighted books — all free with a library card</li>
    <li><strong>Note:</strong> These are loans (not permanent downloads) and are copyrighted, so they can't be uploaded to adaptation platforms</li>
  </ul>
</div>

<div class="source">
  <h3>8. Smashwords / Draft2Digital <span class="tag tag-free">FREE</span></h3>
  <p class="url">🔗 smashwords.com (free section) &amp; draft2digital.com</p>
  <p>Indie authors often offer their books for free as promotions. Great way to discover new voices!</p>
  <ul>
    <li><strong>Best for:</strong> Indie fiction, discovering new authors, unique stories</li>
    <li><strong>Note:</strong> Check each book's license before adapting — many indie authors welcome adaptations</li>
  </ul>
</div>

<h2>🎬 Best Books for Cinematic Adaptation (Our Picks)</h2>

<div class="tip">
  <p>These public domain classics are <span class="gold">perfect</span> for turning into cinematic videos on Semona's Dreams:</p>
  <ul>
    <li>🏰 <strong>The Count of Monte Cristo</strong> — Epic revenge saga with stunning visual potential</li>
    <li>🧛 <strong>Dracula</strong> — Gothic horror with incredible atmosphere</li>
    <li>🌊 <strong>20,000 Leagues Under the Sea</strong> — Underwater visuals that AI brings to life beautifully</li>
    <li>👻 <strong>The Picture of Dorian Gray</strong> — Dark, moody, perfect for noir adaptation</li>
    <li>🗡️ <strong>The Three Musketeers</strong> — Swashbuckling action and intrigue</li>
    <li>🌹 <strong>Pride and Prejudice</strong> — Timeless romance with period drama potential</li>
    <li>🧟 <strong>Frankenstein</strong> — Sci-fi horror origin story</li>
    <li>🎭 <strong>The Phantom of the Opera</strong> — Drama, mystery, and spectacle</li>
    <li>🚀 <strong>The War of the Worlds</strong> — Alien invasion with epic scale</li>
    <li>🏝️ <strong>Treasure Island</strong> — Adventure classic with vivid imagery</li>
  </ul>
</div>

<h2>⚖️ Legal Notes</h2>
<p>All books listed in <strong>Tier 1</strong> sources are in the <strong>public domain</strong>, which means:</p>
<ul>
  <li>✅ Free to read, download, and share</li>
  <li>✅ Free to adapt into videos, films, or any creative project</li>
  <li>✅ Free to upload to Semona's Dreams and create cinematic adaptations</li>
  <li>✅ No permission needed from anyone</li>
  <li>⚠️ In the US, works published before 1929 are public domain. Check your country's rules.</li>
  <li>⚠️ Modern translations or specific editions may still be copyrighted — always use the original text</li>
</ul>

<div class="footer">
  <p>Semona's Dreams © 2026 · Free Books Guide<br/>"Every great film started as a great book"</p>
</div>

</body></html>
`;

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const type = url.searchParams.get('type');

    if (type === 'competitive') {
      return generatePdf(COMPETITIVE_ANALYSIS_HTML, 'Semonas-Dreams-Competitive-Analysis.pdf');
    } else if (type === 'roadmap') {
      return generatePdf(FUTURE_TODOS_HTML, 'Semonas-Dreams-Product-Roadmap.pdf');
    } else if (type === 'free-books') {
      return generatePdf(FREE_BOOKS_HTML, 'Semonas-Dreams-Free-Books-Guide.pdf');
    } else {
      return NextResponse.json({ error: 'Invalid type. Use ?type=competitive, ?type=roadmap, or ?type=free-books' }, { status: 400 });
    }
  } catch (error) {
    console.error('Report generation error:', error);
    return NextResponse.json({ error: 'Failed to generate report' }, { status: 500 });
  }
}