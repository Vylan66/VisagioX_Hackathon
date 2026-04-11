// Sliding window classifier.
// Splits a conversation into overlapping windows of fixed size.
// A warning is only triggered when CONSECUTIVE_WINDOWS_TO_WARN consecutive
// windows are all flagged — this prevents single-message false positives.

import { SLIDING_WINDOW_SIZE, CONSECUTIVE_WINDOWS_TO_WARN } from './config.js';

export class SlidingWindowAnalyser {
  /**
   * @param {number} windowSize - messages per window (defaults to config value)
   * @param {number} requiredConsecutive - flagged windows needed in a row (defaults to config)
   */
  constructor(
    windowSize = SLIDING_WINDOW_SIZE,
    requiredConsecutive = CONSECUTIVE_WINDOWS_TO_WARN
  ) {
    this.windowSize = windowSize;
    this.requiredConsecutive = requiredConsecutive;
  }

  /**
   * Splits conversation into overlapping windows.
   * If the conversation is shorter than windowSize, returns a single window.
   * @param {Array<{sender: string, text: string, timestamp: number}>} conversationHistory
   * @returns {Array<Array<{sender: string, text: string, timestamp: number}>>}
   */
  getWindows(conversationHistory) {
    if (conversationHistory.length <= this.windowSize) {
      return [conversationHistory];
    }

    const windows = [];
    for (let i = 0; i <= conversationHistory.length - this.windowSize; i++) {
      windows.push(conversationHistory.slice(i, i + this.windowSize));
    }
    return windows;
  }

  /**
   * Returns true if the last `requiredConsecutive` entries in windowResults are all true.
   * @param {boolean[]} windowResults - one boolean per window (true = flagged)
   * @returns {boolean}
   */
  shouldWarnFromResults(windowResults) {
    if (windowResults.length < this.requiredConsecutive) {
      // Not enough windows yet — can't confirm consecutive pattern
      return false;
    }
    const tail = windowResults.slice(-this.requiredConsecutive);
    return tail.every(r => r === true);
  }
}
