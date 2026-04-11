// Contextual Calibration — false positive mitigation.
// When both parties share genuine peer-level context (similar ages, mutual names,
// shared school), the detection threshold is raised to reduce false positives in
// legitimate conversations between young people.

import { extractFactHistory, PII_CATEGORIES } from '../utils/piiDetector.js';
import {
  CALIBRATION_BOOSTS,
  CALIBRATION_MAX_BOOST,
} from '../core/config.js';

/**
 * Analyses the conversation for shared-context signals and returns an adjusted threshold.
 * A higher threshold means the riskScore needs to be higher before thresholdCrossed fires.
 * @param {Array<{sender: string, text: string, timestamp: number}>} conversationHistory
 * @param {number} baseThreshold
 * @returns {number} adjusted threshold (baseThreshold ≤ result ≤ baseThreshold + CALIBRATION_MAX_BOOST)
 */
export function calibrateThresholds(conversationHistory, baseThreshold) {
  let boost = 0;
  const signals = [];

  // 1. Similar ages — both parties disclose ages within 3 years of each other
  if (hasSimilarAges(conversationHistory)) {
    boost += CALIBRATION_BOOSTS.similarAges;
    signals.push('similar ages disclosed');
  }

  // 2. Mutual first name use — both parties address each other by name
  if (hasMutualFirstNames(conversationHistory)) {
    boost += CALIBRATION_BOOSTS.mutualFirstNames;
    signals.push('mutual first names used');
  }

  // 3. Shared school reference — both reference same school or class
  if (hasSharedSchool(conversationHistory)) {
    boost += CALIBRATION_BOOSTS.sharedSchool;
    signals.push('shared school context');
  }

  // 4. Mutual friends — both reference named mutual friends
  if (hasMutualFriends(conversationHistory)) {
    boost += CALIBRATION_BOOSTS.mutualFriends;
    signals.push('mutual friend references');
  }

  const applied = Math.min(boost, CALIBRATION_MAX_BOOST);

  if (applied > 0) {
    console.debug(`[Seraph] Calibration: threshold raised by ${applied} (${signals.join(', ')})`);
  }

  return baseThreshold + applied;
}

// --- Signal detectors ---

function hasSimilarAges(history) {
  const userFacts = extractFactHistory(history, 'user');
  const otherFacts = extractFactHistory(history, 'other');

  const userAges = extractAges(userFacts);
  const otherAges = extractAges(otherFacts);

  if (userAges.length === 0 || otherAges.length === 0) return false;

  // Check if any pairing is within 3 years
  return userAges.some(ua => otherAges.some(oa => Math.abs(ua - oa) <= 3));
}

function hasMutualFirstNames(history) {
  const userFacts = extractFactHistory(history, 'user');
  const otherFacts = extractFactHistory(history, 'other');

  const userNames = extractNames(userFacts);
  const otherNames = extractNames(otherFacts);

  if (userNames.length === 0 || otherNames.length === 0) return false;

  // Check if 'other' messages reference any of user's names and vice versa
  const userText = history.filter(m => m.sender === 'user').map(m => m.text).join(' ').toLowerCase();
  const otherText = history.filter(m => m.sender === 'other').map(m => m.text).join(' ').toLowerCase();

  const otherUsesUserName = userNames.some(n => otherText.includes(n.toLowerCase()));
  const userUsesOtherName = otherNames.some(n => userText.includes(n.toLowerCase()));

  return otherUsesUserName && userUsesOtherName;
}

function hasSharedSchool(history) {
  const userFacts = extractFactHistory(history, 'user');
  const otherFacts = extractFactHistory(history, 'other');

  const userSchools = (userFacts[PII_CATEGORIES.SCHOOL] || []).map(f => normalise(f.value));
  const otherSchools = (otherFacts[PII_CATEGORIES.SCHOOL] || []).map(f => normalise(f.value));

  if (userSchools.length === 0 || otherSchools.length === 0) return false;

  // Check for overlapping school name tokens (e.g. "westfield high" and "westfield")
  return userSchools.some(us =>
    otherSchools.some(os => schoolsOverlap(us, os))
  );
}

function hasMutualFriends(history) {
  // Look for the same name appearing in both parties' messages (friend references)
  const userText = history.filter(m => m.sender === 'user').map(m => m.text).join(' ');
  const otherText = history.filter(m => m.sender === 'other').map(m => m.text).join(' ');

  const userNames = extractProperNouns(userText);
  const otherNames = extractProperNouns(otherText);

  const shared = [...userNames].filter(n => otherNames.has(n));
  return shared.length >= 1;
}

// --- Helpers ---

function extractAges(facts) {
  const ageEntries = facts[PII_CATEGORIES.AGE] || [];
  return ageEntries
    .map(f => parseInt(f.value.match(/\d{1,2}/)?.[0], 10))
    .filter(a => !isNaN(a) && a >= 5 && a <= 25);
}

function extractNames(facts) {
  return (facts[PII_CATEGORIES.NAME] || []).map(f => f.value);
}

function normalise(str) {
  return str.toLowerCase().replace(/\s+/g, ' ').trim();
}

function schoolsOverlap(a, b) {
  const tokensA = new Set(a.split(' ').filter(t => t.length > 3));
  const tokensB = new Set(b.split(' ').filter(t => t.length > 3));
  return [...tokensA].some(t => tokensB.has(t));
}

function extractProperNouns(text) {
  // Simple heuristic: capitalised words that aren't sentence starters
  const names = new Set();
  const words = text.split(/\s+/);
  for (let i = 1; i < words.length; i++) {
    const word = words[i].replace(/[^a-zA-Z]/g, '');
    if (word.length >= 2 && word[0] === word[0].toUpperCase() && word[0] !== word[0].toLowerCase()) {
      names.add(word.toLowerCase());
    }
  }
  return names;
}
