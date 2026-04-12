// Top-level orchestrator.
// Wires together tier-0, calibration, sliding window, all four dimensions, and aggregation.
// This is what index.js calls.

import { checkTier0 } from '../triggers/tier0.js';
import { calibrateThresholds } from '../calibration/contextualCalibration.js';
import { SlidingWindowAnalyser } from './slidingWindow.js';
import { scoreInteractionArc } from '../dimensions/interactionArc.js';
import { scoreHumanAuthenticity } from '../dimensions/humanAuthenticity.js';
import { scoreReciprocityIndex } from '../dimensions/reciprocityIndex.js';
import { scoreIdentityStability } from '../dimensions/identityStability.js';
import { aggregate } from './aggregator.js';
import { RISK_THRESHOLD } from './config.js';

const windowAnalyser = new SlidingWindowAnalyser();

/**
 * Main SDK entry point. Analyses a conversation history and returns a risk assessment.
 * Intended to be called with the full accumulated history after each new message.
 *
 * @param {Array<{sender: 'user'|'other', text: string, timestamp: number}>} conversationHistory
 * @returns {Promise<import('./aggregator.js').AnalysisResult>}
 */
export async function analyse(conversationHistory) {
  if (!Array.isArray(conversationHistory) || conversationHistory.length === 0) {
    return emptyResult();
  }

  // Step 1: Tier-0 instant check (sync — no ML, no windowing needed)
  const tier0Result = checkTier0(conversationHistory);

  // Step 2: Adjust detection threshold for shared-context signals
  const calibratedThreshold = calibrateThresholds(conversationHistory, RISK_THRESHOLD);

  // Step 3: Build sliding windows over the conversation
  const windows = windowAnalyser.getWindows(conversationHistory);

  // Step 4: Score each window; track whether it would have fired
  // Run all windows in parallel for performance
  const windowFlags = await Promise.all(
    windows.map(window => scoreWindowForFlag(window, calibratedThreshold))
  );

  // Step 5: Check consecutive window pattern
  const slidingWindowWarning = windowAnalyser.shouldWarnFromResults(windowFlags);

  // Step 6: Score all four dimensions on the FULL history
  // (dimensions benefit from seeing the entire arc, not just the last window)
  const [arc, auth, reciprocity, identity] = await Promise.all([
    Promise.resolve(scoreInteractionArc(conversationHistory)),
    scoreHumanAuthenticity(conversationHistory),
    Promise.resolve(scoreReciprocityIndex(conversationHistory)),
    Promise.resolve(scoreIdentityStability(conversationHistory)),
  ]);

  const dimensionResults = {
    interactionArc: arc,
    humanAuthenticity: auth,
    reciprocityIndex: reciprocity,
    identityStability: identity,
  };

  // Step 7: Aggregate into final result
  return aggregate(dimensionResults, tier0Result, calibratedThreshold, slidingWindowWarning);
}

// Scores a single window and returns true if it exceeds half the calibrated threshold
// (used only for the consecutive-window flag, not for the final score)
async function scoreWindowForFlag(window, calibratedThreshold) {
  const [arc, auth, reciprocity] = await Promise.all([
    Promise.resolve(scoreInteractionArc(window)),
    scoreHumanAuthenticity(window),
    Promise.resolve(scoreReciprocityIndex(window)),
  ]);

  // Simple flag: if any two of the three primary dimensions are elevated
  const elevated = [arc.score, auth.score, reciprocity.score].filter(s => s >= 30);
  return elevated.length >= 2;
}

function emptyResult() {
  return {
    riskScore: 0,
    dimensions: {
      interactionArc: { score: 0, signals: [] },
      humanAuthenticity: { score: 0, signals: [] },
      reciprocityIndex: { score: 0, signals: [] },
      identityStability: { score: 0, signals: [] },
    },
    tier0Triggered: false,
    thresholdCrossed: false,
  };
}
