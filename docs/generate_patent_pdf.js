const fs = require('fs');
const path = require('path');

const API_KEY = 'c1676b7997a94b6fb7ff03d1dfb4f3f2';

// Read the markdown file
const mdContent = fs.readFileSync(path.join(__dirname, 'PROVISIONAL_PATENT_APPLICATION.md'), 'utf-8');

// Remove the INSTRUCTIONS section
const withoutInstructions = mdContent.replace(
  /## INSTRUCTIONS FOR FILING[\s\S]*?\n---\n/,
  ''
);

// Also remove the cover sheet info (inventor placeholders etc) since ADS handles that
// Keep everything from Section 1 onward
const specStart = withoutInstructions.indexOf('## 1. TITLE OF THE INVENTION');
const headerPart = `# PROVISIONAL PATENT APPLICATION\n## United States Patent and Trademark Office\n\n---\n\n`;
const specBody = withoutInstructions.substring(specStart);

// Convert markdown to HTML
function mdToHtml(md) {
  let html = md;
  
  // Code blocks (``` ... ```)
  html = html.replace(/```([^`]*?)```/gs, (match, code) => {
    return `<pre><code>${code.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</code></pre>`;
  });
  
  // Tables
  html = html.replace(/\n(\|.+\|)\n(\|[-| :]+\|)\n((?:\|.+\|\n?)+)/g, (match, header, sep, body) => {
    const headers = header.split('|').filter(c => c.trim()).map(c => `<th>${c.trim()}</th>`).join('');
    const rows = body.trim().split('\n').map(row => {
      const cells = row.split('|').filter(c => c.trim()).map(c => `<td>${c.trim()}</td>`).join('');
      return `<tr>${cells}</tr>`;
    }).join('');
    return `<table><thead><tr>${headers}</tr></thead><tbody>${rows}</tbody></table>`;
  });
  
  // Headers
  html = html.replace(/^#### (.+)$/gm, '<h4>$1</h4>');
  html = html.replace(/^### (.+)$/gm, '<h3>$1</h3>');
  html = html.replace(/^## (.+)$/gm, '<h2>$1</h2>');
  html = html.replace(/^# (.+)$/gm, '<h1>$1</h1>');
  
  // Bold and italic
  html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/\*(.+?)\*/g, '<em>$1</em>');
  
  // Horizontal rules
  html = html.replace(/^---$/gm, '<hr>');
  
  // Lists (unordered)
  html = html.replace(/^- (.+)$/gm, '<li>$1</li>');
  html = html.replace(/(<li>.*<\/li>\n?)+/g, (match) => `<ul>${match}</ul>`);
  
  // Ordered lists
  html = html.replace(/^\d+\. (.+)$/gm, '<li>$1</li>');
  
  // Paragraphs - wrap non-tag lines
  const lines = html.split('\n');
  const result = [];
  let inPre = false;
  for (const line of lines) {
    if (line.includes('<pre>')) inPre = true;
    if (line.includes('</pre>')) inPre = false;
    if (!inPre && line.trim() && !line.trim().startsWith('<') && !line.trim().startsWith('|')) {
      result.push(`<p>${line}</p>`);
    } else {
      result.push(line);
    }
  }
  return result.join('\n');
}

const bodyHtml = mdToHtml(headerPart + specBody);

const fullHtml = `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<title>Provisional Patent Application - Semona's Dreams</title>
<style>
  @page {
    margin: 1in;
    @bottom-center {
      content: "Page " counter(page) " of " counter(pages);
      font-size: 10px;
      color: #666;
    }
  }
  body {
    font-family: 'Times New Roman', Times, serif;
    font-size: 12pt;
    line-height: 1.6;
    color: #000;
    max-width: 100%;
  }
  h1 {
    text-align: center;
    font-size: 16pt;
    margin-bottom: 5px;
    text-transform: uppercase;
  }
  h2 {
    font-size: 14pt;
    margin-top: 24pt;
    margin-bottom: 12pt;
    border-bottom: 1px solid #333;
    padding-bottom: 4pt;
  }
  h3 {
    font-size: 13pt;
    margin-top: 18pt;
    margin-bottom: 8pt;
  }
  h4 {
    font-size: 12pt;
    margin-top: 14pt;
    margin-bottom: 6pt;
  }
  p {
    margin: 6pt 0;
    text-align: justify;
  }
  pre {
    font-family: 'Courier New', Courier, monospace;
    font-size: 9pt;
    background: #f5f5f5;
    border: 1px solid #ddd;
    padding: 8pt;
    margin: 10pt 0;
    white-space: pre-wrap;
    word-wrap: break-word;
    page-break-inside: avoid;
  }
  code {
    font-family: 'Courier New', Courier, monospace;
    font-size: 9pt;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    margin: 10pt 0;
    font-size: 10pt;
    page-break-inside: avoid;
  }
  th, td {
    border: 1px solid #333;
    padding: 5pt 8pt;
    text-align: left;
  }
  th {
    background: #e8e8e8;
    font-weight: bold;
  }
  ul, ol {
    margin: 6pt 0 6pt 20pt;
    padding: 0;
  }
  li {
    margin: 3pt 0;
  }
  hr {
    border: none;
    border-top: 1px solid #999;
    margin: 16pt 0;
  }
  strong {
    font-weight: bold;
  }
  em {
    font-style: italic;
  }
  .claim {
    margin-left: 20pt;
  }
</style>
</head>
<body>
${bodyHtml}
</body>
</html>`;

async function generatePdf() {
  console.log('Creating PDF request...');
  
  const createRes = await fetch('https://apps.abacus.ai/api/createConvertHtmlToPdfRequest', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      deployment_token: API_KEY,
      html_content: fullHtml,
      pdf_options: {
        format: 'Letter',
        margin: { top: '1in', right: '1in', bottom: '1in', left: '1in' },
        print_background: true,
        display_header_footer: true,
        header_template: '<div style="font-size:9px;width:100%;text-align:center;color:#666;">Provisional Patent Application — System and Method for Automated Literary-to-Cinematic Transformation</div>',
        footer_template: '<div style="font-size:9px;width:100%;text-align:center;color:#666;">Page <span class="pageNumber"></span> of <span class="totalPages"></span></div>'
      }
    })
  });
  
  const createData = await createRes.json();
  console.log('Create response:', JSON.stringify(createData));
  
  if (!createData.request_id) {
    console.error('No request_id returned');
    process.exit(1);
  }
  
  const requestId = createData.request_id;
  console.log('Request ID:', requestId);
  
  // Poll for completion
  let attempts = 0;
  while (attempts < 120) {
    await new Promise(r => setTimeout(r, 2000));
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
        const outPath = path.join(__dirname, 'PROVISIONAL_PATENT_SPECIFICATION.pdf');
        fs.writeFileSync(outPath, pdfBuffer);
        console.log(`PDF saved to: ${outPath} (${pdfBuffer.length} bytes)`);
        return;
      }
    } else if (status === 'FAILED') {
      console.error('PDF generation failed:', statusData);
      process.exit(1);
    }
    
    if (attempts % 10 === 0) console.log(`Still processing... (attempt ${attempts})`);
  }
  
  console.error('Timed out waiting for PDF');
  process.exit(1);
}

generatePdf().catch(err => {
  console.error('Error:', err);
  process.exit(1);
});
