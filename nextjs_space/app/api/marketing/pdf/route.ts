import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

export async function GET() {
  try {
    const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;600;700&family=Inter:wght@400;500;600&display=swap');
    
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { 
      font-family: 'Inter', sans-serif; 
      background: #0a0a0a;
      color: #fff;
      line-height: 1.6;
    }
    .page { 
      padding: 60px 50px; 
      page-break-after: always;
      min-height: 100vh;
      position: relative;
    }
    .page:last-child { page-break-after: auto; }
    
    .gold { color: #D4AF37; }
    .platinum { color: #E5E4E2; }
    .muted { color: #9CA3AF; }
    
    h1 { 
      font-family: 'Playfair Display', serif; 
      font-size: 48px; 
      font-weight: 700;
      margin-bottom: 16px;
    }
    h2 { 
      font-family: 'Playfair Display', serif; 
      font-size: 32px; 
      font-weight: 600;
      margin-bottom: 24px;
      border-bottom: 2px solid #D4AF37;
      padding-bottom: 12px;
    }
    h3 { 
      font-size: 22px; 
      font-weight: 600;
      margin-bottom: 12px;
      color: #D4AF37;
    }
    
    .header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 50px;
      padding-bottom: 20px;
      border-bottom: 1px solid #333;
    }
    .logo-text {
      font-family: 'Playfair Display', serif;
      font-size: 28px;
      font-weight: 600;
    }
    .tagline {
      font-size: 14px;
      color: #9CA3AF;
    }
    
    .hero {
      text-align: center;
      padding: 60px 0;
    }
    .hero-title {
      font-size: 56px;
      line-height: 1.2;
      margin-bottom: 24px;
    }
    .hero-subtitle {
      font-size: 20px;
      color: #E5E4E2;
      max-width: 600px;
      margin: 0 auto 40px;
    }
    
    .stat-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 30px;
      margin: 40px 0;
    }
    .stat-box {
      background: linear-gradient(135deg, #1a1a1a 0%, #111 100%);
      border: 1px solid #333;
      border-radius: 16px;
      padding: 30px;
      text-align: center;
    }
    .stat-number {
      font-family: 'Playfair Display', serif;
      font-size: 48px;
      font-weight: 700;
      color: #D4AF37;
    }
    .stat-label {
      font-size: 14px;
      color: #9CA3AF;
      margin-top: 8px;
    }
    
    .section { margin: 50px 0; }
    
    .two-col {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 40px;
    }
    
    .card {
      background: #111;
      border: 1px solid #222;
      border-radius: 12px;
      padding: 24px;
      margin-bottom: 20px;
    }
    .card-icon {
      width: 48px;
      height: 48px;
      background: linear-gradient(135deg, #D4AF37 0%, #B8960C 100%);
      border-radius: 12px;
      margin-bottom: 16px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 24px;
    }
    
    ul { margin-left: 20px; margin-bottom: 20px; }
    li { margin-bottom: 10px; color: #E5E4E2; }
    li::marker { color: #D4AF37; }
    
    .cta-box {
      background: linear-gradient(135deg, #D4AF37 0%, #B8960C 100%);
      color: #000;
      padding: 40px;
      border-radius: 20px;
      text-align: center;
      margin: 50px 0;
    }
    .cta-box h3 {
      color: #000;
      font-size: 28px;
      margin-bottom: 12px;
    }
    .cta-box p {
      color: #333;
      font-size: 16px;
    }
    
    .timeline {
      position: relative;
      padding-left: 30px;
    }
    .timeline::before {
      content: '';
      position: absolute;
      left: 0;
      top: 0;
      bottom: 0;
      width: 2px;
      background: #D4AF37;
    }
    .timeline-item {
      position: relative;
      padding: 20px 0 20px 20px;
      border-bottom: 1px solid #222;
    }
    .timeline-item::before {
      content: '';
      position: absolute;
      left: -34px;
      top: 26px;
      width: 12px;
      height: 12px;
      background: #D4AF37;
      border-radius: 50%;
    }
    .timeline-phase {
      font-size: 12px;
      color: #D4AF37;
      text-transform: uppercase;
      letter-spacing: 1px;
      margin-bottom: 4px;
    }
    
    .footer {
      position: absolute;
      bottom: 40px;
      left: 50px;
      right: 50px;
      text-align: center;
      padding-top: 20px;
      border-top: 1px solid #333;
      color: #666;
      font-size: 12px;
    }
    
    .budget-table {
      width: 100%;
      border-collapse: collapse;
      margin: 20px 0;
    }
    .budget-table th, .budget-table td {
      padding: 12px 16px;
      text-align: left;
      border-bottom: 1px solid #333;
    }
    .budget-table th {
      background: #1a1a1a;
      color: #D4AF37;
      font-weight: 600;
    }
    .budget-table td:last-child {
      text-align: right;
      color: #D4AF37;
      font-weight: 500;
    }
  </style>
</head>
<body>

<!-- Page 1: Cover -->
<div class="page">
  <div class="header">
    <div>
      <div class="logo-text">✨ Semona's Dreams</div>
      <div class="tagline">AI-Powered Book-to-Movie Platform</div>
    </div>
    <div class="muted">Marketing Campaign 2026</div>
  </div>
  
  <div class="hero">
    <h1 class="hero-title">Marketing <span class="gold">Strategy</span> &<br/>Launch Plan</h1>
    <p class="hero-subtitle">
      Transform any book into a cinematic video experience. Targeting authors, parents, educators, and content creators.
    </p>
  </div>
  
  <div class="stat-grid">
    <div class="stat-box">
      <div class="stat-number">$4.2B</div>
      <div class="stat-label">Self-Publishing Market</div>
    </div>
    <div class="stat-box">
      <div class="stat-number">78%</div>
      <div class="stat-label">Authors Want Video Content</div>
    </div>
    <div class="stat-box">
      <div class="stat-number">10x</div>
      <div class="stat-label">Video Engagement vs Text</div>
    </div>
  </div>
  
  <div class="footer">Confidential - Semona's Dreams Marketing Plan</div>
</div>

<!-- Page 2: Target Audiences -->
<div class="page">
  <div class="header">
    <div class="logo-text gold">Target Audiences</div>
    <div class="muted">Page 2</div>
  </div>
  
  <h2>Primary Markets</h2>
  
  <div class="two-col">
    <div class="card">
      <div class="card-icon">📚</div>
      <h3>Self-Published Authors</h3>
      <p class="platinum" style="margin-bottom: 12px;">Market Size: 4M+ active authors</p>
      <ul>
        <li>Already creating content, want visual marketing</li>
        <li>Need cost-effective video production</li>
        <li>Active on BookTok, AuthorTube</li>
        <li>High willingness to invest in promotion</li>
      </ul>
    </div>
    
    <div class="card">
      <div class="card-icon">👶</div>
      <h3>Parents & Educators</h3>
      <p class="platinum" style="margin-bottom: 12px;">Market Size: 85M+ US households with children</p>
      <ul>
        <li>Huge demand for personalized kids' content</li>
        <li>Value educational + entertaining media</li>
        <li>AI book creation is breakthrough feature</li>
        <li>Strong word-of-mouth potential</li>
      </ul>
    </div>
    
    <div class="card">
      <div class="card-icon">🎬</div>
      <h3>Content Creators</h3>
      <p class="platinum" style="margin-bottom: 12px;">Market Size: 50M+ global creators</p>
      <ul>
        <li>YouTubers, TikTokers need unique content</li>
        <li>Storytelling channels growing 200%+ YoY</li>
        <li>Always seeking differentiation</li>
        <li>High social proof potential</li>
      </ul>
    </div>
    
    <div class="card">
      <div class="card-icon">🏢</div>
      <h3>Small Publishers</h3>
      <p class="platinum" style="margin-bottom: 12px;">Market Size: 15,000+ indie publishers</p>
      <ul>
        <li>Need innovative marketing tools</li>
        <li>Competing with big publishers</li>
        <li>Studio plan ideal for batch processing</li>
        <li>B2B partnership opportunities</li>
      </ul>
    </div>
  </div>
  
  <div class="footer">Confidential - Semona's Dreams Marketing Plan</div>
</div>

<!-- Page 3: Marketing Channels -->
<div class="page">
  <div class="header">
    <div class="logo-text gold">Marketing Channels</div>
    <div class="muted">Page 3</div>
  </div>
  
  <h2>Channel Strategy</h2>
  
  <div class="section">
    <h3>🎯 Influencer Outreach</h3>
    <div class="two-col" style="margin-top: 20px;">
      <div>
        <p class="platinum" style="font-weight: 600; margin-bottom: 8px;">BookTok Creators</p>
        <ul>
          <li>Partner with 20-50 micro-influencers (10K-100K followers)</li>
          <li>Free Visionary plan for 3 months in exchange for reviews</li>
          <li>Target: "Book trailer" and "AI storytelling" niches</li>
        </ul>
      </div>
      <div>
        <p class="platinum" style="font-weight: 600; margin-bottom: 8px;">Parenting Influencers</p>
        <ul>
          <li>Partner with "Mommy bloggers" and family YouTubers</li>
          <li>Showcase AI kids' book creation</li>
          <li>Target: "Educational content" and "Personalized gifts"</li>
        </ul>
      </div>
    </div>
  </div>
  
  <div class="section">
    <h3>🌐 Community Engagement</h3>
    <ul>
      <li><strong>Reddit:</strong> r/selfpublish (180K), r/writing (3.2M), r/KidsBooks (50K)</li>
      <li><strong>Facebook Groups:</strong> Indie Author Alliance (45K), Self-Publishing School (120K)</li>
      <li><strong>Discord:</strong> Writing communities, NaNoWriMo servers</li>
      <li><strong>Wattpad:</strong> Partner for cross-promotion to 90M+ users</li>
    </ul>
  </div>
  
  <div class="section">
    <h3>📧 Email & Content Marketing</h3>
    <ul>
      <li>Weekly newsletter: "Dream Scenes" - tips, featured videos, success stories</li>
      <li>Blog content: SEO-focused articles on book marketing, AI tools</li>
      <li>Lead magnets: "5 Ways to Market Your Book with Video" ebook</li>
      <li>Case studies: Before/after author success stories</li>
    </ul>
  </div>
  
  <div class="cta-box">
    <h3>Partnership Opportunities</h3>
    <p>Lulu, Blurb, Kindle Direct Publishing, Reedsy, Scrivener, Draft2Digital</p>
  </div>
  
  <div class="footer">Confidential - Semona's Dreams Marketing Plan</div>
</div>

<!-- Page 4: Launch Timeline -->
<div class="page">
  <div class="header">
    <div class="logo-text gold">Launch Timeline</div>
    <div class="muted">Page 4</div>
  </div>
  
  <h2>90-Day Launch Plan</h2>
  
  <div class="timeline">
    <div class="timeline-item">
      <div class="timeline-phase">Phase 1: Pre-Launch (Days 1-30)</div>
      <h3 style="margin-top: 8px;">Build Buzz & Beta Testing</h3>
      <ul style="margin-top: 12px;">
        <li>Create 5 stunning demo videos showcasing platform capabilities</li>
        <li>Build waitlist landing page with early access incentives</li>
        <li>Recruit 50 beta testers from target audiences</li>
        <li>Begin influencer outreach and partnership discussions</li>
        <li>Set up social media presence (TikTok, Instagram, YouTube)</li>
      </ul>
    </div>
    
    <div class="timeline-item">
      <div class="timeline-phase">Phase 2: Soft Launch (Days 31-60)</div>
      <h3 style="margin-top: 8px;">Controlled Release & Iteration</h3>
      <ul style="margin-top: 12px;">
        <li>Open to waitlist with Founder's discount (40% off annual)</li>
        <li>Publish first influencer reviews and testimonials</li>
        <li>Launch content marketing campaign (2 articles/week)</li>
        <li>Begin community engagement in target groups</li>
        <li>Gather feedback and iterate on UX</li>
      </ul>
    </div>
    
    <div class="timeline-item">
      <div class="timeline-phase">Phase 3: Public Launch (Days 61-90)</div>
      <h3 style="margin-top: 8px;">Scale & Optimize</h3>
      <ul style="margin-top: 12px;">
        <li>Full public launch with PR push</li>
        <li>Paid advertising: Facebook/Instagram, Google Ads, TikTok</li>
        <li>Launch referral program (Give $10, Get $10 credits)</li>
        <li>Host virtual launch event / webinar</li>
        <li>Pursue podcast appearances and media coverage</li>
      </ul>
    </div>
  </div>
  
  <div class="footer">Confidential - Semona's Dreams Marketing Plan</div>
</div>

<!-- Page 5: Budget & KPIs -->
<div class="page">
  <div class="header">
    <div class="logo-text gold">Budget & Success Metrics</div>
    <div class="muted">Page 5</div>
  </div>
  
  <h2>Marketing Budget (90 Days)</h2>
  
  <table class="budget-table">
    <thead>
      <tr>
        <th>Category</th>
        <th>Activity</th>
        <th>Investment</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>Influencer Marketing</td>
        <td>50 micro-influencer partnerships</td>
        <td>$15,000</td>
      </tr>
      <tr>
        <td>Paid Advertising</td>
        <td>Facebook, Instagram, TikTok, Google</td>
        <td>$20,000</td>
      </tr>
      <tr>
        <td>Content Production</td>
        <td>Demo videos, blog content, graphics</td>
        <td>$8,000</td>
      </tr>
      <tr>
        <td>PR & Media</td>
        <td>Press releases, podcast bookings</td>
        <td>$5,000</td>
      </tr>
      <tr>
        <td>Tools & Software</td>
        <td>Email marketing, analytics, design</td>
        <td>$2,000</td>
      </tr>
      <tr style="font-weight: 600; background: #1a1a1a;">
        <td colspan="2">Total 90-Day Budget</td>
        <td style="font-size: 20px;">$50,000</td>
      </tr>
    </tbody>
  </table>
  
  <h2 style="margin-top: 40px;">Key Performance Indicators</h2>
  
  <div class="stat-grid">
    <div class="stat-box">
      <div class="stat-number">5,000</div>
      <div class="stat-label">Waitlist Signups (Day 30)</div>
    </div>
    <div class="stat-box">
      <div class="stat-number">1,000</div>
      <div class="stat-label">Paid Users (Day 90)</div>
    </div>
    <div class="stat-box">
      <div class="stat-number">$25K</div>
      <div class="stat-label">Monthly Revenue Target</div>
    </div>
  </div>
  
  <div class="two-col" style="margin-top: 30px;">
    <div class="card">
      <h3>Conversion Targets</h3>
      <ul>
        <li>Waitlist → Free Trial: 40%</li>
        <li>Free Trial → Paid: 15%</li>
        <li>Monthly → Annual: 30%</li>
        <li>Churn Rate: < 5%/month</li>
      </ul>
    </div>
    <div class="card">
      <h3>Engagement Targets</h3>
      <ul>
        <li>Social Media Followers: 10K+</li>
        <li>Email List: 8,000+</li>
        <li>Average Videos Created: 3/user</li>
        <li>NPS Score: > 50</li>
      </ul>
    </div>
  </div>
  
  <div class="footer">Confidential - Semona's Dreams Marketing Plan</div>
</div>

<!-- Page 6: Next Steps -->
<div class="page">
  <div class="header">
    <div class="logo-text gold">Immediate Action Items</div>
    <div class="muted">Page 6</div>
  </div>
  
  <h2>What to Do This Week</h2>
  
  <div class="section">
    <div class="card" style="border-left: 4px solid #D4AF37;">
      <h3>1. Create Demo Content</h3>
      <p class="platinum">Generate 3-5 stunning sample book-to-video transformations:</p>
      <ul style="margin-top: 12px;">
        <li>One children's picture book (showcase AI creation)</li>
        <li>One fantasy chapter (showcase dramatic narration)</li>
        <li>One romance excerpt (showcase emotional storytelling)</li>
      </ul>
    </div>
    
    <div class="card" style="border-left: 4px solid #D4AF37;">
      <h3>2. Launch Waitlist</h3>
      <p class="platinum">Create a compelling pre-launch landing page with:</p>
      <ul style="margin-top: 12px;">
        <li>Early access signup with email capture</li>
        <li>Founder's pricing (40% off for first 100)</li>
        <li>Share incentives (bonus credits for referrals)</li>
      </ul>
    </div>
    
    <div class="card" style="border-left: 4px solid #D4AF37;">
      <h3>3. Start Influencer Outreach</h3>
      <p class="platinum">Identify and contact 20 potential partners:</p>
      <ul style="margin-top: 12px;">
        <li>Search #BookTok, #WritingCommunity, #KidsBooks on TikTok</li>
        <li>Find self-publishing coaches on YouTube</li>
        <li>Offer free Visionary access for honest reviews</li>
      </ul>
    </div>
    
    <div class="card" style="border-left: 4px solid #D4AF37;">
      <h3>4. Set Up Analytics</h3>
      <p class="platinum">Ensure you can track success from day one:</p>
      <ul style="margin-top: 12px;">
        <li>Google Analytics 4 for website tracking</li>
        <li>Conversion tracking for signups</li>
        <li>UTM parameters for campaign attribution</li>
      </ul>
    </div>
  </div>
  
  <div class="cta-box">
    <h3>Ready to Launch Your Dream?</h3>
    <p style="font-size: 18px;">Start by creating compelling demo content today.<br/>Your first viral video is just a click away.</p>
  </div>
  
  <div class="footer">Confidential - Semona's Dreams Marketing Plan © 2026</div>
</div>

</body>
</html>`;

    // Step 1: Create the PDF generation request
    const createResponse = await fetch('https://apps.abacus.ai/api/createConvertHtmlToPdfRequest', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        deployment_token: process.env.ABACUSAI_API_KEY,
        html_content: html,
        pdf_options: { format: 'A4', print_background: true, margin: { top: '0', right: '0', bottom: '0', left: '0' } },
      }),
    });

    if (!createResponse.ok) {
      return NextResponse.json({ error: 'Failed to create PDF request' }, { status: 500 });
    }

    const { request_id } = await createResponse.json();
    if (!request_id) {
      return NextResponse.json({ error: 'No request ID returned' }, { status: 500 });
    }

    // Step 2: Poll for status
    const maxAttempts = 120;
    let attempts = 0;

    while (attempts < maxAttempts) {
      await new Promise(r => setTimeout(r, 1500));

      const statusResponse = await fetch('https://apps.abacus.ai/api/getConvertHtmlToPdfStatus', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ request_id, deployment_token: process.env.ABACUSAI_API_KEY }),
      });

      const statusResult = await statusResponse.json();
      const status = statusResult?.status || 'FAILED';

      if (status === 'SUCCESS' && statusResult?.result?.result) {
        const pdfBuffer = Buffer.from(statusResult.result.result, 'base64');
        return new NextResponse(pdfBuffer, {
          headers: {
            'Content-Type': 'application/pdf',
            'Content-Disposition': 'attachment; filename="Semonas-Dreams-Marketing-Campaign.pdf"',
          },
        });
      } else if (status === 'FAILED') {
        return NextResponse.json({ error: 'PDF generation failed' }, { status: 500 });
      }
      attempts++;
    }

    return NextResponse.json({ error: 'PDF generation timed out' }, { status: 500 });
  } catch (error) {
    console.error('Error generating PDF:', error);
    return NextResponse.json({ error: 'Failed to generate PDF' }, { status: 500 });
  }
}
