import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { reportType } = await request.json();

    let html_content = '';
    let fileName = 'report.pdf';

    if (reportType === 'market_analysis') {
      html_content = generateMarketAnalysisHTML();
      fileName = 'Semonas_Dreams_Market_Analysis_2026.pdf';
    } else {
      return NextResponse.json({ error: 'Invalid report type' }, { status: 400 });
    }

    const createResponse = await fetch('https://apps.abacus.ai/api/createConvertHtmlToPdfRequest', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        deployment_token: process.env.ABACUSAI_API_KEY,
        html_content,
        pdf_options: {
          format: 'A4',
          margin: { top: '40px', right: '40px', bottom: '60px', left: '40px' },
          print_background: true,
        },
      }),
    });

    if (!createResponse.ok) {
      return NextResponse.json({ error: 'Failed to create PDF request' }, { status: 500 });
    }

    const { request_id } = await createResponse.json();
    if (!request_id) {
      return NextResponse.json({ error: 'No request ID' }, { status: 500 });
    }

    let attempts = 0;
    const maxAttempts = 120;

    while (attempts < maxAttempts) {
      await new Promise(resolve => setTimeout(resolve, 2000));

      const statusResponse = await fetch('https://apps.abacus.ai/api/getConvertHtmlToPdfStatus', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ request_id, deployment_token: process.env.ABACUSAI_API_KEY }),
      });

      const statusResult = await statusResponse.json();
      const status = statusResult?.status || 'FAILED';
      const result = statusResult?.result || null;

      if (status === 'SUCCESS') {
        if (result && result.result) {
          const pdfBuffer = Buffer.from(result.result, 'base64');
          return new NextResponse(pdfBuffer, {
            headers: {
              'Content-Type': 'application/pdf',
              'Content-Disposition': `attachment; filename="${fileName}"`,
            },
          });
        }
        return NextResponse.json({ error: 'No result data' }, { status: 500 });
      } else if (status === 'FAILED') {
        return NextResponse.json({ error: result?.error || 'PDF generation failed' }, { status: 500 });
      }
      attempts++;
    }

    return NextResponse.json({ error: 'PDF generation timed out' }, { status: 500 });
  } catch (error) {
    console.error('Error generating report PDF:', error);
    return NextResponse.json({ error: 'Failed to generate PDF' }, { status: 500 });
  }
}

