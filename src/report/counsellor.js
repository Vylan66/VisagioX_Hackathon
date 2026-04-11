/**
 * @fileoverview Kids Helpline counsellor export.
 * A one-page summary for a minor to share at the start of a Kids Helpline
 * webchat session — removes the burden of having to re-explain everything.
 *
 * Maximum one page. Minimum 16px font in HTML version.
 * Generates both HTML and plain text.
 */

import { formatTimestamp, formatTime } from './metadata.js';

/**
 * @param {import('./payload.js').ReportPayload} payload
 * @param {Awaited<ReturnType<import('./metadata.js').deriveReportMetadata>>} derived
 * @returns {{ html: string, text: string }}
 */
export function generateCounsellorExport(payload, derived) {
  const moments = topMoments(payload);

  return {
    html:  buildHTML(payload, derived, moments),
    text:  buildText(payload, derived, moments),
  };
}

/** Extract the 3–5 most concerning moments in plain language. */
function topMoments(payload) {
  const sorted = [...payload.flaggedMessages]
    .sort((a, b) => {
      // Sort by number of dimension triggers (more triggers = higher concern)
      return b.dimensionTriggers.length - a.dimensionTriggers.length
          || b.messageIndex - a.messageIndex;
    })
    .slice(0, 5);

  return sorted.map(m => {
    const sender = m.sender === 'user' ? 'I wrote' : 'The other person wrote';
    return {
      time:    formatTime(m.timestamp),
      sender:  m.sender,
      text:    m.text,
      reason:  m.flagReason,
      label:   `At ${formatTime(m.timestamp)}, ${sender}: "${m.text}"`,
      concern: m.flagReason,
    };
  });
}

/* ── HTML ────────────────────────────────────────────────────────────── */

function buildHTML(payload, derived, moments) {
  const platformSentence = `This happened on ${payload.platform} over a ${derived.durationMinutes}-minute conversation.`;

  const momentItems = moments.map(m => `
    <li class="moment">
      <p class="moment-text">${escapeHTML(m.label)}</p>
      <p class="moment-concern">${escapeHTML(m.concern)}</p>
    </li>
  `).join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Summary for my Kids Helpline counsellor</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif;
      font-size: 17px;
      line-height: 1.65;
      color: #1a1814;
      background: #f9f8f5;
      padding: 2.5rem 1.5rem;
      max-width: 680px;
      margin: 0 auto;
    }
    .header {
      text-align: center;
      margin-bottom: 2rem;
      padding-bottom: 1.5rem;
      border-bottom: 2px solid #e5e2db;
    }
    .logo-mark {
      display: inline-block;
      background: #1a6b60;
      color: white;
      font-size: 13px;
      font-weight: 700;
      letter-spacing: 0.08em;
      padding: 4px 12px;
      border-radius: 4px;
      margin-bottom: 1rem;
    }
    h1 {
      font-size: 1.5rem;
      font-weight: 700;
      color: #1c1a17;
      margin-bottom: 0.5rem;
    }
    .subtitle {
      font-size: 1rem;
      color: #68635b;
    }
    .opening {
      background: #e7f3f1;
      border-left: 4px solid #1a6b60;
      padding: 1rem 1.25rem;
      border-radius: 0 8px 8px 0;
      margin-bottom: 1.75rem;
      font-size: 1rem;
      color: #1a6b60;
    }
    .section-label {
      font-size: 0.75rem;
      font-weight: 700;
      letter-spacing: 0.1em;
      text-transform: uppercase;
      color: #9a9288;
      margin-bottom: 0.5rem;
    }
    .summary-card {
      background: white;
      border: 1px solid #e5e2db;
      border-radius: 10px;
      padding: 1.25rem;
      margin-bottom: 1.5rem;
    }
    .summary-card p { margin-bottom: 0.5rem; }
    .summary-card p:last-child { margin-bottom: 0; }
    .moments-list {
      list-style: none;
      margin-bottom: 1.5rem;
    }
    .moment {
      background: white;
      border: 1px solid #e5e2db;
      border-radius: 10px;
      padding: 1rem 1.25rem;
      margin-bottom: 0.75rem;
    }
    .moment-text {
      font-size: 0.9375rem;
      margin-bottom: 0.35rem;
    }
    .moment-concern {
      font-size: 0.8125rem;
      color: #68635b;
      font-style: italic;
    }
    .feelings-section {
      background: #fdf9f3;
      border: 1px dashed #e5e2db;
      border-radius: 10px;
      padding: 1.25rem;
      margin-bottom: 1.5rem;
    }
    .feelings-section h3 {
      font-size: 1rem;
      font-weight: 600;
      margin-bottom: 0.75rem;
    }
    .feelings-line {
      border-bottom: 1px solid #c8c4bc;
      height: 2rem;
    }
    .contact-box {
      background: #1a6b60;
      color: white;
      border-radius: 12px;
      padding: 1.25rem 1.5rem;
      text-align: center;
    }
    .contact-box h3 { font-size: 1rem; font-weight: 600; margin-bottom: 0.75rem; }
    .phone-number {
      font-size: 1.75rem;
      font-weight: 700;
      display: block;
      margin-bottom: 0.5rem;
    }
    .webchat-link {
      display: inline-block;
      background: white;
      color: #1a6b60;
      text-decoration: none;
      font-weight: 600;
      padding: 0.5rem 1rem;
      border-radius: 6px;
      font-size: 0.875rem;
    }
    .footer {
      margin-top: 1.5rem;
      padding-top: 1rem;
      border-top: 1px solid #e5e2db;
      font-size: 0.75rem;
      color: #9a9288;
      text-align: center;
    }
    @media print {
      body { background: white; padding: 1.5rem; }
    }
  </style>
