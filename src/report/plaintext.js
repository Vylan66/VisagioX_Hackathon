/**
 * @fileoverview Plain text report generator.
 * Produces a .txt file suitable for pasting into external forms
 * including the ACCCE online report form.
 * Uses === section dividers. No HTML, no markdown.
 */

import { formatTimestamp, formatTime, dimensionLabel, dimensionTier } from './metadata.js';
import { generateRecommendedActions } from './actions.js';
import { getDimensionExplanation } from './dimensions.js';

/**
 * @param {import('./payload.js').ReportPayload} payload
 * @param {Awaited<ReturnType<import('./metadata.js').deriveReportMetadata>>} derived
 * @param {string} narrativeSummary
 * @returns {string}
 */
export function generatePlainText(payload, derived, narrativeSummary) {
  const sections = [
    header(derived),
    incidentSummary(payload, derived, narrativeSummary),
    accountIdentity(payload),
    behaviouralEvidence(payload, derived),
    fullTranscript(payload),
    riskTimeline(payload, derived),
    recommendedActions(payload, derived),
    technicalMetadata(payload, derived),
  ];

  return sections.join('\n\n');
}

const divider = '='.repeat(70);
const subDivider = '-'.repeat(50);

function header(derived) {
  return [
    divider,
    'SERAPH EVIDENCE REPORT',
    `Report ID: ${derived.reportId}`,
    `Generated: ${formatTimestamp(derived.generatedAt)}`,
    `Risk Level: ${derived.riskLevel}`,
    divider,
    '',
    'This report was generated automatically by Seraph.',
    'All analysis was performed locally.',
    'No conversation data was transmitted to any external server at any point.',
  ].join('\n');
}

function incidentSummary(payload, derived, narrative) {
  const tier0Line = payload.analysisResult.tier0Triggered
    ? `Tier-0 Trigger: YES — "${payload.tier0MatchedPhrase}"`
    : 'Tier-0 Trigger: No';

  return [
    divider,
    'SECTION 1: INCIDENT SUMMARY',
    divider,
    `Date and Time:        ${formatTimestamp(payload.reportTriggeredAt)}`,
    `Platform:             ${payload.platform}`,
    `Duration:             ${derived.durationMinutes} minute${derived.durationMinutes !== 1 ? 's' : ''}`,
    `Composite Risk Score: ${payload.analysisResult.riskScore}/100`,
    `Risk Classification:  ${derived.riskLevel}`,
    tier0Line,
    '',
    'NARRATIVE SUMMARY',
    subDivider,
    narrative,
  ].join('\n');
}

function accountIdentity(payload) {
  const p = payload.reportedParty;
  const lines = [
    divider,
    'SECTION 2: ACCOUNT AND IDENTITY INFORMATION',
    divider,
    `Display Name:         ${p.displayName}`,
    `Username:             ${p.username}`,
    `Profile URL:          ${p.profileUrl ?? 'Not available'}`,
    `Stated Age:           ${p.statedAge ?? 'Not stated'}`,
    `Stated Location:      ${p.statedLocation ?? 'Not stated'}`,
    `Profile Photo:        ${p.profilePhotoPresent ? 'Present' : 'Not present'}`,
  ];

  if (payload.identityContradictions.length > 0) {
    lines.push('', 'IDENTITY CONTRADICTIONS', subDivider);
    payload.identityContradictions.forEach((c, i) => {
      lines.push(
        `Contradiction ${i + 1}:`,
        `  Original claim (message ${c.originalMessageIndex + 1}): "${c.originalClaim}"`,
        `  Contradicted at (message ${c.contradictingMessageIndex + 1}): "${c.contradictingText}"`,
      );
    });
  } else {
    lines.push('', 'No identity contradictions were detected during this conversation.');
  }

  return lines.join('\n');
}