function generateMarketAnalysisHTML(): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<style>
  @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;600;700;900&family=Inter:wght@300;400;500;600&display=swap');

  * { margin: 0; padding: 0; box-sizing: border-box; }

  body {
    font-family: 'Inter', sans-serif;
    color: #1a1a1a;
    line-height: 1.6;
    background: #fff;
  }

  .cover {
    page-break-after: always;
    height: 100vh;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    text-align: center;
    background: linear-gradient(135deg, #0a0a0a 0%, #1a1a2e 50%, #0a0a0a 100%);
    color: #fff;
    padding: 60px;
  }

  .cover-logo {
    font-size: 14px;
    letter-spacing: 6px;
    text-transform: uppercase;
    color: #D4AF37;
    margin-bottom: 30px;
    font-weight: 300;
  }

  .cover h1 {
    font-family: 'Playfair Display', serif;
    font-size: 42px;
    font-weight: 900;
    background: linear-gradient(135deg, #D4AF37, #F5E6A3, #D4AF37);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    margin-bottom: 15px;
    line-height: 1.2;
  }

  .cover h2 {
    font-family: 'Playfair Display', serif;
    font-size: 22px;
    font-weight: 400;
    color: #ccc;
    margin-bottom: 40px;
  }

  .cover .meta {
    font-size: 13px;
    color: #888;
    letter-spacing: 2px;
  }

  .cover .divider {
    width: 80px;
    height: 2px;
    background: linear-gradient(90deg, transparent, #D4AF37, transparent);
    margin: 30px auto;
  }

  .page {
    padding: 20px 0;
  }

  h2 {
    font-family: 'Playfair Display', serif;
    font-size: 24px;
    font-weight: 700;
    color: #0a0a0a;
    margin: 30px 0 15px;
    padding-bottom: 8px;
    border-bottom: 2px solid #D4AF37;
  }

  h3 {
    font-family: 'Playfair Display', serif;
    font-size: 18px;
    font-weight: 600;
    color: #333;
    margin: 22px 0 10px;
  }

  p {
    margin-bottom: 12px;
    font-size: 13px;
    color: #333;
  }

  .highlight {
    background: linear-gradient(90deg, #FDF8E8, #FFF9E0);
    border-left: 3px solid #D4AF37;
    padding: 14px 18px;
    margin: 16px 0;
    border-radius: 0 6px 6px 0;
    font-size: 13px;
  }

  .highlight strong { color: #8B6914; }

  table {
    width: 100%;
    border-collapse: collapse;
    margin: 16px 0;
    font-size: 12px;
  }

  th {
    background: #0a0a0a;
    color: #D4AF37;
    padding: 10px 12px;
    text-align: left;
    font-weight: 600;
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: 1px;
  }

  td {
    padding: 9px 12px;
    border-bottom: 1px solid #eee;
    color: #444;
  }

  tr:nth-child(even) td { background: #fafafa; }

  .metric-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 14px;
    margin: 16px 0;
  }

  .metric-card {
    background: #fafafa;
    border: 1px solid #e8e8e8;
    border-radius: 8px;
    padding: 16px;
    text-align: center;
  }

  .metric-card .value {
    font-family: 'Playfair Display', serif;
    font-size: 28px;
    font-weight: 700;
    color: #D4AF37;
  }

  .metric-card .label {
    font-size: 11px;
    color: #888;
    text-transform: uppercase;
    letter-spacing: 1px;
    margin-top: 4px;
  }

  .risk-box {
    background: #FFF5F5;
    border-left: 3px solid #E53E3E;
    padding: 12px 16px;
    margin: 10px 0;
    border-radius: 0 6px 6px 0;
    font-size: 12px;
  }

  .risk-box strong { color: #C53030; }

  .mitigation {
    background: #F0FFF4;
    border-left: 3px solid #38A169;
    padding: 12px 16px;
    margin: 0 0 14px;
    border-radius: 0 6px 6px 0;
    font-size: 12px;
  }

  .mitigation strong { color: #276749; }

  .footer-note {
    margin-top: 40px;
    padding-top: 16px;
    border-top: 1px solid #ddd;
    font-size: 10px;
    color: #999;
    text-align: center;
  }

  .page-break { page-break-before: always; }
</style>
</head>
<body>

<!-- COVER PAGE -->
<div class="cover">
  <div class="cover-logo">✦ Semona's Dreams ✦</div>
  <h1>Market Analysis &<br/>Revenue Forecast</h1>
  <div class="divider"></div>
  <h2>AI-Powered Book-to-Movie Platform</h2>
  <p style="color:#aaa;font-size:14px;margin-top:10px;">Competitive Landscape · Revenue Projections · 5-Year Growth Model</p>
  <div class="divider"></div>
  <div class="meta">CONFIDENTIAL · MARCH 2026</div>
</div>

<!-- EXECUTIVE SUMMARY -->
<div class="page">
  <h2>Executive Summary</h2>
  <p>Semona's Dreams operates at the intersection of two high-growth markets: <strong>AI video generation</strong> (projected ~$946M in 2026, 20% CAGR) and <strong>AI-generated interactive movies</strong> ($1.7B in 2024, forecasted to reach $31.1B by 2034 at 34.3% CAGR). The platform occupies a unique vertical niche—transforming literary intellectual property into cinematic experiences—that is not served by horizontal competitors like Runway, Pika, or Synthesia.</p>

  <div class="metric-grid">
    <div class="metric-card">
      <div class="value">$946M</div>
      <div class="label">AI Video Gen Market 2026</div>
    </div>
    <div class="metric-card">
      <div class="value">34.3%</div>
      <div class="label">Interactive Movies CAGR</div>
    </div>
    <div class="metric-card">
      <div class="value">$110K–$160K</div>
      <div class="label">Year 1 Revenue Target</div>
    </div>
    <div class="metric-card">
      <div class="value">$4.2M</div>
      <div class="label">5-Year Moderate Cumulative</div>
    </div>
  </div>

  <div class="highlight">
    <strong>Key Finding:</strong> Semona's Dreams has no direct competitor combining an end-to-end book-to-cinematic-video pipeline, animated studio, What-If branching narratives, and an author economy in a luxury subscription model. The closest analogs&mdash;Focal (script-to-film), LTX Studio (filmmaker toolkit), and Creatorwood (story-to-film)&mdash;serve different segments and lack book intelligence, community features, and creator monetization.
  </div>
</div>

<!-- COMPETITIVE LANDSCAPE -->
<div class="page-break"></div>
<div class="page">
  <h2>Competitive Landscape</h2>
  <p>The AI video generation industry is dominated by well-funded horizontal players: Runway (~$600M valuation, Gen-4/Aleph models), Pika (~$470M valuation, Pika 2.5), and Synthesia (~$2.1B valuation, corporate AI avatars). Focal (YC-backed, $20&ndash;$100/mo) and LTX Studio ($15&ndash;$125/mo) target filmmakers with script-based workflows. However, none serve the literary-to-cinema vertical that Semona's Dreams occupies.</p>

  <table>
    <tr>
      <th>Dimension</th>
      <th>Semona's Dreams</th>
      <th>Focal / LTX Studio</th>
      <th>Runway / Pika</th>
    </tr>
    <tr>
      <td><strong>Target Market</strong></td>
      <td>Book lovers, indie authors, literary communities</td>
      <td>Filmmakers, content creators</td>
      <td>General creators, marketers, enterprise</td>
    </tr>
    <tr>
      <td><strong>Core Value Prop</strong></td>
      <td>Book &rarr; cinematic experience with community</td>
      <td>Script &rarr; film with AI actors/storyboards</td>
      <td>Raw AI video generation &amp; editing tools</td>
    </tr>
    <tr>
      <td><strong>Pricing</strong></td>
      <td>$0&ndash;$49.99/mo (accessible tiers)</td>
      <td>$15&ndash;$125/mo (creator/pro tiers)</td>
      <td>$8&ndash;$95/mo (credit-based)</td>
    </tr>
    <tr>
      <td><strong>Community</strong></td>
      <td>Book clubs, author challenges, site library, referrals</td>
      <td>None</td>
      <td>Generic creator communities</td>
    </tr>
    <tr>
      <td><strong>Unique Features</strong></td>
      <td>What-If branches, Dream Posters, Animated Studio, face-casting</td>
      <td>Character consistency, storyboarding</td>
      <td>Advanced video models, effects</td>
    </tr>
    <tr>
      <td><strong>Defensibility</strong></td>
      <td>Niche brand loyalty, author economy, proprietary pipeline</td>
      <td>Filmmaker workflow depth</td>
      <td>Model quality, scale, funding</td>
    </tr>
  </table>

  <h3>Market Positioning</h3>
  <p>While competitors like Runway ($600M valuation) and Pika ($470M valuation) fight for the general-purpose AI video market, and Focal/LTX Studio target professional filmmakers, Semona's Dreams has carved a whitespace position in the <strong>literary-to-cinema vertical</strong>. This "story-first" approach&mdash;combining book intelligence, an animated studio with 8+ art styles, What-If narrative branching, Dream Posters, and a full author economy&mdash;benefits from the explosive growth in book-to-screen adaptations driven by BookTok culture and streaming platform demand for literary IP.</p>
</div>

<!-- REVENUE MODEL -->
<div class="page-break"></div>
<div class="page">
  <h2>Revenue Model</h2>

  <h3>Subscription Tiers</h3>
  <table>
    <tr>
      <th>Tier</th>
      <th>Monthly Price</th>
      <th>Target Segment</th>
      <th>Key Features</th>
    </tr>
    <tr>
      <td><strong>Dreamer</strong> (Free)</td>
      <td>$0</td>
      <td>Funnel entry, casual readers</td>
      <td>1 project/mo, 10 scenes, 720p, watermark</td>
    </tr>
    <tr>
      <td><strong>Storyteller</strong></td>
      <td>$9.99</td>
      <td>Hobbyist book lovers</td>
      <td>5 projects/mo, 15 scenes, 1080p</td>
    </tr>
    <tr>
      <td><strong>Visionary</strong></td>
      <td>$24.99</td>
      <td>Serious creators, indie authors</td>
      <td>20 projects/mo, 20 scenes, 1080p</td>
    </tr>
    <tr>
      <td><strong>Studio</strong></td>
      <td>$49.99</td>
      <td>Power users, small studios</td>
      <td>Unlimited projects, 30 scenes, 4K</td>
    </tr>
  </table>

  <h3>Credit Packs (One-Time Purchase)</h3>
  <table>
    <tr>
      <th>Pack</th>
      <th>Credits</th>
      <th>Price</th>
      <th>Per-Credit Cost</th>
    </tr>
    <tr><td>Starter</td><td>5</td><td>$7.99</td><td>$1.60</td></tr>
    <tr><td>Creator</td><td>15</td><td>$19.99</td><td>$1.33</td></tr>
    <tr><td>Professional</td><td>50</td><td>$49.99</td><td>$1.00</td></tr>
  </table>

  <div class="highlight">
    <strong>Blended ARPU Estimate:</strong> $14–$18/month across paying subscribers, given industry-typical heaviest adoption at mid-tier (Storyteller/Visionary). Credit pack revenue adds an estimated 15–20% on top of subscription MRR.
  </div>
</div>

<!-- YEAR 1 MONTH BY MONTH -->
<div class="page-break"></div>
<div class="page">
  <h2>Year 1: Month-by-Month Revenue Projection</h2>
  <p>Assumes a soft launch → content marketing → BookTok / literary community push growth strategy. Benchmarked against niche AI SaaS startup performance data (Bessemer "Shooting Stars" and Lighter Capital 2025 benchmarks).</p>

  <table>
    <tr>
      <th>Month</th>
      <th>Paying Users</th>
      <th>Subscription MRR</th>
      <th>Credit Revenue</th>
      <th>Total Revenue</th>
    </tr>
    <tr><td>M1 (Launch)</td><td>15–25</td><td>$225–$400</td><td>$100</td><td><strong>$325–$500</strong></td></tr>
    <tr><td>M2</td><td>40–60</td><td>$600–$960</td><td>$200</td><td><strong>$800–$1,160</strong></td></tr>
    <tr><td>M3</td><td>80–120</td><td>$1,200–$1,920</td><td>$400</td><td><strong>$1,600–$2,320</strong></td></tr>
    <tr><td>M4</td><td>130–190</td><td>$1,950–$3,040</td><td>$600</td><td><strong>$2,550–$3,640</strong></td></tr>
    <tr><td>M5</td><td>200–300</td><td>$3,000–$4,800</td><td>$900</td><td><strong>$3,900–$5,700</strong></td></tr>
    <tr><td>M6</td><td>300–450</td><td>$4,500–$7,200</td><td>$1,300</td><td><strong>$5,800–$8,500</strong></td></tr>
    <tr><td>M7</td><td>420–630</td><td>$6,300–$10,080</td><td>$1,800</td><td><strong>$8,100–$11,880</strong></td></tr>
    <tr><td>M8</td><td>550–820</td><td>$8,250–$13,120</td><td>$2,400</td><td><strong>$10,650–$15,520</strong></td></tr>
    <tr><td>M9</td><td>700–1,050</td><td>$10,500–$16,800</td><td>$3,000</td><td><strong>$13,500–$19,800</strong></td></tr>
    <tr><td>M10</td><td>880–1,300</td><td>$13,200–$20,800</td><td>$3,800</td><td><strong>$17,000–$24,600</strong></td></tr>
    <tr><td>M11</td><td>1,050–1,600</td><td>$15,750–$25,600</td><td>$4,500</td><td><strong>$20,250–$30,100</strong></td></tr>
    <tr><td>M12</td><td>1,250–1,900</td><td>$18,750–$30,400</td><td>$5,500</td><td><strong>$24,250–$35,900</strong></td></tr>
  </table>

  <div class="highlight">
    <strong>Year 1 Total Revenue: $108,725 – $159,620</strong><br/>
    Lower bound = organic growth only. Upper bound = one viral moment or successful BookTok influencer partnership. Both bounds track above the median for niche AI SaaS startups ($500–$2,000 MRR in year 1).
  </div>
</div>

<!-- 5-YEAR PROJECTION -->
<div class="page-break"></div>
<div class="page">
  <h2>5-Year Growth Projection</h2>
  <p>Modeled using three scenarios based on industry CAGR benchmarks for niche AI SaaS companies.</p>

  <table>
    <tr>
      <th>Year</th>
      <th>Conservative (60% YoY)</th>
      <th>Moderate (100% YoY)</th>
      <th>Aggressive (150% YoY)</th>
    </tr>
    <tr><td><strong>Year 1</strong></td><td>$109K</td><td>$135K</td><td>$160K</td></tr>
    <tr><td><strong>Year 2</strong></td><td>$174K</td><td>$270K</td><td>$400K</td></tr>
    <tr><td><strong>Year 3</strong></td><td>$279K</td><td>$540K</td><td>$1,000K</td></tr>
    <tr><td><strong>Year 4</strong></td><td>$446K</td><td>$1,080K</td><td>$2,500K</td></tr>
    <tr><td><strong>Year 5</strong></td><td>$714K</td><td>$2,160K</td><td>$6,250K</td></tr>
    <tr style="background:#FDF8E8;">
      <td><strong>5-Year Cumulative</strong></td>
      <td><strong>~$1.72M</strong></td>
      <td><strong>~$4.19M</strong></td>
      <td><strong>~$10.31M</strong></td>
    </tr>
  </table>

  <h3>Scenario Drivers</h3>

  <p><strong>Conservative ($1.72M cumulative)</strong> — Organic growth via SEO, BookTok, and community. No major funding. 12% median churn. Profitable niche player generating solid lifestyle-business income.</p>

  <p><strong>Moderate ($4.19M cumulative)</strong> — Seed round ($500K–$1M), dedicated growth marketer, partnerships with indie author communities and book clubs. Author subscription tiers and B2B licensing for publishing houses. Net revenue retention exceeds 110%.</p>

  <p><strong>Aggressive ($10.31M cumulative)</strong> — Series A funding, partnerships with major publishers or streaming platforms. Expansion into author-to-studio pitch decks (visual storyboards for Hollywood). Credit pack revenue explodes as authors use the platform to pitch adaptations.</p>
</div>

<!-- RISKS -->
<div class="page-break"></div>
<div class="page">
  <h2>Key Risks & Mitigations</h2>

  <div class="risk-box">
    <strong>Risk 1: AI Model Commoditization</strong> — As Sora, Veo, and open-source models improve, raw image/video generation becomes cheaper and more accessible.
  </div>
  <div class="mitigation">
    <strong>Mitigation:</strong> Semona's Dreams' value is not the generation layer—it's the curation, story analysis, and end-to-end pipeline. The AI is the engine; the platform is the experience. Switching costs are high once users have a library of projects.
  </div>

  <div class="risk-box">
    <strong>Risk 2: High Free-Tier Churn</strong> — Freemium creative tools typically see 3–5% conversion rates from free to paid.
  </div>
  <div class="mitigation">
    <strong>Mitigation:</strong> Credit system and tiered feature gating (watermarks, scene limits) create natural upgrade pressure. Book clubs and community features increase stickiness and emotional investment.
  </div>

  <div class="risk-box">
    <strong>Risk 3: Compute Costs Eating Margins</strong> — Image + audio + video assembly per project is compute-intensive. Early-stage AI SaaS margins typically run 25–60%.
  </div>
  <div class="mitigation">
    <strong>Mitigation:</strong> Parallelized generation pipeline (already implemented) reduces wall-clock time and cost per project. Credit packs ensure heavy users pay proportionally to compute consumed.
  </div>

  <div class="risk-box">
    <strong>Risk 4: Content Moderation & IP Risk</strong> — Users may upload copyrighted material. Book-to-video raises derivative work questions.
  </div>
  <div class="mitigation">
    <strong>Mitigation:</strong> Site Library curates public domain and licensed content. Terms of service place responsibility on uploaders. Fair-use provisions apply to personal, non-commercial cinematic interpretations.
  </div>
</div>

<!-- BOTTOM LINE -->
<div class="page-break"></div>
<div class="page">
  <h2>Bottom Line Assessment</h2>

  <p>Semona's Dreams occupies a <strong>genuinely underserved vertical</strong> in a market growing at 20–34% annually. The platform is not fighting Runway for general video creators—it is building the definitive space where books become movies.</p>

  <div class="metric-grid">
    <div class="metric-card">
      <div class="value">$110K–$160K</div>
      <div class="label">Year 1 Revenue Target</div>
    </div>
    <div class="metric-card">
      <div class="value">$1.7M–$10.3M</div>
      <div class="label">5-Year Cumulative Range</div>
    </div>
    <div class="metric-card">
      <div class="value">20–34%</div>
      <div class="label">Market CAGR</div>
    </div>
    <div class="metric-card">
      <div class="value">Zero</div>
      <div class="label">Direct Competitors</div>
    </div>
  </div>

  <div class="highlight">
    <strong>Recommendation:</strong> The moderate scenario (~$4.2M cumulative, $2.16M in Year 5) is the most probable path with modest seed funding and community-led growth through BookTok and the indie author ecosystem. The market timing is excellent—2026 is when AI video quality crosses the "good enough for entertainment" threshold, and literary IP adaptation demand is at an all-time high.
  </div>

  <div class="footer-note">
    CONFIDENTIAL — Semona's Dreams · Market Analysis · March 2026<br/>
    Data sources: Grand View Research, Fortune Business Insights, Bessemer Venture Partners, Sacra, ChartMogul, Lighter Capital<br/>
    This document contains forward-looking projections and estimates. Actual results may vary.
  </div>
</div>

</body>
</html>`;
}