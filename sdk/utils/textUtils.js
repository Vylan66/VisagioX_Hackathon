// Text analysis utilities for the Human Authenticity dimension.
// All functions are stateless and operate on plain strings.

import { FILLER_PHRASES } from '../core/config.js';

/**
 * Type-Token Ratio: unique word types / total word tokens.
 * Human conversational prose typically falls 0.40–0.70.
 * Chatbots often score unusually high (verbose, non-repetitive) or unusually low (repetitive scripts).
 * @param {string} text
 * @returns {number} 0.0–1.0
 */
export function typeTokenRatio(text) {
  const tokens = tokenise(text);
  if (tokens.length === 0) return 0;
  const types = new Set(tokens.map(t => t.toLowerCase()));
  return types.size / tokens.length;
}

/**
 * Variance of sentence lengths (in word count).
 * Humans naturally vary sentence length; chatbots tend toward uniformity.
 * @param {string} text
 * @returns {number} variance (unbounded above 0)
 */
export function sentenceLengthVariance(text) {
  const sentences = splitSentences(text);
  if (sentences.length < 2) return 0;
  const lengths = sentences.map(s => tokenise(s).length);
  const mean = lengths.reduce((a, b) => a + b, 0) / lengths.length;
  const variance = lengths.reduce((sum, l) => sum + (l - mean) ** 2, 0) / lengths.length;
  return variance;
}

/**
 * Detects AI-associated filler phrases in text.
 * @param {string} text
 * @returns {{ count: number, phrases: string[] }}
 */
export function detectFillerPhrases(text) {
  const lower = text.toLowerCase();
  const matched = FILLER_PHRASES.filter(phrase => lower.includes(phrase));
  return { count: matched.length, phrases: matched };
}

/**
 * Punctuation formality score.
 * Ratio of formal punctuation characters (.,;:) to informal markers (?!…).
 * Higher values suggest more bot-like formal output.
 * @param {string} text
 * @returns {number} 0.0–1.0 (0 = very informal, 1 = very formal)
 */
export function punctuationFormalityScore(text) {
  const formalMatches = (text.match(/[.,;:]/g) || []).length;
  const informalMatches = (text.match(/[?!…]|lol|omg|haha|lmao|rofl/gi) || []).length;
  const total = formalMatches + informalMatches;
  if (total === 0) return 0.5; // neutral when no punctuation at all
  return formalMatches / total;
}

/**
 * Checks for human-typical self-correction patterns.
 * The absence of any self-corrections across a long conversation is a weak bot signal.
 * @param {string} text
 * @returns {boolean} true if self-corrections are detected (human signal)
 */
export function hasSelfCorrections(text) {
  const patterns = [
    /\bi mean\b/i,
    /\*correction\*/i,
    /wait,?\s+no\b/i,
    /actually\s+i\s+meant/i,
    /sorry,?\s+i\s+meant/i,
    /i\s+meant\s+to\s+say/i,
    /no\s+wait/i,
    /\*corrects\s+myself\*/i,
  ];
  return patterns.some(p => p.test(text));
}

// --- private helpers ---

function tokenise(text) {
  return text
    .replace(/[^\w\s']/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(t => t.length > 0);
}

function splitSentences(text) {
  return text
    .split(/[.!?]+/)
    .map(s => s.trim())
    .filter(s => s.length > 0);
}
