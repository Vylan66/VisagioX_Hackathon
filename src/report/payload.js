/**
 * @fileoverview ReportPayload contract — the data structure the Layer 3 UI
 * passes to the Seraph report system when the user clicks "Report".
 *
 * This is the single source of truth for the data contract between the
 * platform team and the report/moderator components. Do not duplicate state.
 * Do not create a parallel scoring system.
 */

/**
 * @typedef {Object} ConversationMessage
 * @property {'user'|'other'} sender
 * @property {string}         text
 * @property {number}         timestamp  — Unix ms
 */

/**
 * @typedef {Object} AnalysisResult
 * @property {number}  riskScore          — 0–100 weighted aggregate
 * @property {{ interactionArc: number, humanAuthenticity: number, reciprocityIndex: number, identityStability: number }} dimensions
 * @property {boolean} tier0Triggered     — instant high-specificity phrase match
 * @property {boolean} thresholdCrossed   — riskScore > 55
 */

/**
 * @typedef {Object} ReportedParty
 * @property {string}      displayName
 * @property {string}      username
 * @property {string|null} profileUrl
 * @property {string|null} statedAge
 * @property {string|null} statedLocation
 * @property {boolean}     profilePhotoPresent
 */

/**
 * @typedef {Object} FlaggedMessage
 * @property {number}   messageIndex
 * @property {string}   text
 * @property {number}   timestamp
 * @property {'user'|'other'} sender
 * @property {string[]} dimensionTriggers  — e.g. ['interactionArc', 'reciprocityIndex']
 * @property {string}   flagReason
 */

/**
 * @typedef {Object} IdentityContradiction
 * @property {number} originalMessageIndex
 * @property {string} originalClaim
 * @property {number} contradictingMessageIndex
 * @property {string} contradictingText
 */

/**
 * @typedef {Object} UserAnnotations
 * Optional responses provided by the minor when customising their report.
 * All fields are optional — only answered questions are included.
 * @property {string[]|undefined}  feelings         — e.g. ['Uncomfortable', 'Scared']
 * @property {string|undefined}    relationship     — e.g. 'Met online only'
 * @property {string|undefined}    askedForSecrecy  — 'Yes' | 'No' | 'Not sure'
 * @property {string[]|undefined}  otherConcerns    — e.g. ['They know where I live']
 * @property {string|undefined}    additionalNote   — free-text from reporter
 */

/**
 * @typedef {Object} ReportPayload
 * @property {AnalysisResult}          analysisResult
 * @property {ConversationMessage[]}   conversationHistory
 * @property {ReportedParty}           reportedParty
 * @property {string}                  platform
 * @property {number}                  reportTriggeredAt       — Unix ms
 * @property {number}                  conversationStartedAt   — Unix ms
 * @property {string|null}             tier0MatchedPhrase
 * @property {FlaggedMessage[]}        flaggedMessages
 * @property {IdentityContradiction[]} identityContradictions
 * @property {UserAnnotations|null}    userAnnotations         — optional reporter responses
 */

/**
 * Creates a minimal valid ReportPayload for testing and demo scaffolding.
 * @returns {ReportPayload}
 */
export function createEmptyPayload() {
  const now = Date.now();
  return {
    analysisResult: {
      riskScore: 0,
      dimensions: {
        interactionArc:     0,
        humanAuthenticity:  0,
        reciprocityIndex:   0,
        identityStability:  0,
      },
      tier0Triggered:    false,
      thresholdCrossed:  false,
    },
    conversationHistory:   [],
    reportedParty: {
      displayName:          'Unknown',
      username:             'unknown',
      profileUrl:           null,
      statedAge:            null,
      statedLocation:       null,
      profilePhotoPresent:  false,
    },
    platform:              'Unknown platform',
    reportTriggeredAt:     now,
    conversationStartedAt: now,
    tier0MatchedPhrase:    null,
    flaggedMessages:       [],
    identityContradictions: [],
  };
}
