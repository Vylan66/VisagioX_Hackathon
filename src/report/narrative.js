/**
 * @fileoverview Narrative summary generation — deterministic template logic only.
 * No API calls. No LLM. All text is derived from ReportPayload values.
 *
 * Provides at minimum 3 template variants per risk level (HIGH / MEDIUM / LOW),
 * with sentence structure varying based on the top-scoring dimension.
 */

import { dimensionLabel } from './metadata.js';

/**
 * @param {import('./payload.js').ReportPayload} payload
 * @param {Awaited<ReturnType<import('./metadata.js').deriveReportMetadata>>} derived
 * @returns {string}
 */
export function generateNarrativeSummary(payload, derived) {
  const { riskLevel, durationMinutes, flagCount, topDimension } = derived;
  const { riskScore, tier0Triggered, dimensions } = payload.analysisResult;
  const platform   = payload.platform;
  const matchedPhrase = payload.tier0MatchedPhrase;
  const msgCount   = payload.conversationHistory.length;
  const [topKey, topScore] = topDimension;

  const tier0Sentence = tier0Triggered && matchedPhrase
    ? ` An immediate trigger was activated when the phrase "${matchedPhrase}" was detected.`
    : '';

  if (riskLevel === 'HIGH') {
    return highTemplate(topKey, {
      durationMinutes, flagCount, platform, riskScore,
      topScore, tier0Sentence, msgCount, dimensions, payload,
    });
  }

  if (riskLevel === 'MEDIUM') {
    return mediumTemplate(topKey, {
      durationMinutes, flagCount, platform, riskScore,
      topScore, tier0Sentence, dimensions,
    });
  }

  return lowTemplate({ durationMinutes, flagCount, platform, riskScore });
}

/* ── HIGH ─────────────────────────────────────────────────────────────── */

function highTemplate(topKey, ctx) {
  switch (topKey) {
    case 'interactionArc':
      return interactionArcHigh(ctx);
    case 'humanAuthenticity':
      return humanAuthenticityHigh(ctx);
    case 'reciprocityIndex':
      return reciprocityIndexHigh(ctx);
    case 'identityStability':
      return identityStabilityHigh(ctx);
    default:
      return interactionArcHigh(ctx);
  }
}

function interactionArcHigh({ durationMinutes, flagCount, platform, riskScore, topScore, tier0Sentence, msgCount }) {
  return (
    `Seraph detected a high-risk conversation pattern during a ${durationMinutes}-minute exchange on ${platform}. ` +
    `The behavioural analysis flagged ${flagCount} message${flagCount !== 1 ? 's' : ''} of concern. ` +
    `The strongest signal came from the Interaction Arc dimension (${topScore}/100), indicating a structured escalation ` +
    `pattern consistent with documented grooming behaviour across ${msgCount} messages.` +
    tier0Sentence +
    ` The composite risk score of ${riskScore}/100 exceeded the intervention threshold. ` +
    `This report contains the complete conversation transcript, flagged message annotations, and a full dimension breakdown for review.`
  );
}

function humanAuthenticityHigh({ durationMinutes, flagCount, platform, riskScore, topScore, tier0Sentence }) {
  return (
    `During a ${durationMinutes}-minute conversation on ${platform}, Seraph detected strong indicators of AI-assisted or scripted behaviour. ` +
    `${flagCount} message${flagCount !== 1 ? 's' : ''} were flagged for behavioural analysis. ` +
    `The Human Authenticity dimension (${topScore}/100) recorded the highest signal — the messaging patterns showed ` +
    `abnormal typing-rate consistency, unusually uniform sentence structure, near-absence of self-corrections, ` +
    `and atypically formal punctuation, all inconsistent with natural human conversation and consistent with ` +
    `bot-assisted or scripted manipulation.` +
    tier0Sentence +
    ` The composite risk score of ${riskScore}/100 exceeded the intervention threshold. ` +
    `This report contains the complete conversation transcript, flagged message annotations, and a full dimension breakdown for review.`
  );
}

function reciprocityIndexHigh({ durationMinutes, flagCount, platform, riskScore, topScore, tier0Sentence, payload }) {
  // Extract PII types from flagged messages if available
  const piiMentions = (payload?.flaggedMessages ?? [])
    .filter(m => m.dimensionTriggers.includes('reciprocityIndex'))
    .map(m => m.flagReason)
    .slice(0, 3);
  const piiPhrase = piiMentions.length > 0
    ? `, including requests for ${piiMentions.join(', ')},`
    : '';

  return (
    `Seraph identified a significant pattern of one-sided personal information extraction during a ${durationMinutes}-minute conversation on ${platform}. ` +
    `${flagCount} message${flagCount !== 1 ? 's' : ''} were flagged for analysis. ` +
    `The Reciprocity Index dimension (${topScore}/100) recorded the strongest signal — the other party systematically ` +
    `sought personal details${piiPhrase} without offering comparable personal disclosure, consistent with documented ` +
    `grooming tactics for identifying and isolating potential targets.` +
    tier0Sentence +
    ` The composite risk score of ${riskScore}/100 exceeded the intervention threshold. ` +
    `This report contains the complete conversation transcript, flagged message annotations, and a full dimension breakdown for review.`
  );
}

