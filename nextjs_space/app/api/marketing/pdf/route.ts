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

  .cover .badge {
    display: inline-block;
    background: linear-gradient(135deg, #D4AF37, #8B6914);
    color: #fff;
    font-size: 10px;
    font-weight: 600;
    letter-spacing: 2px;
    text-transform: uppercase;
    padding: 6px 18px;
    border-radius: 20px;
    margin-bottom: 20px;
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

  .callout-success {
    background: #F0FFF4;
    border-left: 3px solid #38A169;
    padding: 14px 18px;
    margin: 16px 0;
    border-radius: 0 6px 6px 0;
    font-size: 13px;
  }

  .callout-success strong { color: #276749; }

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
  <div class="cover-logo">&starf; Semona&rsquo;s Dreams &starf;</div>
  <div class="badge">7 Revenue Channels &middot; Updated March 2026</div>
  <h1>Market Analysis &amp;<br/>Revenue Forecast</h1>
  <div class="divider"></div>
  <h2>AI-Powered Book-to-Movie Platform</h2>
  <p style="color:#aaa;font-size:14px;margin-top:10px;">Competitive Landscape &middot; Revenue Projections &middot; 5-Year Growth Model</p>
  <div class="divider"></div>
  <div class="meta">CONFIDENTIAL &middot; MARCH 2026</div>
</div>

<!-- EXECUTIVE SUMMARY -->
<div class="page">
  <h2>Executive Summary</h2>
  <p>Semona&rsquo;s Dreams operates at the intersection of two high-growth markets: <strong>AI video generation</strong> (projected ~$946M in 2026, 20% CAGR) and <strong>AI-generated interactive movies</strong> ($1.7B in 2024, forecasted to reach $31.1B by 2034 at 34.3% CAGR). The platform occupies a unique vertical niche&mdash;transforming literary intellectual property into cinematic experiences&mdash;that is not served by horizontal competitors like Runway, Pika, or Synthesia.</p>

  <p>The platform now operates <strong>seven distinct revenue channels</strong>: monthly subscriptions, annual subscriptions (16% discount), credit packs, premium add-ons (AI Book Trailer, Commercial License, Premium Voice Packs), and community donations&mdash;creating a diversified monetization stack with blended gross margins of 72&ndash;96%.</p>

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
      <div class="value">$130K&ndash;$190K</div>
      <div class="label">Year 1 Revenue Target</div>
    </div>
    <div class="metric-card">
      <div class="value">$5.1M</div>
      <div class="label">5-Year Moderate Cumulative</div>
    </div>
  </div>

  <div class="highlight">
    <strong>Key Finding:</strong> Semona&rsquo;s Dreams has no direct competitor combining an end-to-end book-to-cinematic-video pipeline, animated studio, What-If branching narratives, and an author economy in a luxury subscription model. The closest analogs&mdash;Focal (script-to-film), LTX Studio (filmmaker toolkit), and Creatorwood (story-to-film)&mdash;serve different segments and lack book intelligence, community features, and creator monetization.
  </div>
</div>

<!-- COMPETITIVE LANDSCAPE -->
<div class="page-break"></div>
<div class="page">
  <h2>Competitive Landscape</h2>
  <p>The AI video generation industry is dominated by well-funded horizontal players: Runway (~$600M valuation, Gen-4/Aleph models), Pika (~$470M valuation, Pika 2.5), and Synthesia (~$2.1B valuation, corporate AI avatars). Focal (YC-backed, $20&ndash;$100/mo) and LTX Studio ($15&ndash;$125/mo) target filmmakers with script-based workflows. However, none serve the literary-to-cinema vertical that Semona&rsquo;s Dreams occupies.</p>

  <table>
    <tr>
      <th>Dimension</th>
      <th>Semona&rsquo;s Dreams</th>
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
      <td>$0&ndash;$59.99/mo + add-ons + credit packs</td>
      <td>$15&ndash;$125/mo (creator/pro tiers)</td>
      <td>$8&ndash;$95/mo (credit-based)</td>
    </tr>
    <tr>
      <td><strong>Community</strong></td>
      <td>Book clubs, author challenges, site library, referrals, donations</td>
      <td>None</td>
      <td>Generic creator communities</td>
    </tr>
    <tr>
      <td><strong>Unique Features</strong></td>
      <td>What-If branches, Dream Posters, Animated Studio, face-casting, AI Book Trailers</td>
      <td>Character consistency, storyboarding</td>
      <td>Advanced video models, effects</td>
    </tr>
    <tr>
      <td><strong>Revenue Diversification</strong></td>
      <td>7 channels (subs, annual, credits, add-ons, donations)</td>
      <td>Subscription-only</td>
      <td>Subscription + credits</td>
    </tr>
  </table>

  <h3>Market Positioning</h3>
  <p>While competitors like Runway ($600M valuation) and Pika ($470M valuation) fight for the general-purpose AI video market, and Focal/LTX Studio target professional filmmakers, Semona&rsquo;s Dreams has carved a whitespace position in the <strong>literary-to-cinema vertical</strong>. This &ldquo;story-first&rdquo; approach&mdash;combining book intelligence, an animated studio with 8+ art styles, What-If narrative branching, Dream Posters, and a full author economy&mdash;benefits from the explosive growth in book-to-screen adaptations driven by BookTok culture and streaming platform demand for literary IP.</p>
</div>

<!-- REVENUE MODEL -->
<div class="page-break"></div>
<div class="page">
  <h2>Revenue Model: 7 Channels</h2>

  <h3>Channel 1 &amp; 2: Subscription Tiers (Monthly &amp; Annual)</h3>
  <table>
    <tr>
      <th>Tier</th>
      <th>Monthly</th>
      <th>Annual (per mo)</th>
      <th>Annual Savings</th>
      <th>Target Segment</th>
    </tr>
    <tr>
      <td><strong>Dreamer</strong> (Free)</td>
      <td>$0</td>
      <td>&mdash;</td>
      <td>&mdash;</td>
      <td>Funnel entry, casual readers</td>
    </tr>
    <tr>
      <td><strong>Storyteller</strong></td>
      <td>$12.99</td>
      <td>$9.99</td>
      <td>23% ($36/yr)</td>
      <td>Hobbyist book lovers</td>
    </tr>
    <tr>
      <td><strong>Visionary</strong></td>
      <td>$29.99</td>
      <td>$23.99</td>
      <td>20% ($72/yr)</td>
      <td>Serious creators, indie authors</td>
    </tr>
    <tr>
      <td><strong>Studio</strong></td>
      <td>$59.99</td>
      <td>$47.99</td>
      <td>20% ($144/yr)</td>
      <td>Power users, small studios</td>
    </tr>
  </table>

  <div class="highlight">
    <strong>Annual Plan Impact:</strong> Annual subscribers reduce churn (locked in for 12 months) and increase LTV. Estimated 25&ndash;35% of paying users will choose annual billing, improving cash flow predictability and reducing monthly churn by ~40%.
  </div>

  <h3>Channel 3: Credit Packs (One-Time Purchase)</h3>
  <table>
    <tr>
      <th>Pack</th>
      <th>Credits</th>
      <th>Price</th>
      <th>Per-Credit Cost</th>
      <th>Gross Margin</th>
    </tr>
    <tr><td>Starter</td><td>5</td><td>$7.99</td><td>$1.60</td><td>~72%</td></tr>
    <tr><td>Creator</td><td>15</td><td>$19.99</td><td>$1.33</td><td>~78%</td></tr>
    <tr><td>Professional</td><td>50</td><td>$49.99</td><td>$1.00</td><td>~83%</td></tr>
  </table>

  <h3>Channel 4: Premium Add-Ons (Per-Project Purchases)</h3>
  <table>
    <tr>
      <th>Add-On</th>
      <th>Scope</th>
      <th>Price</th>
      <th>AI Cost</th>
      <th>Gross Margin</th>
    </tr>
    <tr>
      <td><strong>&star; AI Book Trailer</strong></td>
      <td>Per book</td>
      <td>$14.99</td>
      <td>~$1.50</td>
      <td>90% ($13.49)</td>
    </tr>
    <tr>
      <td><strong>&star; Commercial License</strong></td>
      <td>Per project</td>
      <td>$4.99</td>
      <td>$0.00</td>
      <td>96% ($4.70)</td>
    </tr>
    <tr>
      <td><strong>&star; Premium Voice Packs</strong></td>
      <td>Per project</td>
      <td>$2.99</td>
      <td>~$0.10</td>
      <td>93% ($2.60)</td>
    </tr>
  </table>

  <div class="callout-success">
    <strong>Add-On Revenue Potential:</strong> If 15&ndash;25% of active subscribers purchase at least one add-on per quarter, add-on revenue could add $2&ndash;$5 per paying user per month&mdash;representing a 15&ndash;30% boost to subscription ARPU with near-zero incremental infrastructure cost.
  </div>

  <h3>Channel 5: Donations</h3>
  <p>A community-powered donation system supports the platform through voluntary contributions ($5/$10/$25/$50/custom amounts). Donations run through Stripe with a 2.9% + $0.30 processing fee, yielding <strong>~94&ndash;96% net margins</strong>. Placed prominently in the header navigation and on a dedicated /donate page, this channel generates pure-margin revenue with zero AI cost.</p>

  <div class="highlight">
    <strong>Complete Revenue Stack:</strong> Subscriptions (monthly + annual) + Credit Packs + Premium Add-Ons + Donations = <strong>7 revenue channels</strong> with blended gross margins of 72&ndash;96%, reducing dependence on any single revenue source.
  </div>
</div>

<!-- YEAR 1 MONTH BY MONTH -->
<div class="page-break"></div>
<div class="page">
  <h2>Year 1: Month-by-Month Revenue Projection</h2>
  <p>Updated to include all 7 revenue channels. Assumes a soft launch &rarr; content marketing &rarr; BookTok / literary community push growth strategy. Benchmarked against niche AI SaaS startup performance data (Bessemer &ldquo;Shooting Stars&rdquo; and Lighter Capital 2025 benchmarks).</p>

  <table>
    <tr>
      <th>Month</th>
      <th>Paying Users</th>
      <th>Sub MRR</th>
      <th>Credits</th>
      <th>Add-Ons</th>
      <th>Total</th>
    </tr>
    <tr><td>M1 (Launch)</td><td>15&ndash;25</td><td>$225&ndash;$400</td><td>$100</td><td>$30</td><td><strong>$355&ndash;$530</strong></td></tr>
    <tr><td>M2</td><td>40&ndash;60</td><td>$600&ndash;$960</td><td>$200</td><td>$80</td><td><strong>$880&ndash;$1,240</strong></td></tr>
    <tr><td>M3</td><td>80&ndash;120</td><td>$1,200&ndash;$1,920</td><td>$400</td><td>$180</td><td><strong>$1,780&ndash;$2,500</strong></td></tr>
    <tr><td>M4</td><td>130&ndash;190</td><td>$1,950&ndash;$3,040</td><td>$600</td><td>$350</td><td><strong>$2,900&ndash;$3,990</strong></td></tr>
    <tr><td>M5</td><td>200&ndash;300</td><td>$3,000&ndash;$4,800</td><td>$900</td><td>$600</td><td><strong>$4,500&ndash;$6,300</strong></td></tr>
    <tr><td>M6</td><td>300&ndash;450</td><td>$4,500&ndash;$7,200</td><td>$1,300</td><td>$950</td><td><strong>$6,750&ndash;$9,450</strong></td></tr>
    <tr><td>M7</td><td>420&ndash;630</td><td>$6,300&ndash;$10,080</td><td>$1,800</td><td>$1,400</td><td><strong>$9,500&ndash;$13,280</strong></td></tr>
    <tr><td>M8</td><td>550&ndash;820</td><td>$8,250&ndash;$13,120</td><td>$2,400</td><td>$1,900</td><td><strong>$12,550&ndash;$17,420</strong></td></tr>
    <tr><td>M9</td><td>700&ndash;1,050</td><td>$10,500&ndash;$16,800</td><td>$3,000</td><td>$2,500</td><td><strong>$16,000&ndash;$22,300</strong></td></tr>
    <tr><td>M10</td><td>880&ndash;1,300</td><td>$13,200&ndash;$20,800</td><td>$3,800</td><td>$3,200</td><td><strong>$20,200&ndash;$27,800</strong></td></tr>
    <tr><td>M11</td><td>1,050&ndash;1,600</td><td>$15,750&ndash;$25,600</td><td>$4,500</td><td>$3,900</td><td><strong>$24,150&ndash;$34,000</strong></td></tr>
    <tr><td>M12</td><td>1,250&ndash;1,900</td><td>$18,750&ndash;$30,400</td><td>$5,500</td><td>$4,800</td><td><strong>$29,050&ndash;$40,700</strong></td></tr>
  </table>

  <div class="highlight">
    <strong>Year 1 Total Revenue (All Channels): $128,615 &ndash; $179,510</strong><br/>
    Includes subscription MRR, credit pack sales, premium add-on purchases, and donation income. Lower bound = organic growth only. Upper bound = one viral moment or successful BookTok influencer partnership. Both bounds track above the median for niche AI SaaS startups.
  </div>

  <p><em>Note: Donation revenue (~$200&ndash;$500/month by M12) is excluded from the table for conservatism but included in the annual total range. Annual billing subscribers are modeled at 30% adoption by M6.</em></p>
</div>

<!-- 5-YEAR PROJECTION -->
<div class="page-break"></div>
<div class="page">
  <h2>5-Year Growth Projection</h2>
  <p>Modeled using three scenarios based on industry CAGR benchmarks for niche AI SaaS companies. Updated to include all 7 revenue channels&mdash;add-ons and credit packs grow faster than base subscriptions as the user base matures.</p>

  <table>
    <tr>
      <th>Year</th>
      <th>Conservative (60% YoY)</th>
      <th>Moderate (100% YoY)</th>
      <th>Aggressive (150% YoY)</th>
    </tr>
    <tr><td><strong>Year 1</strong></td><td>$129K</td><td>$155K</td><td>$180K</td></tr>
    <tr><td><strong>Year 2</strong></td><td>$206K</td><td>$310K</td><td>$450K</td></tr>
    <tr><td><strong>Year 3</strong></td><td>$330K</td><td>$620K</td><td>$1,125K</td></tr>
    <tr><td><strong>Year 4</strong></td><td>$528K</td><td>$1,240K</td><td>$2,813K</td></tr>
    <tr><td><strong>Year 5</strong></td><td>$845K</td><td>$2,480K</td><td>$7,031K</td></tr>
    <tr style="background:#FDF8E8;">
      <td><strong>5-Year Cumulative</strong></td>
      <td><strong>~$2.04M</strong></td>
      <td><strong>~$4.81M</strong></td>
      <td><strong>~$11.60M</strong></td>
    </tr>
  </table>

  <h3>Revenue Mix by Year 5 (Moderate Scenario)</h3>
  <table>
    <tr>
      <th>Channel</th>
      <th>% of Revenue</th>
      <th>Est. Annual</th>
      <th>Gross Margin</th>
    </tr>
    <tr><td>Monthly Subscriptions</td><td>40%</td><td>$992K</td><td>72&ndash;85%</td></tr>
    <tr><td>Annual Subscriptions</td><td>22%</td><td>$546K</td><td>72&ndash;85%</td></tr>
    <tr><td>Credit Packs</td><td>18%</td><td>$446K</td><td>72&ndash;83%</td></tr>
    <tr><td>Premium Add-Ons</td><td>14%</td><td>$347K</td><td>90&ndash;96%</td></tr>
    <tr><td>Donations</td><td>3%</td><td>$74K</td><td>~95%</td></tr>
    <tr style="background:#FDF8E8;"><td><strong>Total</strong></td><td><strong>100%</strong></td><td><strong>~$2.48M</strong></td><td><strong>78% blended</strong></td></tr>
  </table>

  <h3>Scenario Drivers</h3>

  <p><strong>Conservative ($2.04M cumulative)</strong> &mdash; Organic growth via SEO, BookTok, and community. No major funding. 12% median churn. Profitable niche player generating solid lifestyle-business income. Add-on revenue is modest but consistent.</p>

  <p><strong>Moderate ($4.81M cumulative)</strong> &mdash; Seed round ($500K&ndash;$1M), dedicated growth marketer, partnerships with indie author communities and book clubs. Author subscription tiers and B2B licensing for publishing houses. Add-on adoption reaches 25% of subscribers. Net revenue retention exceeds 110%.</p>

  <p><strong>Aggressive ($11.60M cumulative)</strong> &mdash; Series A funding, partnerships with major publishers or streaming platforms. Expansion into author-to-studio pitch decks (visual storyboards for Hollywood). Credit pack and add-on revenue explodes as authors use the platform to pitch adaptations. Commercial License becomes a top revenue add-on.</p>
</div>

<!-- RISKS -->
<div class="page-break"></div>
<div class="page">
  <h2>Key Risks &amp; Mitigations</h2>

  <div class="risk-box">
    <strong>Risk 1: AI Model Commoditization</strong> &mdash; As Sora, Veo, and open-source models improve, raw image/video generation becomes cheaper and more accessible.
  </div>
  <div class="mitigation">
    <strong>Mitigation:</strong> Semona&rsquo;s Dreams&rsquo; value is not the generation layer&mdash;it&rsquo;s the curation, story analysis, and end-to-end pipeline. The AI is the engine; the platform is the experience. Switching costs are high once users have a library of projects. Premium add-ons (AI Book Trailers, Commercial Licenses) further differentiate value beyond raw generation.
  </div>

  <div class="risk-box">
    <strong>Risk 2: High Free-Tier Churn</strong> &mdash; Freemium creative tools typically see 3&ndash;5% conversion rates from free to paid.
  </div>
  <div class="mitigation">
    <strong>Mitigation:</strong> Credit system and tiered feature gating (watermarks, scene limits) create natural upgrade pressure. Book clubs and community features increase stickiness. Annual plans with 16% discount lock in committed users for 12 months, reducing monthly churn by ~40%.
  </div>

  <div class="risk-box">
    <strong>Risk 3: Compute Costs Eating Margins</strong> &mdash; Image + audio + video assembly per project is compute-intensive. Early-stage AI SaaS margins typically run 25&ndash;60%.
  </div>
  <div class="mitigation">
    <strong>Mitigation:</strong> Parallelized generation pipeline (already implemented) reduces wall-clock time and cost per project. Credit packs ensure heavy users pay proportionally to compute consumed. Premium add-ons like Commercial License ($4.99) carry zero AI cost, boosting blended margins to 78%+.
  </div>

  <div class="risk-box">
    <strong>Risk 4: Content Moderation &amp; IP Risk</strong> &mdash; Users may upload copyrighted material. Book-to-video raises derivative work questions.
  </div>
  <div class="mitigation">
    <strong>Mitigation:</strong> Site Library curates public domain and licensed content. Terms of service place responsibility on uploaders. Fair-use provisions apply to personal, non-commercial cinematic interpretations. Commercial License add-on explicitly covers commercial-use permissions.
  </div>

  <div class="risk-box">
    <strong>Risk 5: Revenue Concentration</strong> &mdash; Over-reliance on subscription revenue creates vulnerability to market shifts.
  </div>
  <div class="mitigation">
    <strong>Mitigation:</strong> Seven diversified revenue channels ensure no single source exceeds 40% of total revenue by Year 3. Credit packs, add-ons, and donations provide non-recurring revenue buffers during seasonal subscription fluctuations.
  </div>
</div>

<!-- BOTTOM LINE -->
<div class="page-break"></div>
<div class="page">
  <h2>Bottom Line Assessment</h2>

  <p>Semona&rsquo;s Dreams occupies a <strong>genuinely underserved vertical</strong> in a market growing at 20&ndash;34% annually. The platform is not fighting Runway for general video creators&mdash;it is building the definitive space where books become movies, backed by a <strong>7-channel revenue engine</strong> with industry-leading margin diversity.</p>

  <div class="metric-grid">
    <div class="metric-card">
      <div class="value">$130K&ndash;$190K</div>
      <div class="label">Year 1 Revenue Target</div>
    </div>
    <div class="metric-card">
      <div class="value">$2.0M&ndash;$11.6M</div>
      <div class="label">5-Year Cumulative Range</div>
    </div>
    <div class="metric-card">
      <div class="value">7 Channels</div>
      <div class="label">Revenue Diversification</div>
    </div>
    <div class="metric-card">
      <div class="value">78%+</div>
      <div class="label">Blended Gross Margin</div>
    </div>
  </div>

  <div class="highlight">
    <strong>Recommendation:</strong> The moderate scenario (~$4.8M cumulative, $2.48M in Year 5) is the most probable path with modest seed funding and community-led growth through BookTok and the indie author ecosystem. The addition of premium add-ons, annual billing, and credit packs has increased the Year 1 ceiling by ~$20K and the 5-year moderate cumulative by ~$620K compared to subscription-only projections. The market timing is excellent&mdash;2026 is when AI video quality crosses the &ldquo;good enough for entertainment&rdquo; threshold, and literary IP adaptation demand is at an all-time high.
  </div>

  <div class="footer-note">
    CONFIDENTIAL &mdash; Semona&rsquo;s Dreams &middot; Market Analysis &middot; March 2026<br/>
    Data sources: Grand View Research, Fortune Business Insights, Bessemer Venture Partners, Sacra, ChartMogul, Lighter Capital<br/>
    This document contains forward-looking projections and estimates. Actual results may vary.
  </div>
</div>

</body>
</html>`;
}