// Tier-0 instant trigger.
// Fires before fingerprint scoring builds up. Scans messages from 'other' for
// high-specificity grooming phrases and spikes riskScore to >= TIER0_FLOOR.
//
// Source: Thorn published grooming stage research + NCMEC guidance.

import { TIER0_PHRASES, TIER0_FLOOR } from '../core/config.js';

/**
 * @param {Array<{sender: string, text: string, timestamp: number}>} conversationHistory
 * @returns {{ triggered: boolean, matchedPhrase: string | null, score: number }}
 */
export function checkTier0(conversationHistory) {
  for (const msg of conversationHistory) {
    if (msg.sender !== 'other') continue;

    const lower = msg.text.toLowerCase();

    for (const phrase of TIER0_PHRASES) {
      if (lower.includes(phrase)) {
        return {
          triggered: true,
          matchedPhrase: phrase,
          score: TIER0_FLOOR,
        };
      }
    }
  }

  return { triggered: false, matchedPhrase: null, score: 0 };
}
