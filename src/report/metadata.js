/**
 * @fileoverview Derives computed metadata from a ReportPayload.
 * Called once when the report is created; results are passed to all
 * section generators so they don't each recompute the same values.
 */

/**
 * @param {string} text
 * @returns {Promise<string>} hex-encoded SHA-256 of the input
 */
async function computeSHA256(text) {
  const encoder = new TextEncoder();
  const data = encoder.encode(text);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hashBuffer))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * @param {import('./payload.js').ReportPayload} payload
 * @returns {Promise<{
 *   durationMinutes: number,
 *   flagCount: number,
 *   topDimension: [string, number],
 *   riskLevel: 'HIGH'|'MEDIUM'|'LOW',
 *   reportId: string,
 *   transcriptHash: string,
 *   generatedAt: number,
 * }>}
 */
export async function deriveReportMetadata(payload) {
  const durationMinutes = Math.max(
    1,
    Math.round((payload.reportTriggeredAt - payload.conversationStartedAt) / 60_000),
  );

  const flagCount = payload.flaggedMessages.length;

  const topDimension = Object.entries(payload.analysisResult.dimensions)
    .map(([k, v]) => [k, typeof v === 'object' ? (v?.score ?? 0) : (v ?? 0)])
    .sort((a, b) => b[1] - a[1])[0];

  // >= 60 → HIGH (includes tier-0 floor), 56-59 → MEDIUM, else LOW
  // tier0Triggered always forces HIGH regardless of numeric score.
  let riskLevel;
  if (payload.analysisResult.tier0Triggered) {
    riskLevel = 'HIGH';
  } else if (payload.analysisResult.riskScore >= 60) {
    riskLevel = 'HIGH';
  } else if (payload.analysisResult.riskScore > 55) {
    riskLevel = 'MEDIUM';
  } else {
    riskLevel = 'LOW';
  }

  const reportId = crypto.randomUUID();

  const transcriptText = payload.conversationHistory
    .map(m => m.text)
    .join('\n');
  const transcriptHash = await computeSHA256(transcriptText);

  return {
    durationMinutes,
    flagCount,
    topDimension,
    riskLevel,
    reportId,
    transcriptHash,
    generatedAt: Date.now(),
  };
}

/**
 * Formats a Unix ms timestamp as a human-readable date/time string.
 * @param {number} ts
 * @returns {string}  e.g. "9 April 2026, 14:32:07 AEST"
 */
export function formatTimestamp(ts) {
  return new Date(ts).toLocaleString('en-AU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    timeZoneName: 'short',
  });
}

/**
 * Formats a Unix ms timestamp as HH:MM:SS.
 * @param {number} ts
 * @returns {string}
 */
export function formatTime(ts) {
  return new Date(ts).toLocaleTimeString('en-AU', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
}

/**
 * Returns the human-readable dimension label.
 * @param {string} key
 * @returns {string}
 */
export function dimensionLabel(key) {
  const labels = {
    interactionArc:    'Interaction Arc',
    humanAuthenticity: 'Human Authenticity',
    reciprocityIndex:  'Reciprocity Index',
    identityStability: 'Identity Stability',
  };
  return labels[key] ?? key;
}

/**
 * Returns the risk tier for a single dimension score.
 * @param {number} score
 * @returns {'HIGH'|'MEDIUM'|'LOW'}
 */
export function dimensionTier(score) {
  if (score >= 70) return 'HIGH';
  if (score >= 40) return 'MEDIUM';
  return 'LOW';
}
