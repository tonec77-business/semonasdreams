const fs = require('fs');
const path = require('path');

const API_KEY = 'c1676b7997a94b6fb7ff03d1dfb4f3f2';
const DOCS_DIR = __dirname;

// Base64 encode the logo for embedding
const logoPath = path.join(DOCS_DIR, 'hummingbird-logo.png');
const logoBase64 = fs.readFileSync(logoPath).toString('base64');
const logoDataUri = `data:image/png;base64,${logoBase64}`;

const docs = [
  {
    name: 'Cost & Margins',
    htmlFile: 'Semonas_Dreams_Cost_Margins.html',
    pdfFile: 'Semonas_Dreams_Cost_Margins.pdf',
    hasLogo: true,
  },
  {
    name: 'Competitive Analysis',
    htmlFile: 'Semonas_Dreams_Competitive_Analysis.html',
    pdfFile: 'Semonas_Dreams_Competitive_Analysis.pdf',
    hasLogo: true,
  },
  {
    name: 'Market Analysis',
    htmlFile: 'Semonas_Dreams_Market_Analysis_2026.html',
    pdfFile: 'Semonas_Dreams_Market_Analysis_2026.pdf',
    hasLogo: true,
  },
];

async function generatePdf(doc) {
  console.log(`\n--- Generating PDF: ${doc.name} ---`);
  
  let html = fs.readFileSync(path.join(DOCS_DIR, doc.htmlFile), 'utf-8');
  
  // Replace local logo references with base64 data URI
  if (doc.hasLogo) {
    html = html.replace(/src="hummingbird-logo\.png"/g, `src="${logoDataUri}"`);
  }
  
  const createRes = await fetch('https://apps.abacus.ai/api/createConvertHtmlToPdfRequest', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      deployment_token: API_KEY,
      html_content: html,
      pdf_options: {
        format: 'Letter',
        margin: { top: '0.5in', right: '0.5in', bottom: '0.5in', left: '0.5in' },
        print_background: true,
      }
    })
  });
  
  const createData = await createRes.json();
  
  if (!createData.request_id) {
    console.error(`Failed to create request for ${doc.name}:`, createData);
    return false;
  }
  
  const requestId = createData.request_id;
  console.log(`Request ID: ${requestId}`);
  
  // Poll for completion
  let attempts = 0;
  while (attempts < 120) {
    await new Promise(r => setTimeout(r, 3000));
    attempts++;
    
    const statusRes = await fetch('https://apps.abacus.ai/api/getConvertHtmlToPdfStatus', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ request_id: requestId, deployment_token: API_KEY })
    });
    
    const statusData = await statusRes.json();
    const status = statusData?.status || 'FAILED';
    
    if (status === 'SUCCESS') {
      if (statusData?.result?.result) {
        const pdfBuffer = Buffer.from(statusData.result.result, 'base64');
        const outPath = path.join(DOCS_DIR, doc.pdfFile);
        fs.writeFileSync(outPath, pdfBuffer);
        console.log(`✅ ${doc.name} PDF saved: ${outPath} (${(pdfBuffer.length / 1024).toFixed(0)} KB)`);
        return true;
      }
    } else if (status === 'FAILED') {
      console.error(`❌ ${doc.name} PDF generation failed:`, JSON.stringify(statusData).slice(0, 500));
      return false;
    }
    
    if (attempts % 10 === 0) console.log(`  Still processing ${doc.name}... (attempt ${attempts})`);
  }
  
  console.error(`❌ ${doc.name} timed out`);
  return false;
}

async function main() {
  console.log('Starting PDF generation for all updated documents...\n');
  
  const results = [];
  for (const doc of docs) {
    const success = await generatePdf(doc);
    results.push({ name: doc.name, success });
  }
  
  console.log('\n\n=== SUMMARY ===');
  results.forEach(r => console.log(`${r.success ? '✅' : '❌'} ${r.name}`));
  
  const allSuccess = results.every(r => r.success);
  if (!allSuccess) process.exit(1);
  console.log('\nAll PDFs generated successfully!');
}

main().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