function identityStabilityHigh({ durationMinutes, flagCount, platform, riskScore, topScore, tier0Sentence, payload }) {
  const contradictionCount = (payload?.identityContradictions ?? []).length;
  const contradictionPhrase = contradictionCount > 0
    ? ` — the account presented contradictory information across ${contradictionCount} detected discrepancy${contradictionCount !== 1 ? 'ies' : ''}`
    : '';

  return (
    `Over a ${durationMinutes}-minute conversation on ${platform}, Seraph detected multiple inconsistencies in the identity ` +
    `presented by the other party. ${flagCount} message${flagCount !== 1 ? 's' : ''} were flagged for analysis. ` +
    `The Identity Stability dimension (${topScore}/100) recorded the highest signal${contradictionPhrase}, ` +
    `consistent with the use of a constructed or deceptive persona designed to build false trust with a minor.` +
    tier0Sentence +
    ` The composite risk score of ${riskScore}/100 exceeded the intervention threshold. ` +
    `This report contains the complete conversation transcript, flagged message annotations, and a full dimension breakdown for review.`
  );
}

/* ── MEDIUM ───────────────────────────────────────────────────────────── */

function mediumTemplate(topKey, ctx) {
  switch (topKey) {
    case 'interactionArc':
      return interactionArcMedium(ctx);
    case 'humanAuthenticity':
      return humanAuthenticityMedium(ctx);
    case 'reciprocityIndex':
      return reciprocityIndexMedium(ctx);
    case 'identityStability':
      return identityStabilityMedium(ctx);
    default:
      return mediumDefault(ctx);
  }
}

function interactionArcMedium({ durationMinutes, flagCount, platform, riskScore, topScore }) {
  return (
    `Seraph detected early-stage escalation signals in a ${durationMinutes}-minute conversation on ${platform}. ` +
    `${flagCount} message${flagCount !== 1 ? 's' : ''} showed patterns associated with progressive rapport building and boundary testing. ` +
    `The Interaction Arc dimension (${topScore}/100) recorded the strongest signal. ` +
    `While the conversation has not reached the high-intervention threshold, the progression pattern warrants monitoring. ` +
    `The composite risk score is ${riskScore}/100. This report documents the detected patterns for review.`
  );
}

function humanAuthenticityMedium({ durationMinutes, flagCount, platform, riskScore, topScore }) {
  return (
    `During a ${durationMinutes}-minute conversation on ${platform}, Seraph detected some unusual consistency in the other ` +
    `party's messaging style. ${flagCount} message${flagCount !== 1 ? 's' : ''} were flagged for review. ` +
    `The Human Authenticity dimension (${topScore}/100) showed the most elevated signal — reduced natural variation in ` +
    `sentence structure and a lower frequency of typical self-correction patterns. ` +
    `The composite risk score is ${riskScore}/100 and does not yet reach the high-intervention threshold, but warrants attention.`
  );
}

function reciprocityIndexMedium({ durationMinutes, flagCount, platform, riskScore, topScore }) {
  return (
    `Seraph identified some asymmetric information-gathering patterns in a ${durationMinutes}-minute conversation on ${platform}. ` +
    `The Reciprocity Index dimension (${topScore}/100) showed the most elevated signal, with ${flagCount} ` +
    `message${flagCount !== 1 ? 's' : ''} flagged for one-sided personal inquiry. ` +
    `The other party sought personal details at a higher rate than they disclosed about themselves, which can be an ` +
    `early indicator of targeting behaviour. The composite risk score of ${riskScore}/100 is above the monitoring threshold.`
  );
}

function identityStabilityMedium({ durationMinutes, flagCount, platform, riskScore, topScore }) {
  return (
    `Some inconsistencies in the other party's presented identity were detected during a ${durationMinutes}-minute conversation ` +
    `on ${platform}. The Identity Stability dimension (${topScore}/100) showed the most elevated signal, with ` +
    `${flagCount} message${flagCount !== 1 ? 's' : ''} flagged for analysis. While these inconsistencies may reflect minor ` +
    `misremembering, they warrant attention given the broader conversation context. ` +
    `The composite risk score is ${riskScore}/100.`
  );
}

function mediumDefault({ durationMinutes, flagCount, platform, riskScore, topScore, dimensions }) {
  // Count how many dimensions scored above 55
  const elevatedCount = Object.values(dimensions).filter(v => (typeof v === 'object' ? v?.score ?? 0 : v) > 55).length;
  const multiPhrase = elevatedCount >= 2
    ? ` Signals were detected across ${elevatedCount} behavioural dimensions.`
    : '';
  return (
    `During a ${durationMinutes}-minute exchange on ${platform}, Seraph detected patterns warranting further review. ` +
    `${flagCount} message${flagCount !== 1 ? 's' : ''} were flagged for analysis.` +
    multiPhrase +
    ` The composite risk score of ${riskScore}/100 exceeded the monitoring threshold. ` +
    `This report documents the detected patterns for review and continued monitoring.`
  );
}

/* ── LOW ──────────────────────────────────────────────────────────────── */

function lowTemplate({ durationMinutes, flagCount, platform, riskScore }) {
  if (flagCount === 0) {
    return (
      `During a ${durationMinutes}-minute conversation on ${platform}, Seraph's analysis returned a composite risk score ` +
      `of ${riskScore}/100, below the standard intervention threshold. No messages were flagged and no ` +
      `high-specificity phrases were detected. This report is being filed as a precautionary record.`
    );
  }

  if (flagCount <= 2) {
    return (
      `Seraph's analysis of a ${durationMinutes}-minute conversation on ${platform} returned a composite risk score of ` +
      `${riskScore}/100. ${flagCount} message${flagCount !== 1 ? 's' : ''} were flagged for minor signals but the overall ` +
      `risk profile remains below the intervention threshold. No high-specificity phrases were detected. ` +
      `This report is filed as a precautionary record for review.`
    );
  }

  return (
    `During a ${durationMinutes}-minute exchange on ${platform}, Seraph flagged ${flagCount} messages across one or more ` +
    `behavioural dimensions. The composite risk score of ${riskScore}/100 remains below the intervention threshold. ` +
    `No tier-0 phrases were detected. This report documents the flagged signals for precautionary review.`
  );
}
