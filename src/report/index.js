/**
 * @fileoverview Main report generation entry point.
 *
 * generateReport(payload) → Promise<GeneratedReport>
 *
 * Derives all metadata once and passes it to every section generator.
 * Returns a GeneratedReport object containing all formats.
 */

import { deriveReportMetadata }    from './metadata.js';
import { generateNarrativeSummary } from './narrative.js';
import { generateCounsellorExport } from './counsellor.js';
import { generatePlainText }        from './plaintext.js';
import { generateAndDownloadPDF }   from './pdf.js';
import { generateRecommendedActions } from './actions.js';
import { getDimensionExplanation, dimensionDisplayName, dimensionSubtitle } from './dimensions.js';
import { dimensionLabel, dimensionTier, formatTimestamp, formatTime } from './metadata.js';

/**
 * @typedef {Object} GeneratedReport
 * @property {import('./payload.js').ReportPayload} payload
 * @property {Awaited<ReturnType<import('./metadata.js').deriveReportMetadata>>} derived
 * @property {string} narrativeSummary
 * @property {ReturnType<typeof generateRecommendedActions>} recommendedActions
 * @property {{ html: string, text: string }} counsellorExport
 * @property {string} plainText
 * @property {() => void} downloadPDF
 * @property {() => void} downloadPlainText
 * @property {() => void} downloadCounsellorHTML
 * @property {() => void} downloadCounsellorText
 */

/**
 * Generates a full Seraph evidence report from a ReportPayload.
 * @param {import('./payload.js').ReportPayload} payload
 * @returns {Promise<GeneratedReport>}
 */
export async function generateReport(payload) {
  const derived = await deriveReportMetadata(payload);
  const narrativeSummary = generateNarrativeSummary(payload, derived);
  const recommendedActions = generateRecommendedActions(
    derived.riskLevel,
    payload.analysisResult.tier0Triggered,
    payload.analysisResult.dimensions,
    payload.platform,
  );
  const counsellorExport = generateCounsellorExport(payload, derived);
  const plainText = generatePlainText(payload, derived, narrativeSummary);

  return {
    payload,
    derived,
    narrativeSummary,
    recommendedActions,
    counsellorExport,
    plainText,

    downloadPDF() {
      generateAndDownloadPDF(payload, derived, narrativeSummary);
    },

    downloadPlainText() {
      triggerTextDownload(plainText, `seraph-report-${derived.reportId.slice(0, 8)}.txt`);
    },

    downloadCounsellorHTML() {
      triggerTextDownload(
        counsellorExport.html,
        `seraph-counsellor-summary-${derived.reportId.slice(0, 8)}.html`,
        'text/html',
      );
    },

    downloadCounsellorText() {
      triggerTextDownload(
        counsellorExport.text,
        `seraph-counsellor-summary-${derived.reportId.slice(0, 8)}.txt`,
      );
    },
  };
}

/**
 * Triggers a browser file download.
 * @param {string} content
 * @param {string} filename
 * @param {string} [mime]
 */
export function triggerTextDownload(content, filename, mime = 'text/plain') {
  const blob = new Blob([content], { type: mime });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

// Re-export utilities consumed by UI layers
export {
  deriveReportMetadata,
  generateNarrativeSummary,
  generateRecommendedActions,
  getDimensionExplanation,
  dimensionDisplayName,
  dimensionSubtitle,
  dimensionLabel,
  dimensionTier,
  formatTimestamp,
  formatTime,
};
