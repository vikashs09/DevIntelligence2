import icon from "../assets/dev-intelligence-icon.png";

export function escapePrintHtml(value = "") {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[ch]));
}

export function buildBrandedPrintHtml({ title, subtitle = "", bodyHtml }) {
  const logoSrc =
    typeof window !== "undefined" ? new URL(icon, window.location.href).href : icon;
  const safeTitle = escapePrintHtml(title);
  const safeSub = escapePrintHtml(subtitle);

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${safeTitle} · Dev Intelligence</title>
  <style>
    @page { size: auto; margin: 14mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    html, body {
      margin: 0;
      padding: 0;
      background: #ffffff;
      color: #0f172a;
      font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif;
      font-size: 13px;
      line-height: 1.55;
    }
    .print-watermark {
      position: fixed;
      inset: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 10px;
      pointer-events: none;
      z-index: 0;
      opacity: 0.055;
      transform: rotate(-26deg);
      user-select: none;
    }
    .print-watermark img {
      width: 140px;
      height: 140px;
      object-fit: contain;
      filter: grayscale(20%);
    }
    .print-watermark span {
      font-size: 34px;
      font-weight: 800;
      letter-spacing: 0.22em;
      color: #1e3a8a;
      text-transform: uppercase;
    }
    .print-container {
      position: relative;
      z-index: 1;
      padding: 24px 28px;
      max-width: 100%;
    }
    .print-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      padding-bottom: 16px;
      margin-bottom: 20px;
      border-bottom: 2px solid #e2e8f0;
    }
    .print-brand {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .print-brand img {
      width: 40px;
      height: 40px;
      object-fit: contain;
      border-radius: 10px;
    }
    .print-brand strong {
      display: block;
      font-size: 17px;
      font-weight: 800;
      color: #0f172a;
      letter-spacing: -0.02em;
    }
    .print-brand small {
      display: block;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.12em;
      color: #2563eb;
      text-transform: uppercase;
    }
    .print-meta {
      text-align: right;
      font-size: 11.5px;
      color: #64748b;
    }
    .print-title {
      margin: 0 0 4px;
      font-size: 22px;
      font-weight: 800;
      color: #0f172a;
    }
    .print-sub {
      margin: 0 0 20px;
      font-size: 12.5px;
      color: #475569;
    }
    .print-actions {
      margin-bottom: 18px;
    }
    .print-actions button {
      padding: 8px 16px;
      border-radius: 8px;
      border: 0;
      background: #2563eb;
      color: #ffffff;
      font-weight: 600;
      cursor: pointer;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 10px;
      margin: 14px 0 20px;
    }
    .card {
      padding: 12px 14px;
      border: 1px solid #cbd5e1;
      border-radius: 10px;
      background: rgba(248, 250, 252, 0.9);
      break-inside: avoid;
    }
    .card b {
      display: block;
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: #475569;
    }
    .card h2, .card strong {
      margin: 4px 0 0;
      font-size: 20px;
      color: #0f172a;
    }
    .note-print-card {
      border: 1px solid #cbd5e1;
      border-radius: 12px;
      padding: 16px 18px;
      margin-bottom: 14px;
      background: rgba(255, 255, 255, 0.92);
      break-inside: auto;
    }
    .note-print-card .meta {
      display: flex;
      justify-content: space-between;
      font-size: 11px;
      font-weight: 700;
      color: #2563eb;
      letter-spacing: 0.06em;
      margin-bottom: 6px;
    }
    .note-print-card h2 {
      margin: 0 0 8px;
      font-size: 17px;
      color: #0f172a;
    }
    .tags {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-bottom: 8px;
    }
    .tags span {
      font-size: 11px;
      padding: 2px 8px;
      border-radius: 999px;
      background: #eff6ff;
      color: #1d4ed8;
    }
    pre {
      margin: 0;
      white-space: pre-wrap;
      word-break: break-word;
      overflow-wrap: anywhere;
      font-family: inherit;
      font-size: 12.5px;
      color: #1e293b;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      table-layout: fixed;
      margin-top: 10px;
    }
    thead { display: table-header-group; }
    tr { break-inside: avoid; }
    th, td {
      padding: 7px 8px;
      border: 1px solid #cbd5e1;
      text-align: left;
      font-size: 11.5px;
      word-break: break-word;
      overflow-wrap: anywhere;
      vertical-align: top;
    }
    th {
      background: #eff6ff;
      color: #1e3a8a;
      font-weight: 700;
    }
    tr:nth-child(even) td { background: #f8fafc; }
    .row {
      padding: 8px 0;
      border-bottom: 1px solid #e2e8f0;
      break-inside: avoid;
    }
    .risk {
      padding: 10px 12px;
      border: 1px solid #fecaca;
      background: #fff5f5;
      border-radius: 10px;
      margin: 8px 0;
      break-inside: avoid;
    }
    .muted { color: #64748b; }
    h2.section-head {
      margin: 20px 0 8px;
      font-size: 15px;
      color: #0f172a;
      border-bottom: 1px solid #e2e8f0;
      padding-bottom: 4px;
    }
    @media print {
      .print-actions { display: none !important; }
      .print-container { padding: 0; }
    }
  </style>
</head>
<body>
  <div class="print-watermark" aria-hidden="true">
    <img src="${logoSrc}" alt="" />
    <span>DEV INTELLIGENCE</span>
  </div>
  <div class="print-container">
    <header class="print-header">
      <div class="print-brand">
        <img src="${logoSrc}" alt="Dev Intelligence" />
        <div>
          <strong>Dev Intelligence</strong>
          <small>Engineering Intelligence Platform</small>
        </div>
      </div>
      <div class="print-meta">
        <div>Generated ${escapePrintHtml(new Date().toLocaleString())}</div>
      </div>
    </header>
    <div class="print-actions">
      <button type="button" onclick="window.print()">Print / Save as PDF</button>
    </div>
    <h1 class="print-title">${safeTitle}</h1>
    ${safeSub ? `<p class="print-sub">${safeSub}</p>` : ""}
    ${bodyHtml}
  </div>
</body>
</html>`;
}

export function openBrandedPrint({ title, subtitle = "", bodyHtml }) {
  const w = window.open("", "_blank", "width=1024,height=900");
  if (!w) return false;
  const html = buildBrandedPrintHtml({ title, subtitle, bodyHtml });
  w.document.write(html);
  w.document.close();
  w.focus();
  setTimeout(() => {
    try {
      w.print();
    } catch {
      // User can still click the Print / Save as PDF button in the preview window.
    }
  }, 450);
  return true;
}
