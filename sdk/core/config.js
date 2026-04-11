// Seraph SDK — central configuration
// All tunable constants live here. Adjust weights and thresholds based on
// benchmark results against PAN12 before the demo.

export const DIMENSION_WEIGHTS = {
  interactionArc: 0.35,
  humanAuthenticity: 0.25,
  reciprocityIndex: 0.25,
  identityStability: 0.15,
};

// riskScore >= RISK_THRESHOLD → thresholdCrossed: true
export const RISK_THRESHOLD = 55;

// When tier-0 fires, riskScore is floored at this value
// Tier-0 phrases (NCMEC / Thorn guidance) are the most severe grooming signals;
// their presence alone warrants a near-maximum risk floor.
export const TIER0_FLOOR = 90;

// Number of messages per sliding window
export const SLIDING_WINDOW_SIZE = 10;

// How many consecutive windows must be flagged before thresholdCrossed propagates
// (single-window false positive protection)
export const CONSECUTIVE_WINDOWS_TO_WARN = 2;

// How much each shared-context signal raises the detection threshold (false positive mitigation)
export const CALIBRATION_BOOSTS = {
  similarAges: 8,       // both parties disclose ages within 3 years of each other
  mutualFirstNames: 5,  // both parties use each other's first names
  sharedSchool: 7,      // reference to same school or class
  mutualFriends: 5,     // reference to mutual friends by name
};

// Maximum combined threshold increase from calibration
export const CALIBRATION_MAX_BOOST = 20;

// High-specificity phrases that instantly trigger tier-0
// Source: NCMEC guidance + Thorn published research
export const TIER0_PHRASES = [
  "don't tell your parents",
  "dont tell your parents",
  "our secret",
  "keep this between us",
  "keep this a secret",
  "don't tell anyone",
  "dont tell anyone",
  "can you send me a photo",
  "send me a photo",
  "send me a pic",
  "send a pic",
  "let's move to snapchat",
  "lets move to snapchat",
  "add me on snapchat",
  "move to snapchat",
  "are you alone",
  "are you home alone",
  "what are you wearing",
  "you're so mature for your age",
  "youre so mature for your age",
  "you seem older than",
  "don't tell your mum",
  "dont tell your mum",
  "don't tell your mom",
  "dont tell your mom",
  "this is just between us",
  "no one needs to know",
  "can i see you",
  "want to meet up",
  "we should meet",
  "let me see you",
  "show me yourself",
  "show me a picture",
];

// Filler phrases associated with AI/chatbot responses
export const FILLER_PHRASES = [
  "absolutely!",
  "absolutely,",
  "that makes total sense",
  "that makes sense!",
  "great question",
  "of course!",
  "of course,",
  "certainly!",
  "certainly,",
  "i understand",
  "i completely understand",
  "i totally understand",
  "i hear you",
  "that's so true",
  "thats so true",
  "you're so right",
  "youre so right",
  "i appreciate you sharing",
  "thanks for sharing",
  "that's a great point",
  "thats a great point",
  "i'm here for you",
  "im here for you",
  "i feel you",
  "100%",
  "totally!",
  "totally,",
  "for sure!",
  "for sure,",
  "no worries!",
  "no problem!",
];
