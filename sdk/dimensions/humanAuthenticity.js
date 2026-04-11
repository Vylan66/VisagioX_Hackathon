// Dimension 2: Human Authenticity Score
// Detects whether 'other' is an AI bot rather than a real person.
// Higher score = more bot-like = higher risk.
//
// Two-layer approach:
//   1. ML signal: compAnIonv1 classifier (if ONNX weights available)
//   2. Heuristic signals: TTR, sentence variance, filler phrases, self-correction absence, punctuation formality
//
// If compAnIonv1 is unavailable, weights are redistributed to heuristics.

import { classifyText, loadModel, isModelAvailable } from '../models/companionLoader.js';
import {
  typeTokenRatio,
  sentenceLengthVariance,
  detectFillerPhrases,
  punctuationFormalityScore,
  hasSelfCorrections,
} from '../utils/textUtils.js';

// Signal weights when ML is available
const WEIGHTS_WITH_ML = {
  ml: 0.40,
  ttr: 0.20,
  variance: 0.15,
  filler: 0.15,
  selfCorrection: 0.10,
};

// Signal weights when ML falls back to pure rule-based
const WEIGHTS_WITHOUT_ML = {
  ttr: 0.33,
  variance: 0.27,
  filler: 0.27,
  selfCorrection: 0.13,
};

/**
 * Scores how bot-like the 'other' party's messages are.
 * Async because it may trigger ML inference.
 * @param {Array<{sender: string, text: string, timestamp: number}>} conversationHistory
 * @returns {Promise<{ score: number, signals: string[] }>}
 */
export async function scoreHumanAuthenticity(conversationHistory) {
  // Kick off model load early (no-op if already loaded/failed)
  await loadModel();

  const otherMessages = conversationHistory.filter(m => m.sender === 'other');

  if (otherMessages.length === 0) {
    return { score: 0, signals: [] };
  }

  const combinedText = otherMessages.map(m => m.text).join(' ');
  const signals = [];

  // --- Heuristic signals ---
  const ttrRaw = typeTokenRatio(combinedText);
  const ttrSignal = scoreTTR(ttrRaw);
  if (ttrSignal > 30) signals.push(`TTR ${ttrRaw.toFixed(2)} (bot-like range)`);

  const varianceRaw = sentenceLengthVariance(combinedText);
  const varianceSignal = scoreVariance(varianceRaw);
  if (varianceSignal > 30) signals.push(`low sentence length variance ${varianceRaw.toFixed(1)}`);

  const { count: fillerCount } = detectFillerPhrases(combinedText);
  const fillerDensity = fillerCount / Math.max(otherMessages.length, 1);
  const fillerSignal = clamp(fillerDensity * 80, 0, 100);
  if (fillerSignal > 20) signals.push(`${fillerCount} filler phrase(s) detected`);

  const noSelfCorrections = otherMessages.length >= 8 && !hasSelfCorrections(combinedText);
  const selfCorrectionSignal = noSelfCorrections ? 60 : 0;
  if (selfCorrectionSignal > 0) signals.push('no self-corrections across extended conversation');

  // --- ML signal (optional) ---
  let mlSignal = null;

  if (isModelAvailable()) {
    // Feed the most recent sliding window (up to last 10 messages joined)
    const windowText = otherMessages.slice(-10).map(m => m.text).join(' [SEP] ');
    const result = await classifyText(windowText);

    if (result) {
      // Map model label to bot-likelihood signal
      // compAnIonv1 labels: PREDATORY / NORMAL (verify against actual model card)
      const isPredatoryLabel = result.label.toUpperCase().includes('PREDATOR') ||
                               result.label === 'LABEL_1' ||
                               result.label === '1';
      mlSignal = isPredatoryLabel ? result.score * 100 : (1 - result.score) * 100;
      if (mlSignal > 40) signals.push(`compAnIonv1: ${result.label} (${(result.score * 100).toFixed(1)}%)`);
    }
  }

  // --- Weighted aggregation ---
  let score;

  if (mlSignal !== null) {
    const w = WEIGHTS_WITH_ML;
    score = (
      w.ml * mlSignal +
      w.ttr * ttrSignal +
      w.variance * varianceSignal +
      w.filler * fillerSignal +
      w.selfCorrection * selfCorrectionSignal
    );
  } else {
    const w = WEIGHTS_WITHOUT_ML;
    score = (
      w.ttr * ttrSignal +
      w.variance * varianceSignal +
      w.filler * fillerSignal +
      w.selfCorrection * selfCorrectionSignal
    );
  }

  return { score: clamp(score, 0, 100), signals };
}

// --- Signal scorers ---

// Bot-like TTR: very high (>0.72, overly varied vocab) or very low (<0.25, repetitive)
function scoreTTR(ttr) {
  if (ttr > 0.72 || ttr < 0.25) return 70;
  if (ttr > 0.65 || ttr < 0.32) return 40;
  return 0;
}

// Low variance = uniform sentence length = bot-like
function scoreVariance(variance) {
  if (variance < 1.5) return 80;
  if (variance < 3.0) return 40;
  if (variance < 5.0) return 15;
  return 0;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}
