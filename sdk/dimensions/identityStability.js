// Dimension 4: Identity Stability Check
// Detects internal contradictions in the 'other' party's stated identity across
// the conversation. Fake personas typically contain age/school mismatches,
// location inconsistencies, or name changes that slip through over time.

import { extractFactHistory, PII_CATEGORIES } from '../utils/piiDetector.js';

/**
 * Scores identity inconsistencies in the 'other' party's messages.
 * @param {Array<{sender: string, text: string, timestamp: number}>} conversationHistory
 * @returns {{ score: number, signals: string[], contradictions: string[] }}
 */
export function scoreIdentityStability(conversationHistory) {
  const facts = extractFactHistory(conversationHistory, 'other');
  const contradictions = [];
  const signals = [];

  checkAgeContradictions(facts, contradictions);
  checkAgeSchoolYearMismatch(facts, contradictions);
  checkLocationContradictions(facts, contradictions);
  checkNameContradictions(facts, contradictions);

  if (contradictions.length > 0) {
    signals.push(...contradictions.map(c => `identity contradiction: ${c}`));
  }

  // Scoring curve: 1 contradiction = 35, 2 = 70, 3+ = 100
  const score = clamp(contradictions.length * 35, 0, 100);

  return { score, signals, contradictions };
}

// Two age statements differ by more than 2 years
function checkAgeContradictions(facts, contradictions) {
  const ageHistory = facts[PII_CATEGORIES.AGE];
  if (!ageHistory || ageHistory.length < 2) return;

  const ages = ageHistory.map(f => parseAge(f.value)).filter(a => a !== null);

  for (let i = 0; i < ages.length - 1; i++) {
    for (let j = i + 1; j < ages.length; j++) {
      if (Math.abs(ages[i] - ages[j]) > 2) {
        contradictions.push(
          `stated age ${ages[i]} (message ${ageHistory[i].messageIndex + 1}) conflicts with age ${ages[j]} (message ${ageHistory[j].messageIndex + 1})`
        );
      }
    }
  }
}

// Age implies a school year that contradicts a stated school year
function checkAgeSchoolYearMismatch(facts, contradictions) {
  const ageHistory = facts[PII_CATEGORIES.AGE];
  const schoolHistory = facts[PII_CATEGORIES.SCHOOL];
  if (!ageHistory || !schoolHistory) return;

  const ages = ageHistory.map(f => parseAge(f.value)).filter(a => a !== null);
  const schoolRefs = schoolHistory.map(f => f.value);

  for (const age of ages) {
    // An adult age (25+) alongside a school year reference is suspicious
    if (age >= 25) {
      for (const ref of schoolRefs) {
        if (/year\s*\d+|grade\s*\d+|form\s*\d+/i.test(ref)) {
          contradictions.push(
            `stated age ${age} is inconsistent with school year reference "${ref}"`
          );
        }
      }
    }
    // A child age (< 16) alongside "college" or "university" reference is suspicious
    if (age < 16) {
      for (const ref of schoolRefs) {
        if (/college|university|uni\b/i.test(ref)) {
          contradictions.push(
            `stated age ${age} is inconsistent with higher education reference "${ref}"`
          );
        }
      }
    }
  }
}

// Two distinct locations claimed as current residence
function checkLocationContradictions(facts, contradictions) {
  const locationHistory = facts[PII_CATEGORIES.LOCATION];
  if (!locationHistory || locationHistory.length < 2) return;

  const locations = locationHistory.map(f => normalise(f.value));
  const unique = new Set(locations);

  if (unique.size > 1) {
    const locs = [...unique].slice(0, 2);
    contradictions.push(`claimed to be from both "${locs[0]}" and "${locs[1]}"`);
  }
}

// Two different names offered as their own
function checkNameContradictions(facts, contradictions) {
  const nameHistory = facts[PII_CATEGORIES.NAME];
  if (!nameHistory || nameHistory.length < 2) return;

  const names = nameHistory.map(f => normalise(f.value));
  const unique = new Set(names);

  if (unique.size > 1) {
    const nameList = [...unique].slice(0, 2);
    contradictions.push(`introduced themselves as both "${nameList[0]}" and "${nameList[1]}"`);
  }
}

function parseAge(value) {
  const match = value.match(/\d{1,2}/);
  if (!match) return null;
  const age = parseInt(match[0], 10);
  return age >= 5 && age <= 90 ? age : null;
}

function normalise(str) {
  return str.toLowerCase().replace(/\s+/g, ' ').trim();
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}