function behaviouralEvidence(payload, derived) {
  const { dimensions } = payload.analysisResult;
  const lines = [
    divider,
    'SECTION 3: BEHAVIOURAL EVIDENCE — FOUR DIMENSION BREAKDOWN',
    divider,
  ];

  for (const [key, score] of Object.entries(dimensions)) {
    const tier = dimensionTier(score);
    const label = dimensionLabel(key);
    const explanation = getDimensionExplanation(
      key, score, payload.flaggedMessages, payload.identityContradictions,
    );
    const relevant = payload.flaggedMessages.filter(m => m.dimensionTriggers.includes(key));

    lines.push(
      '',
      `${label.toUpperCase()}`,
      subDivider,
      `Score: ${score}/100   Risk Tier: ${tier}`,
      '',
      explanation,
    );

    if (relevant.length > 0) {
      lines.push('', `Flagged messages for this dimension (${relevant.length}):`);
      relevant.forEach(m => {
        const sender = m.sender === 'user' ? 'YOU' : 'THEM';
        lines.push(
          `  [Message ${m.messageIndex + 1}] ${formatTime(m.timestamp)} — ${sender}`,
          `  "${m.text}"`,
          `  Reason: ${m.flagReason}`,
        );
      });
    }
  }

  return lines.join('\n');
}

function fullTranscript(payload) {
  const flaggedIndices = new Set(payload.flaggedMessages.map(m => m.messageIndex));
  const flagReasonMap = {};
  payload.flaggedMessages.forEach(m => {
    flagReasonMap[m.messageIndex] = m.flagReason;
  });

  const lines = [
    divider,
    'SECTION 4: FULL CONVERSATION TRANSCRIPT',
    divider,
    '(Complete unedited transcript — no messages have been omitted)',
    '',
  ];

  payload.conversationHistory.forEach((msg, i) => {
    const sender = msg.sender === 'user' ? 'YOU' : 'THEM';
    const flagMark = flaggedIndices.has(i) ? ' [FLAGGED]' : '';
    lines.push(`[${i + 1}] ${formatTime(msg.timestamp)} — ${sender}${flagMark}`);
    lines.push(msg.text);
    if (flaggedIndices.has(i)) {
      lines.push(`  ^ Flagged: ${flagReasonMap[i]}`);
    }
    lines.push('');
  });

  return lines.join('\n');
}

function riskTimeline(payload, derived) {
  const lines = [
    divider,
    'SECTION 5: RISK TIMELINE',
    divider,
    `${formatTimestamp(payload.conversationStartedAt)}  —  Conversation began`,
  ];

  const sorted = [...payload.flaggedMessages].sort((a, b) => a.messageIndex - b.messageIndex);
  sorted.forEach(m => {
    lines.push(`${formatTime(m.timestamp)}  —  Message ${m.messageIndex + 1} flagged: ${m.flagReason}`);
  });

  if (payload.analysisResult.tier0Triggered && payload.tier0MatchedPhrase) {
    lines.push(
      `  Immediate trigger activated — "${payload.tier0MatchedPhrase}" detected`,
      `  Risk score floor applied: ${payload.analysisResult.riskScore}/100`,
    );
  }

  lines.push(
    `${formatTimestamp(payload.reportTriggeredAt)}  —  Report triggered by user`,
    `  Final composite risk score: ${payload.analysisResult.riskScore}/100`,
  );

  return lines.join('\n');
}

function recommendedActions(payload, derived) {
  const actions = generateRecommendedActions(
    derived.riskLevel,
    payload.analysisResult.tier0Triggered,
    payload.analysisResult.dimensions,
    payload.platform,
  );

  const lines = [
    divider,
    'SECTION 6: RECOMMENDED ACTIONS',
    divider,
  ];

  actions.forEach((action, i) => {
    if (action.isEmergency) {
      lines.push('', '*** ' + action.title.toUpperCase() + ' ***', action.description);
      return;
    }
    lines.push(
      '',
      `${i + 1}. ${action.title}`,
      action.description,
    );
    if (action.link) lines.push(`Link: ${action.link}`);
    if (action.phone) lines.push(`Phone: ${action.phone}`);
    if (action.attachInstruction) lines.push(action.attachInstruction);
  });

  return lines.join('\n');
}

function technicalMetadata(payload, derived) {
  return [
    divider,
    'SECTION 7: TECHNICAL METADATA',
    divider,
    `Seraph SDK Version:  0.1.0`,
    `Report ID:           ${derived.reportId}`,
    `Generated:           ${new Date(derived.generatedAt).toISOString()}`,
    `Transcript SHA-256:  ${derived.transcriptHash}`,
    '',
    'DISCLAIMER',
    subDivider,
    'This report was generated automatically by Seraph. All analysis was performed locally.',
    'No conversation data was transmitted to any external server at any point.',
    'This report is the only persistent record of this conversation created by Seraph.',
  ].join('\n');
}
