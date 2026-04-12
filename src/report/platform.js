/**
 * @fileoverview Platform reporting — queues a Seraph report for the moderator dashboard.
 *
 * Since the moderator dashboard is not yet built, reports are stored in
 * localStorage under 'seraph_platform_queue'. The future dashboard reads
 * that key on load. Zero backend required for the demo; the data contract
 * is established here so wiring it up later is trivial.
 *
 * Each entry includes both the raw SDK result and any user annotations,
 * matching the plan decision: platform reports are a mix of both.
 */

const QUEUE_KEY = 'seraph_platform_queue';

/**
 * Generates a short human-readable reference ID.
 * @returns {string}  e.g. "RPT-A3F2"
 */
function generateRefId() {
  return 'RPT-' + Math.random().toString(36).slice(2, 6).toUpperCase();
}

/**
 * Submits a report to the platform moderator queue (localStorage).
 *
 * @param {import('./payload.js').ReportPayload} payload
 * @returns {{ id: string, timestamp: number }}
 */
export function reportToPlatform(payload) {
  const id        = generateRefId();
  const timestamp = Date.now();

  const entry = {
    id,
    timestamp,
    status: 'pending',          // moderator dashboard will update this
    riskScore:      payload.analysisResult.riskScore,
    tier0Triggered: payload.analysisResult.tier0Triggered,
    thresholdCrossed: payload.analysisResult.thresholdCrossed,
    dimensions:     payload.analysisResult.dimensions,
    platform:       payload.platform,
    reportedParty:  payload.reportedParty,
    flaggedMessages: payload.flaggedMessages,
    conversationHistory: payload.conversationHistory,
    tier0MatchedPhrase:  payload.tier0MatchedPhrase,
    userAnnotations: payload.userAnnotations ?? null,
    reportTriggeredAt:    payload.reportTriggeredAt,
    conversationStartedAt: payload.conversationStartedAt,
  };

  try {
    const existing = JSON.parse(localStorage.getItem(QUEUE_KEY) ?? '[]');
    existing.push(entry);
    localStorage.setItem(QUEUE_KEY, JSON.stringify(existing));
  } catch {
    // localStorage unavailable (private browsing, storage full, etc.) — silently continue
  }

  return { id, timestamp };
}

/**
 * Returns all queued platform reports (for the future moderator dashboard).
 * @returns {Array}
 */
export function getPlatformQueue() {
  try {
    return JSON.parse(localStorage.getItem(QUEUE_KEY) ?? '[]');
  } catch {
    return [];
  }
}
