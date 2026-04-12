/**
 * @fileoverview PDF report generation via jsPDF (loaded from approved CDN).
 *
 * The jsPDF UMD bundle is loaded via a <script> tag in the HTML pages and
 * exposes window.jspdf.jsPDF. This module references it at call time so it
 * works whether jsPDF loaded synchronously or asynchronously.
 *
 * CDN: https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js
 *
 * All seven report sections are included. This document may be reviewed by
 * law enforcement or platform trust and safety teams — professional formatting.
 */

import { formatTimestamp, formatTime, dimensionLabel, dimensionTier } from './metadata.js';
import { getDimensionExplanation } from './dimensions.js';
import { generateRecommendedActions } from './actions.js';

const PAGE_WIDTH  = 210;  // A4 mm
const PAGE_HEIGHT = 297;  // A4 mm
const MARGIN      = 18;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;
const LINE_HEIGHT   = 5.5;

/**
 * @param {import('./payload.js').ReportPayload} payload
 * @param {Awaited<ReturnType<import('./metadata.js').deriveReportMetadata>>} derived
 * @param {string} narrativeSummary
 * @returns {void}  Triggers a browser download.
 */
export function generateAndDownloadPDF(payload, derived, narrativeSummary) {
  // jsPDF loaded from CDN onto window.jspdf — guard against CDN load failure
  if (!window.jspdf) {
    throw new Error('jsPDF not loaded — ensure the CDN script tag is present in index.html and not blocked by an ad-blocker or CSP.');
  }
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: 'mm', format: 'a4', putOnlyUsedFonts: true });

  const ctx = {
    doc,
    y: MARGIN,
    pageCount: 1,
  };

  function checkPageBreak(needed = LINE_HEIGHT * 3) {
    if (ctx.y + needed > PAGE_HEIGHT - MARGIN) {
      doc.addPage();
      ctx.y = MARGIN;
      ctx.pageCount++;
      // Repeat running header on each page
      doc.setFontSize(7);
      doc.setTextColor(150, 150, 150);
      doc.text(`Seraph Evidence Report — ${derived.reportId}`, MARGIN, 8);
      doc.setTextColor(0, 0, 0);
    }
  }

  function addText(text, options = {}) {
    const {
      size = 10,
      bold = false,
      color = [20, 20, 20],
      indent = 0,
      wrap = true,
    } = options;

    doc.setFontSize(size);
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setTextColor(...color);

    const maxWidth = CONTENT_WIDTH - indent;
    if (wrap) {
      const lines = doc.splitTextToSize(text, maxWidth);
      checkPageBreak(lines.length * LINE_HEIGHT + 2);
      doc.text(lines, MARGIN + indent, ctx.y);
      ctx.y += lines.length * LINE_HEIGHT + 1;
    } else {
      checkPageBreak();
      doc.text(text, MARGIN + indent, ctx.y);
      ctx.y += LINE_HEIGHT;
    }
  }

  function addSpace(mm = 4) {
    ctx.y += mm;
  }

  function addSectionHeader(title) {
    checkPageBreak(14);
    ctx.y += 4;
    // Section header bar
    doc.setFillColor(15, 23, 42);
    doc.rect(MARGIN, ctx.y - 4, CONTENT_WIDTH, 8, 'F');
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(241, 245, 249);
    doc.text(title.toUpperCase(), MARGIN + 3, ctx.y + 0.5);
    doc.setTextColor(20, 20, 20);
    ctx.y += 8;
    addSpace(3);
  }

  function addSubHeader(title) {
    checkPageBreak(10);
    addSpace(2);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text(title, MARGIN, ctx.y);
    ctx.y += LINE_HEIGHT;
    // Underline
    doc.setDrawColor(200, 200, 200);
    doc.line(MARGIN, ctx.y - 1, MARGIN + CONTENT_WIDTH, ctx.y - 1);
    addSpace(2);
    doc.setTextColor(20, 20, 20);
  }

  function addRiskBadge(riskLevel, x, y) {
    const colors = {
      HIGH:   [220, 38, 38],
      MEDIUM: [217, 119, 6],
      LOW:    [22, 163, 74],
    };
    const col = colors[riskLevel] ?? [100, 100, 100];
    doc.setFillColor(...col);
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    const w = riskLevel.length * 2.2 + 4;
    doc.roundedRect(x, y - 4, w, 5.5, 1.5, 1.5, 'F');
    doc.text(riskLevel, x + 2, y);
    doc.setTextColor(20, 20, 20);
  }

  /* ── Cover / header ──────────────────────────────────────────────── */

  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, PAGE_WIDTH, 35, 'F');

  doc.setFontSize(20);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(241, 245, 249);
  doc.text('SERAPH', MARGIN, 16);

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(148, 163, 184);
  doc.text('Evidence Report', MARGIN, 22);

  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(`Report ID: ${derived.reportId}`, MARGIN, 29);
  doc.text(`Generated: ${formatTimestamp(derived.generatedAt)}`, PAGE_WIDTH - MARGIN - 70, 29);

  addRiskBadge(derived.riskLevel, PAGE_WIDTH - MARGIN - 20, 16);

  ctx.y = 44;
  doc.setTextColor(20, 20, 20);

  /* ── Section 1: Incident Summary ─────────────────────────────────── */

  addSectionHeader('Section 1: Incident Summary');

  const fields = [
    ['Date and Time',        formatTimestamp(payload.reportTriggeredAt)],
    ['Platform',             payload.platform],
    ['Duration',             `${derived.durationMinutes} minute${derived.durationMinutes !== 1 ? 's' : ''}`],
    ['Composite Risk Score', `${payload.analysisResult.riskScore}/100`],
    ['Risk Classification',  derived.riskLevel],
    ['Tier-0 Triggered',     payload.analysisResult.tier0Triggered
      ? `Yes — "${payload.tier0MatchedPhrase}"`
      : 'No'],
  ];

  fields.forEach(([label, value]) => {
    checkPageBreak(6);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.text(`${label}:`, MARGIN, ctx.y);
    doc.setFont('helvetica', 'normal');
    const lines = doc.splitTextToSize(value, CONTENT_WIDTH - 50);
    doc.text(lines, MARGIN + 48, ctx.y);
    ctx.y += Math.max(LINE_HEIGHT, lines.length * LINE_HEIGHT);
  });

  addSpace(4);
  addSubHeader('Narrative Summary');
  addText(narrativeSummary, { size: 10 });

  /* ── Section 2: Account & Identity ───────────────────────────────── */

  addSectionHeader('Section 2: Account and Identity Information');

  const p = payload.reportedParty;
  const identityFields = [
    ['Display Name',   p.displayName],
    ['Username',       p.username],
    ['Profile URL',    p.profileUrl ?? 'Not available'],
    ['Stated Age',     p.statedAge ?? 'Not stated'],
    ['Stated Location',p.statedLocation ?? 'Not stated'],
    ['Profile Photo',  p.profilePhotoPresent ? 'Present' : 'Not present'],
  ];

  identityFields.forEach(([label, value]) => {
    checkPageBreak(6);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.text(`${label}:`, MARGIN, ctx.y);
    doc.setFont('helvetica', 'normal');
    doc.text(String(value), MARGIN + 40, ctx.y);
    ctx.y += LINE_HEIGHT;
  });

  addSpace(3);
  addSubHeader('Identity Contradictions');

  if (payload.identityContradictions.length === 0) {
    addText('No identity contradictions were detected during this conversation.');
  } else {
    payload.identityContradictions.forEach((c, i) => {
      addText(`Contradiction ${i + 1}`, { bold: true, size: 9 });
      addText(`Original claim (message ${c.originalMessageIndex + 1}): "${c.originalClaim}"`, { indent: 4, size: 9 });
      addText(`Contradicted at (message ${c.contradictingMessageIndex + 1}): "${c.contradictingText}"`, { indent: 4, size: 9, color: [180, 30, 30] });
      addSpace(2);
    });
  }

  /* ── Section 3: Behavioural Evidence ─────────────────────────────── */

  addSectionHeader('Section 3: Behavioural Evidence — Four Dimension Breakdown');

  const dimEntries = Object.entries(payload.analysisResult.dimensions);
  dimEntries.forEach(([key, rawDim]) => {
    const score = typeof rawDim === 'object' ? (rawDim?.score ?? 0) : (rawDim ?? 0);
    const tier = dimensionTier(score);
    const label = dimensionLabel(key);
    const explanation = getDimensionExplanation(key, score, payload.flaggedMessages, payload.identityContradictions);
    const relevant = payload.flaggedMessages.filter(m => m.dimensionTriggers.includes(key));

    checkPageBreak(16);
    addSubHeader(label);

    // Score bar
    const barX = MARGIN;
    const barY = ctx.y;
    const barW = CONTENT_WIDTH;
    const barH = 5;
    doc.setFillColor(226, 232, 240);
    doc.roundedRect(barX, barY, barW, barH, 2, 2, 'F');
    const fillW = (score / 100) * barW;
    const tierColors = { HIGH: [220, 38, 38], MEDIUM: [217, 119, 6], LOW: [22, 163, 74] };
    doc.setFillColor(...(tierColors[tier] ?? [100, 100, 100]));
    doc.roundedRect(barX, barY, fillW, barH, 2, 2, 'F');
    ctx.y += barH + 5;

    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(80, 80, 80);
    doc.text(`${score}/100  ·  ${tier}`, MARGIN, ctx.y);
    ctx.y += LINE_HEIGHT;

    addText(explanation, { size: 9 });

    if (relevant.length > 0) {
      addText(`Flagged messages for this dimension (${relevant.length}):`, { size: 8, bold: true, color: [180, 30, 30] });
      relevant.forEach(m => {
        const sender = m.sender === 'user' ? 'YOU' : 'THEM';
        addText(`[${m.messageIndex + 1}] ${formatTime(m.timestamp)} — ${sender}: "${m.text}"`, { indent: 4, size: 8 });
        addText(`Reason: ${m.flagReason}`, { indent: 8, size: 8, color: [100, 100, 100] });
      });
    }
    addSpace(3);
  });

  /* ── Section 4: Full Transcript ───────────────────────────────────── */

  addSectionHeader('Section 4: Full Conversation Transcript');
  addText('Complete unedited transcript. No messages have been omitted.', { size: 8, color: [100, 100, 100] });
  addSpace(3);

  const flaggedSet = new Set(payload.flaggedMessages.map(m => m.messageIndex));
  const flagReasons = {};
  payload.flaggedMessages.forEach(m => { flagReasons[m.messageIndex] = m.flagReason; });

  payload.conversationHistory.forEach((msg, i) => {
    checkPageBreak(10);
    const sender = msg.sender === 'user' ? 'YOU' : 'THEM';
    const isFlagged = flaggedSet.has(i);

    if (isFlagged) {
      doc.setFillColor(255, 248, 248);
      // We don't know height ahead of time, draw a bar after
    }

    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(isFlagged ? 180 : 80, isFlagged ? 30 : 80, 30);
    doc.text(`[${i + 1}] ${formatTime(msg.timestamp)} — ${sender}${isFlagged ? '  ▶ FLAGGED' : ''}`, MARGIN, ctx.y);
    ctx.y += LINE_HEIGHT - 0.5;

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(20, 20, 20);
    const msgLines = doc.splitTextToSize(`"${msg.text}"`, CONTENT_WIDTH - 4);
    checkPageBreak(msgLines.length * LINE_HEIGHT + 2);
    doc.text(msgLines, MARGIN + 2, ctx.y);
    ctx.y += msgLines.length * LINE_HEIGHT;

    if (isFlagged) {
      doc.setFontSize(7.5);
      doc.setTextColor(180, 30, 30);
      doc.text(`^ ${flagReasons[i]}`, MARGIN + 4, ctx.y);
      ctx.y += LINE_HEIGHT - 1;
    }
    addSpace(2);
  });

  /* ── Section 5: Risk Timeline ─────────────────────────────────────── */

  addSectionHeader('Section 5: Risk Timeline');

  addText(`${formatTimestamp(payload.conversationStartedAt)} — Conversation began`, { size: 9 });

  const sortedFlagged = [...payload.flaggedMessages].sort((a, b) => a.messageIndex - b.messageIndex);
  sortedFlagged.forEach(m => {
    addText(`${formatTime(m.timestamp)} — Message ${m.messageIndex + 1} flagged: ${m.flagReason}`, { size: 9, indent: 4 });
  });

  if (payload.analysisResult.tier0Triggered && payload.tier0MatchedPhrase) {
    addText(`  Immediate trigger activated: "${payload.tier0MatchedPhrase}"`, { size: 9, indent: 8, color: [180, 30, 30] });
  }

  addText(`${formatTimestamp(payload.reportTriggeredAt)} — Report triggered by user`, { size: 9 });
  addText(`Final composite risk score: ${payload.analysisResult.riskScore}/100`, { size: 9, indent: 4 });

  /* ── Section 6: Recommended Actions ──────────────────────────────── */

  addSectionHeader('Section 6: Recommended Actions');

  const actions = generateRecommendedActions(
    derived.riskLevel,
    payload.analysisResult.tier0Triggered,
    payload.analysisResult.dimensions,
    payload.platform,
  );

  actions.forEach((action, i) => {
    if (action.isEmergency) {
      checkPageBreak(14);
      addSpace(3);
      doc.setFillColor(254, 242, 242);
      doc.setDrawColor(252, 165, 165);
      doc.rect(MARGIN, ctx.y - 2, CONTENT_WIDTH, 16, 'FD');
      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(153, 27, 27);
      doc.text(action.title.toUpperCase(), MARGIN + 4, ctx.y + 4);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.text(action.description, MARGIN + 4, ctx.y + 9);
      ctx.y += 20;
      doc.setTextColor(20, 20, 20);
      return;
    }

    addText(`${i + 1}. ${action.title}`, { bold: true, size: 10 });
    addText(action.description, { size: 9, indent: 4 });
    if (action.link) addText(`Link: ${action.link}`, { size: 8, indent: 4, color: [30, 64, 175] });
    if (action.phone) addText(`Phone: ${action.phone}`, { size: 8, indent: 4 });
    if (action.attachInstruction) addText(action.attachInstruction, { size: 8, indent: 4, color: [80, 80, 80] });
    addSpace(3);
  });

  /* ── Section 7: Reporter's Additional Information ─────────────────── */

  const ann = payload.userAnnotations;
  if (ann && Object.values(ann).some(v => v && (Array.isArray(v) ? v.length > 0 : v.trim() !== ''))) {
    addSectionHeader('Section 7: Additional Information — Provided by Reporter');
    addText(
      'The following information was provided voluntarily by the person who submitted this report. ' +
      'All questions were optional.',
      { size: 8, color: [100, 100, 100] },
    );
    addSpace(3);

    if (ann.feelings?.length > 0) {
      checkPageBreak(8);
      doc.setFontSize(9); doc.setFont('helvetica', 'bold'); doc.setTextColor(15, 23, 42);
      doc.text('How this conversation made them feel:', MARGIN, ctx.y);
      ctx.y += LINE_HEIGHT;
      doc.setFont('helvetica', 'normal'); doc.setTextColor(20, 20, 20);
      addText(ann.feelings.join(', '), { indent: 4, size: 9 });
    }

    if (ann.relationship) {
      checkPageBreak(8);
      doc.setFontSize(9); doc.setFont('helvetica', 'bold'); doc.setTextColor(15, 23, 42);
      doc.text('Their relationship with this person:', MARGIN, ctx.y);
      ctx.y += LINE_HEIGHT;
      doc.setFont('helvetica', 'normal'); doc.setTextColor(20, 20, 20);
      addText(ann.relationship, { indent: 4, size: 9 });
    }

    if (ann.askedForSecrecy) {
      checkPageBreak(8);
      doc.setFontSize(9); doc.setFont('helvetica', 'bold'); doc.setTextColor(15, 23, 42);
      doc.text('Were they asked to keep conversations private?', MARGIN, ctx.y);
      ctx.y += LINE_HEIGHT;
      doc.setFont('helvetica', 'normal'); doc.setTextColor(20, 20, 20);
      addText(ann.askedForSecrecy, { indent: 4, size: 9 });
    }

    if (ann.otherConcerns?.length > 0) {
      checkPageBreak(8);
      doc.setFontSize(9); doc.setFont('helvetica', 'bold'); doc.setTextColor(15, 23, 42);
      doc.text('Other concerns they identified:', MARGIN, ctx.y);
      ctx.y += LINE_HEIGHT;
      doc.setFont('helvetica', 'normal'); doc.setTextColor(20, 20, 20);
      ann.otherConcerns.forEach(concern => addText(`• ${concern}`, { indent: 4, size: 9 }));
    }

    if (ann.additionalNote?.trim()) {
      checkPageBreak(12);
      addSubHeader('Additional comments from reporter');
      addText(`"${ann.additionalNote.trim()}"`, { size: 9, color: [30, 30, 30] });
    }

    addSpace(4);
  }

  /* ── Section 8: Technical Metadata ───────────────────────────────── */

  addSectionHeader('Section 8: Technical Metadata');

  const metaFields = [
    ['Seraph SDK Version',  '0.1.0'],
    ['Report ID',           derived.reportId],
    ['Generated',           new Date(derived.generatedAt).toISOString()],
    ['Transcript SHA-256',  derived.transcriptHash],
  ];

  metaFields.forEach(([label, value]) => {
    checkPageBreak(6);
    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.text(`${label}:`, MARGIN, ctx.y);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(60, 60, 60);
    const lines = doc.splitTextToSize(String(value), CONTENT_WIDTH - 42);
    doc.text(lines, MARGIN + 40, ctx.y);
    ctx.y += Math.max(LINE_HEIGHT, lines.length * LINE_HEIGHT);
    doc.setTextColor(20, 20, 20);
  });

  addSpace(4);
  addSubHeader('Disclaimer');
  addText(
    'This report was generated automatically by Seraph. All analysis was performed locally. ' +
    'No conversation data was transmitted to any external server at any point. ' +
    'This report is the only persistent record of this conversation created by Seraph.',
    { size: 8, color: [80, 80, 80] },
  );

  /* ── Page numbers ─────────────────────────────────────────────────── */

  const totalPages = doc.getNumberOfPages();
  for (let pg = 1; pg <= totalPages; pg++) {
    doc.setPage(pg);
    doc.setFontSize(7);
    doc.setTextColor(150, 150, 150);
    doc.text(`Page ${pg} of ${totalPages}`, PAGE_WIDTH / 2, PAGE_HEIGHT - 8, { align: 'center' });
    doc.text('CONFIDENTIAL — Seraph Evidence Report', MARGIN, PAGE_HEIGHT - 8);
  }

  doc.save(`seraph-report-${derived.reportId.slice(0, 8)}.pdf`);
}
