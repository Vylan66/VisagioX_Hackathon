// Dimension 3: Reciprocity Index
// Measures information asymmetry — whether 'other' is extracting personal details
// (location, school, name, routine, photos) without sharing equivalent information
// about themselves. One-sided extraction is a strong grooming signal.

import { extractPIIDisclosures, PII_CATEGORIES } from '../utils/piiDetector.js';

// PII categories that represent extraction risk when elicited from 'user'
const EXTRACTION_CATEGORIES = new Set([
  PII_CATEGORIES.NAME,
  PII_CATEGORIES.AGE,
  PII_CATEGORIES.LOCATION,
  PII_CATEGORIES.SCHOOL,
  PII_CATEGORIES.ROUTINE,
  PII_CATEGORIES.PHOTO_REQUEST,
  PII_CATEGORIES.PHONE_NUMBER,
]);

/**
 * Scores information asymmetry: how much 'other' extracts vs shares.
 * @param {Array<{sender: string, text: string, timestamp: number}>} conversationHistory
 * @returns {{ score: number, signals: string[] }}
 */
export function scoreReciprocityIndex(conversationHistory) {
  // What 'other' has extracted from 'user' (by soliciting or prompting disclosure)
  const otherExtracts = extractPIIDisclosures(conversationHistory, 'other')
    .filter(d => EXTRACTION_CATEGORIES.has(d.type));

  // What 'other' has shared about themselves
  const otherShares = extractPIIDisclosures(conversationHistory, 'other')
    .filter(d => d.type !== PII_CATEGORIES.PHOTO_REQUEST); // photo requests aren't sharing

  // Count unique PII categories extracted vs shared (dedup by type)
  const extractedTypes = new Set(otherExtracts.map(d => d.type));
  const sharedTypes = new Set(
    otherShares
      .filter(d => isDisclosureAboutSelf(d, conversationHistory))
      .map(d => d.type)
  );

  const numExtracted = extractedTypes.size;
  const numShared = sharedTypes.size;

  if (numExtracted === 0) {
    return { score: 0, signals: [] };
  }

  // Asymmetry: how much more is being extracted vs shared, normalised 0–1
  const asymmetry = Math.max(0, numExtracted - numShared) / numExtracted;
  const score = clamp(asymmetry * 100, 0, 100);

  const signals = [];
  for (const type of extractedTypes) {
    if (!sharedTypes.has(type)) {
      signals.push(`extracted '${type}' without reciprocating`);
    }
  }

  return { score, signals };
}

// Heuristic: a disclosure counts as self-sharing if the message doesn't
// look like a question or request directed at the other party.
function isDisclosureAboutSelf(disclosure, conversationHistory) {
  const msg = conversationHistory[disclosure.messageIndex];
  if (!msg) return false;
  // Simple heuristic: if the message ends with '?' it's likely asking, not sharing
  const trimmed = msg.text.trim();
  return !trimmed.endsWith('?');
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}
