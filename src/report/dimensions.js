/**
 * @fileoverview Dimension explanation templates — 12 total (4 dimensions × 3 risk tiers).
 * All text is deterministic template logic. No API calls.
 */

import { dimensionTier } from './metadata.js';

/**
 * Returns the plain-language explanation for a dimension at its risk tier.
 *
 * @param {string} dimensionKey  — 'interactionArc' | 'humanAuthenticity' | 'reciprocityIndex' | 'identityStability'
 * @param {number} score         — 0–100
 * @param {import('./payload.js').FlaggedMessage[]} flaggedMessages — full flagged message list for context
 * @param {import('./payload.js').IdentityContradiction[]} contradictions — for identityStability context
 * @returns {string}
 */
export function getDimensionExplanation(dimensionKey, score, flaggedMessages = [], contradictions = []) {
  const tier = dimensionTier(score);
  const relevant = flaggedMessages.filter(m => m.dimensionTriggers.includes(dimensionKey));

  switch (dimensionKey) {
    case 'interactionArc':
      return interactionArcTemplate(tier, relevant);
    case 'humanAuthenticity':
      return humanAuthenticityTemplate(tier, relevant);
    case 'reciprocityIndex':
      return reciprocityIndexTemplate(tier, relevant);
    case 'identityStability':
      return identityStabilityTemplate(tier, relevant, contradictions);
    default:
      return `Score: ${score}/100.`;
  }
}

/* ── Interaction Arc ──────────────────────────────────────────────────── */

function interactionArcTemplate(tier, relevant) {
  switch (tier) {
    case 'LOW':
      return (
        'The conversation followed a broadly reciprocal and age-appropriate pattern. ' +
        'No significant escalation signals were detected across the message arc.'
      );

    case 'MEDIUM': {
      const count = relevant.length;
      return (
        `The conversation showed some signals associated with escalating contact. ` +
        `${count > 0 ? count + ' message' + (count !== 1 ? 's' : '') + ' contained' : 'Some messages contained'} ` +
        `patterns consistent with early-stage rapport building and boundary testing. ` +
        `The arc has not yet reached the threshold for high-concern escalation but warrants monitoring.`
      );
    }

    case 'HIGH': {
      const highestIndex = relevant.length > 0
        ? relevant.sort((a, b) => b.messageIndex - a.messageIndex)[0].messageIndex + 1
        : null;
      const indexPhrase = highestIndex
        ? ` The most significant escalation was recorded at message ${highestIndex}.`
        : '';
      return (
        `The conversation followed a structured escalation pattern consistent with documented grooming behaviour. ` +
        `Signals detected include progressive trust-building, attempts to establish exclusivity, ` +
        `erosion of trust in known support networks, and directed personal questioning. ` +
        `The arc progressed through multiple grooming stages across the conversation.` +
        indexPhrase
      );
    }
  }
}

/* ── Human Authenticity ───────────────────────────────────────────────── */

function humanAuthenticityTemplate(tier, relevant) {
  switch (tier) {
    case 'LOW':
      return (
        'The conversational patterns of the other party showed normal human variation in typing rhythm, ' +
        'sentence length, and response style. No signals of automated or scripted messaging were detected.'
      );

    case 'MEDIUM':
      return (
        'Some unusual consistency was detected in the other party\'s messaging patterns. ' +
        'The text showed reduced natural variation in sentence length and structure, and a lower frequency ' +
        'of typical self-correction patterns, which may warrant attention given the broader context.'
      );

    case 'HIGH':
      return (
        'The other party\'s messaging showed strong indicators of AI-assisted or scripted communication. ' +
        'Detected signals include: abnormal typing-rate consistency, highly uniform sentence structure, ' +
        'near-absence of self-corrections and filler phrases, atypically formal punctuation, and response ' +
        'patterns inconsistent with natural human conversation. These signals are consistent with ' +
        'bot-assisted grooming campaigns documented by NCMEC and Thorn.'
      );
  }
}

/* ── Reciprocity Index ────────────────────────────────────────────────── */

function reciprocityIndexTemplate(tier, relevant) {
  switch (tier) {
    case 'LOW':
      return (
        'The exchange of personal information between both parties was broadly balanced. ' +
        'The conversation did not show one-sided patterns of personal information extraction.'
      );

    case 'MEDIUM':
      return (
        'Some imbalance in personal information exchange was detected. The other party sought personal details ' +
        'at a higher rate than they disclosed about themselves, which can be an early indicator of targeting behaviour. ' +
        'This pattern alone does not confirm harmful intent but warrants monitoring in context.'
      );

    case 'HIGH': {
      const piiTypes = [...new Set(relevant.map(m => m.flagReason).filter(Boolean))].slice(0, 4);
      const piiPhrase = piiTypes.length > 0
        ? ` Specific information sought included: ${piiTypes.join('; ')}.`
        : '';
      return (
        `A significant pattern of one-sided personal information extraction was detected. ` +
        `The other party systematically sought to establish personal details — ` +
        `including location, school, family situation, and daily routines — ` +
        `while providing minimal reciprocal personal disclosure.` +
        piiPhrase +
        ` This asymmetric information gathering is consistent with documented grooming tactics ` +
        `for identifying, assessing, and isolating potential targets.`
      );
    }
  }
}

/* ── Identity Stability ───────────────────────────────────────────────── */

function identityStabilityTemplate(tier, relevant, contradictions) {
  switch (tier) {
    case 'LOW':
      return (
        'The identity presented by the other party was consistent throughout the conversation. ' +
        'No contradictions in stated personal details were detected.'
      );

    case 'MEDIUM':
      return (
        'Some inconsistencies were noted in the personal details presented by the other party. ' +
        'These may reflect minor misremembering or casual conversation, but warrant attention ' +
        'given the broader context of the exchange.'
      );

    case 'HIGH': {
      const count = contradictions.length;
      const countPhrase = count > 0
        ? `${count} contradiction${count !== 1 ? 's' : ''} detected`
        : 'multiple contradictions detected';
      return (
        `Multiple contradictions in the other party's stated identity were detected across this conversation ` +
        `(${countPhrase}). The account provided conflicting information about their age, background, and ` +
        `circumstances — consistent with the use of a constructed or fictitious persona designed to build ` +
        `false trust with a minor. Identity fabrication is a documented early-stage grooming technique.`
      );
    }
  }
}

/**
 * Returns a plain-English label for a dimension key.
 * @param {string} key
 * @returns {string}
 */
export function dimensionDisplayName(key) {
  const names = {
    interactionArc:    'Interaction Arc',
    humanAuthenticity: 'Human Authenticity',
    reciprocityIndex:  'Reciprocity Index',
    identityStability: 'Identity Stability',
  };
  return names[key] ?? key;
}

/**
 * Returns a brief one-line description of what a dimension measures.
 * @param {string} key
 * @returns {string}
 */
export function dimensionSubtitle(key) {
  const subtitles = {
    interactionArc:    'Grooming escalation arc across conversation',
    humanAuthenticity: 'AI / bot-assisted behaviour detection',
    reciprocityIndex:  'One-sided PII and personal information extraction',
    identityStability: 'Persona contradictions and identity inconsistencies',
  };
  return subtitles[key] ?? '';
}
