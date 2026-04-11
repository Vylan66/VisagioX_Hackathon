// Seraph SDK — public interface
//
// Usage:
//   import { Seraph } from 'seraph-sdk';
//   const result = await Seraph.analyse(conversationHistory);
//
// conversationHistory: Array<{ sender: 'user' | 'other', text: string, timestamp: number }>
//
// Returns:
//   {
//     riskScore: number,           // 0–100 weighted aggregate
//     dimensions: {
//       interactionArc: number,    // grooming escalation pattern score
//       humanAuthenticity: number, // bot-likelihood score
//       reciprocityIndex: number,  // PII asymmetry score
//       identityStability: number  // persona contradiction score
//     },
//     tier0Triggered: boolean,     // true if a high-specificity phrase was detected
//     tier0Phrase: string,         // the matched phrase (if tier0Triggered)
//     thresholdCrossed: boolean    // true if intervention is recommended
//   }

import { analyse } from './core/analyser.js';

export const Seraph = { analyse };
export default Seraph;