</head>
<body>
  <div class="header">
    <span class="logo-mark">SERAPH</span>
    <h1>Summary for my Kids Helpline counsellor</h1>
    <p class="subtitle">Prepared automatically by Seraph</p>
  </div>

  <div class="opening">
    This was prepared by Seraph to help you understand what happened without me having to repeat everything.
  </div>

  <p class="section-label">What happened</p>
  <div class="summary-card">
    <p>${escapeHTML(platformSentence)} Seraph's analysis flagged ${derived.flagCount} message${derived.flagCount !== 1 ? 's' : ''} of concern.</p>
    <p>The risk level was assessed as <strong>${derived.riskLevel}</strong> with a composite score of <strong>${payload.analysisResult.riskScore}/100</strong>.</p>
    ${payload.analysisResult.tier0Triggered && payload.tier0MatchedPhrase
      ? `<p>An immediate warning was triggered when the phrase <strong>"${escapeHTML(payload.tier0MatchedPhrase)}"</strong> was detected.</p>`
      : ''}
    <p>The other person's account details: display name <strong>${escapeHTML(payload.reportedParty.displayName)}</strong>, username <strong>${escapeHTML(payload.reportedParty.username)}</strong>${payload.reportedParty.statedAge ? `, stated they were ${escapeHTML(payload.reportedParty.statedAge)}` : ''}.
    </p>
  </div>

  <p class="section-label">The most concerning moments</p>
  <ul class="moments-list">
    ${momentItems}
  </ul>

  <div class="feelings-section">
    <h3>How I'm feeling right now:</h3>
    <div class="feelings-line"></div>
  </div>

  <div class="contact-box">
    <h3>Kids Helpline — free, confidential, 24/7</h3>
    <span class="phone-number">1800 55 1800</span>
    <a class="webchat-link" href="https://kidshelpline.com.au/get-help/webchat-counselling">
      Start a webchat
    </a>
  </div>

  <div class="footer">
    Generated by Seraph on ${new Date(derived.generatedAt).toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric' })}.
    No conversation data was transmitted externally.
  </div>
</body>
</html>`;
}

/* ── Plain Text ──────────────────────────────────────────────────────── */

function buildText(payload, derived, moments) {
  const lines = [
    'SUMMARY FOR MY KIDS HELPLINE COUNSELLOR',
    'Prepared by Seraph',
    '',
    'This was prepared by Seraph to help you understand what happened',
    'without me having to repeat everything.',
    '',
    '--- WHAT HAPPENED ---',
    '',
    `This happened on ${payload.platform} over a ${derived.durationMinutes}-minute conversation.`,
    `Seraph flagged ${derived.flagCount} message${derived.flagCount !== 1 ? 's' : ''} of concern.`,
    `Risk level: ${derived.riskLevel} (score: ${payload.analysisResult.riskScore}/100)`,
  ];

  if (payload.analysisResult.tier0Triggered && payload.tier0MatchedPhrase) {
    lines.push(`An immediate warning was triggered by the phrase: "${payload.tier0MatchedPhrase}"`);
  }

  lines.push(
    `Other person: ${payload.reportedParty.displayName} (@${payload.reportedParty.username})`,
    payload.reportedParty.statedAge ? `They said they were: ${payload.reportedParty.statedAge}` : '',
    '',
    '--- THE MOST CONCERNING MOMENTS ---',
    '',
  );

  moments.forEach((m, i) => {
    lines.push(`${i + 1}. ${m.label}`);
    lines.push(`   Why this was concerning: ${m.concern}`);
    lines.push('');
  });

  lines.push(
    '--- HOW I\'M FEELING RIGHT NOW ---',
    '',
    '(space to write before sharing)',
    '',
    '',
    '--- KIDS HELPLINE ---',
    '',
    'Free, confidential, 24/7 for ages 5–25',
    'Phone:   1800 55 1800',
    'Webchat: https://kidshelpline.com.au/get-help/webchat-counselling',
  );

  return lines.filter(l => l !== undefined).join('\n');
}

function escapeHTML(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
