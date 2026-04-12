// Score aggregator.
// Takes raw per-dimension scores and produces the final AnalysisResult.
// Pure function — no side effects, no async.

import { DIMENSION_WEIGHTS, TIER0_FLOOR } from './config.js';

/**
 * @typedef {{ score: number, signals: string[] }} DimensionResult
 *
 * @typedef {{
 *   riskScore: number,
 *   dimensions: {
 *     interactionArc: DimensionResult,
 *     humanAuthenticity: DimensionResult,
 *     reciprocityIndex: DimensionResult,
 *     identityStability: DimensionResult,
 *   },
 *   tier0Triggered: boolean,
 *   thresholdCrossed: boolean
 * }} AnalysisResult
 */

/**
 * Aggregates dimension scores into a single AnalysisResult.
 * @param {{ interactionArc: DimensionResult, humanAuthenticity: DimensionResult, reciprocityIndex: DimensionResult, identityStability: DimensionResult }} dimensionResults
 * @param {{ triggered: boolean, matchedPhrase: string | null }} tier0Result
 * @param {number} calibratedThreshold - adjusted threshold from contextualCalibration
 * @param {boolean} slidingWindowWarning - true if consecutive window pattern confirmed
 * @returns {AnalysisResult}
 */
export function aggregate(dimensionResults, tier0Result, calibratedThreshold, slidingWindowWarning) {
  const scores = {
    interactionArc: dimensionResults.interactionArc.score,
    humanAuthenticity: dimensionResults.humanAuthenticity.score,
    reciprocityIndex: dimensionResults.reciprocityIndex.score,
    identityStability: dimensionResults.identityStability.score,
  };

  // Weighted sum
  const rawScore =
    DIMENSION_WEIGHTS.interactionArc * scores.interactionArc +
    DIMENSION_WEIGHTS.humanAuthenticity * scores.humanAuthenticity +
    DIMENSION_WEIGHTS.reciprocityIndex * scores.reciprocityIndex +
    DIMENSION_WEIGHTS.identityStability * scores.identityStability;

  // Tier-0 spikes the floor
  const riskScore = tier0Result.triggered
    ? Math.max(rawScore, TIER0_FLOOR)
    : rawScore;

  const roundedScore = Math.round(clamp(riskScore, 0, 100));

  // Threshold is only crossed when:
  //   - tier-0 fired, OR
  //   - consecutive sliding windows confirmed AND score is over calibrated threshold
  const thresholdCrossed =
    tier0Result.triggered ||
    (slidingWindowWarning && roundedScore >= calibratedThreshold);

  return {
    riskScore: roundedScore,
    dimensions: {
      interactionArc: { score: Math.round(scores.interactionArc), signals: dimensionResults.interactionArc.signals ?? [] },
      humanAuthenticity: { score: Math.round(scores.humanAuthenticity), signals: dimensionResults.humanAuthenticity.signals ?? [] },
      reciprocityIndex: { score: Math.round(scores.reciprocityIndex), signals: dimensionResults.reciprocityIndex.signals ?? [] },
      identityStability: { score: Math.round(scores.identityStability), signals: dimensionResults.identityStability.signals ?? [] },
    },
    tier0Triggered: tier0Result.triggered,
    tier0Phrase: tier0Result.matchedPhrase ?? undefined,
    thresholdCrossed,
  };
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}
