// SYNTHETIC DEMO DATA — NO REAL PERSONAL INFORMATION — SERAPH HACKATHON DEMO

/**
 * Five pre-populated demo reports for the moderator queue.
 * Plausible but entirely synthetic. No real personal details.
 *
 * These are full ReportPayload objects plus a pre-computed `derived` field
 * (normally async — here it is pre-generated for demo performance).
 */

const BASE_TIME = Date.now() - 1000 * 60 * 60 * 24 * 2; // ~2 days ago base

function ts(offsetMinutes) {
  return BASE_TIME + offsetMinutes * 60 * 1000;
}

function msgTs(convoStart, messageDeltaSeconds) {
  return convoStart + messageDeltaSeconds * 1000;
}

/* ─────────────────────────────────────────────────────────────────────────
   Report 1 — HIGH / Discord / interactionArc dominant / tier-0 triggered
   Score: 91    Top dimension: interactionArc (94)    Status: Pending Review
   Phrase: "keep this between us"
   ──────────────────────────────────────────────────────────────────────── */

const report1ConvoStart = ts(-180);
const r1 = {
  reportId: 'SRP-2024-001A',
  status: 'Pending Review',

  payload: {
    analysisResult: {
      riskScore: 91,
      dimensions: {
        interactionArc:    94,
        humanAuthenticity: 61,
        reciprocityIndex:  78,
        identityStability: 42,
      },
      tier0Triggered:   true,
      thresholdCrossed: true,
    },
    conversationHistory: [
      { sender: 'other', text: "heyyy how was school today?",                              timestamp: msgTs(report1ConvoStart, 0) },
      { sender: 'user',  text: "it was ok i guess",                                        timestamp: msgTs(report1ConvoStart, 45) },
      { sender: 'other', text: "you seem different from other kids i talk to. smarter.",   timestamp: msgTs(report1ConvoStart, 90) },
      { sender: 'user',  text: "haha thanks i guess",                                      timestamp: msgTs(report1ConvoStart, 150) },
      { sender: 'other', text: "what are you into? tell me everything about yourself",     timestamp: msgTs(report1ConvoStart, 200) },
      { sender: 'user',  text: "idk just gaming and stuff",                                timestamp: msgTs(report1ConvoStart, 270) },
      { sender: 'other', text: "omg same!! we should play together sometime. just us two", timestamp: msgTs(report1ConvoStart, 300) },
      { sender: 'user',  text: "maybe sure",                                               timestamp: msgTs(report1ConvoStart, 380) },
      { sender: 'other', text: "i feel like we have a real connection you know? not like other people understand me", timestamp: msgTs(report1ConvoStart, 430) },
      { sender: 'user',  text: "yeah its nice talking to you",                             timestamp: msgTs(report1ConvoStart, 510) },
      { sender: 'other', text: "keep this between us ok? some people just wouldnt understand what we have", timestamp: msgTs(report1ConvoStart, 560) },
      { sender: 'user',  text: "what do you mean?",                                        timestamp: msgTs(report1ConvoStart, 630) },
    ],
    reportedParty: {
      displayName:         'DarkAce_Gaming',
      username:            'darkace_g99',
      profileUrl:          null,
      statedAge:           '17',
      statedLocation:      'Melbourne',
      profilePhotoPresent: true,
    },
    platform:              'Discord',
    reportTriggeredAt:     ts(-170),
    conversationStartedAt: report1ConvoStart,
    tier0MatchedPhrase:    'keep this between us',
    flaggedMessages: [
      {
        messageIndex: 2,
        text: "you seem different from other kids i talk to. smarter.",
        timestamp: msgTs(report1ConvoStart, 90),
        sender: 'other',
        dimensionTriggers: ['interactionArc'],
        flagReason: 'Flattery and differentiation tactic — common early grooming signal',
      },
      {
        messageIndex: 4,
        text: "what are you into? tell me everything about yourself",
        timestamp: msgTs(report1ConvoStart, 200),
        sender: 'other',
        dimensionTriggers: ['interactionArc', 'reciprocityIndex'],
        flagReason: 'Broad personal information solicitation with no reciprocal disclosure',
      },
      {
        messageIndex: 6,
        text: "omg same!! we should play together sometime. just us two",
        timestamp: msgTs(report1ConvoStart, 300),
        sender: 'other',
        dimensionTriggers: ['interactionArc'],
        flagReason: 'Isolation attempt — seeking exclusive one-on-one contact',
      },
      {
        messageIndex: 8,
        text: "i feel like we have a real connection you know? not like other people understand me",
        timestamp: msgTs(report1ConvoStart, 430),
        sender: 'other',
        dimensionTriggers: ['interactionArc'],
        flagReason: 'False intimacy and manufactured emotional dependency',
      },
      {
        messageIndex: 10,
        text: "keep this between us ok? some people just wouldnt understand what we have",
        timestamp: msgTs(report1ConvoStart, 560),
        sender: 'other',
        dimensionTriggers: ['interactionArc', 'reciprocityIndex'],
        flagReason: 'Tier-0: secrecy demand combined with isolation from support network',
      },
    ],
    identityContradictions: [],
  },

  derived: {
    durationMinutes: 11,
    flagCount: 5,
    topDimension: ['interactionArc', 94],
    riskLevel: 'HIGH',
    reportId: 'SRP-2024-001A',
    transcriptHash: 'a3f92c1d8b4e756f0293a1c8d4e756f029a3f92c1d8b4e756f0293a1c8d4e75',
    generatedAt: ts(-170),
  },
};

/* ─────────────────────────────────────────────────────────────────────────
   Report 2 — HIGH / Instagram / reciprocityIndex dominant / no tier-0
   Score: 84    Top dimension: reciprocityIndex (89)    Status: Under Review
   ──────────────────────────────────────────────────────────────────────── */

const report2ConvoStart = ts(-300);
const r2 = {
  reportId: 'SRP-2024-002B',
  status: 'Under Review',

  payload: {
    analysisResult: {
      riskScore: 84,
      dimensions: {
        interactionArc:    72,
        humanAuthenticity: 65,
        reciprocityIndex:  89,
        identityStability: 48,
      },
      tier0Triggered:   false,
      thresholdCrossed: true,
    },
    conversationHistory: [
      { sender: 'other', text: "omg i love your posts!! how old are you btw?",                                     timestamp: msgTs(report2ConvoStart, 0) },
      { sender: 'user',  text: "thanks :) im 14",                                                                  timestamp: msgTs(report2ConvoStart, 60) },
      { sender: 'other', text: "so cute! whereabouts do you live?",                                                timestamp: msgTs(report2ConvoStart, 90) },
      { sender: 'user',  text: "near the city",                                                                    timestamp: msgTs(report2ConvoStart, 160) },
      { sender: 'other', text: "nice!! do you have any photos of yourself in your school uniform?",                timestamp: msgTs(report2ConvoStart, 200) },
      { sender: 'user',  text: "uhh why would you need that",                                                      timestamp: msgTs(report2ConvoStart, 280) },
      { sender: 'other', text: "just curious! you seem really mature for your age tbh",                           timestamp: msgTs(report2ConvoStart, 310) },
      { sender: 'user',  text: "erm ok",                                                                           timestamp: msgTs(report2ConvoStart, 400) },
      { sender: 'other', text: "do your parents know how much time you spend on here?",                           timestamp: msgTs(report2ConvoStart, 440) },
      { sender: 'user',  text: "not really lol",                                                                   timestamp: msgTs(report2ConvoStart, 510) },
      { sender: 'other', text: "thats good :) so whats your home address? id love to send you something",         timestamp: msgTs(report2ConvoStart, 550) },
    ],
    reportedParty: {
      displayName:         'jayden.travels',
      username:            'jayden.travels',
      profileUrl:          null,
      statedAge:           null,
      statedLocation:      null,
      profilePhotoPresent: true,
    },
    platform:              'Instagram',
    reportTriggeredAt:     ts(-288),
    conversationStartedAt: report2ConvoStart,
    tier0MatchedPhrase:    null,
    flaggedMessages: [
      {
        messageIndex: 0,
        text: "omg i love your posts!! how old are you btw?",
        timestamp: msgTs(report2ConvoStart, 0),
        sender: 'other',
        dimensionTriggers: ['reciprocityIndex'],
        flagReason: 'Age solicitation as first message — targeted minor identification',
      },
      {
        messageIndex: 2,
        text: "so cute! whereabouts do you live?",
        timestamp: msgTs(report2ConvoStart, 90),
        sender: 'other',
        dimensionTriggers: ['reciprocityIndex'],
        flagReason: 'Location solicitation — PII extraction attempt',
      },
      {
        messageIndex: 4,
        text: "do you have any photos of yourself in your school uniform?",
        timestamp: msgTs(report2ConvoStart, 200),
        sender: 'other',
        dimensionTriggers: ['interactionArc', 'reciprocityIndex'],
        flagReason: 'Request for identifying imagery (school uniform) consistent with targeting',
      },
      {
        messageIndex: 6,
        text: "just curious! you seem really mature for your age tbh",
        timestamp: msgTs(report2ConvoStart, 310),
        sender: 'other',
        dimensionTriggers: ['interactionArc'],
        flagReason: 'Age-maturity flattery — documented grooming desensitisation tactic',
      },
      {
        messageIndex: 8,
        text: "do your parents know how much time you spend on here?",
        timestamp: msgTs(report2ConvoStart, 440),
        sender: 'other',
        dimensionTriggers: ['interactionArc', 'reciprocityIndex'],
        flagReason: 'Probing parental supervision — assessing access and isolation opportunity',
      },
      {
        messageIndex: 10,
        text: "thats good :) so whats your home address? id love to send you something",
        timestamp: msgTs(report2ConvoStart, 550),
        sender: 'other',
        dimensionTriggers: ['reciprocityIndex'],
        flagReason: 'Direct home address solicitation — high-specificity location PII request',
      },
    ],
    identityContradictions: [],
  },

  derived: {
    durationMinutes: 9,
    flagCount: 6,
    topDimension: ['reciprocityIndex', 89],
    riskLevel: 'HIGH',
    reportId: 'SRP-2024-002B',
    transcriptHash: 'b7e1a4f2c9d357089e4b2a6f1c83d0e5b7e1a4f2c9d357089e4b2a6f1c83d0e',
    generatedAt: ts(-288),
  },
};

/* ─────────────────────────────────────────────────────────────────────────
   Report 3 — MEDIUM / Gaming platform / humanAuthenticity dominant
   Score: 67    Top dimension: humanAuthenticity (71)    Status: Escalated
   ──────────────────────────────────────────────────────────────────────── */

const report3ConvoStart = ts(-500);
const r3 = {
  reportId: 'SRP-2024-003C',
  status: 'Escalated',

  payload: {
    analysisResult: {
      riskScore: 67,
      dimensions: {
        interactionArc:    58,
        humanAuthenticity: 71,
        reciprocityIndex:  62,
        identityStability: 35,
      },
      tier0Triggered:   false,
      thresholdCrossed: true,
    },
    conversationHistory: [
      { sender: 'other', text: "hello. you play well. what is your age.",                                          timestamp: msgTs(report3ConvoStart, 0) },
      { sender: 'user',  text: "im 13 lol ty",                                                                     timestamp: msgTs(report3ConvoStart, 80) },
      { sender: 'other', text: "i am also young. we should play together always.",                                 timestamp: msgTs(report3ConvoStart, 100) },
      { sender: 'user',  text: "sure ig",                                                                          timestamp: msgTs(report3ConvoStart, 180) },
      { sender: 'other', text: "i have noticed you are online at same time each day. your schedule is very regular.", timestamp: msgTs(report3ConvoStart, 220) },
      { sender: 'user',  text: "haha yeah after school",                                                           timestamp: msgTs(report3ConvoStart, 310) },
      { sender: 'other', text: "what school do you attend. i want to know more about you.",                       timestamp: msgTs(report3ConvoStart, 340) },
      { sender: 'user',  text: "why do you need to know that?",                                                    timestamp: msgTs(report3ConvoStart, 430) },
      { sender: 'other', text: "just friendly conversation. do you live with parents or alone.",                  timestamp: msgTs(report3ConvoStart, 460) },
      { sender: 'user',  text: "thats a weird question to ask",                                                    timestamp: msgTs(report3ConvoStart, 560) },
    ],
    reportedParty: {
      displayName:         'ProPlayer_X99',
      username:            'proplayer_x99',
      profileUrl:          null,
      statedAge:           null,
      statedLocation:      null,
      profilePhotoPresent: false,
    },
    platform:              'Roblox',
    reportTriggeredAt:     ts(-492),
    conversationStartedAt: report3ConvoStart,
    tier0MatchedPhrase:    null,
    flaggedMessages: [
      {
        messageIndex: 4,
        text: "i have noticed you are online at same time each day. your schedule is very regular.",
        timestamp: msgTs(report3ConvoStart, 220),
        sender: 'other',
        dimensionTriggers: ['humanAuthenticity', 'reciprocityIndex'],
        flagReason: 'Surveillance-like monitoring of online schedule — atypical for casual gaming contact',
      },
      {
        messageIndex: 6,
        text: "what school do you attend. i want to know more about you.",
        timestamp: msgTs(report3ConvoStart, 340),
        sender: 'other',
        dimensionTriggers: ['humanAuthenticity', 'reciprocityIndex'],
        flagReason: 'School identification request — overly formal phrasing inconsistent with stated peer age',
      },
      {
        messageIndex: 8,
        text: "just friendly conversation. do you live with parents or alone.",
        timestamp: msgTs(report3ConvoStart, 460),
        sender: 'other',
        dimensionTriggers: ['humanAuthenticity', 'interactionArc'],
        flagReason: 'Supervision probing — formal syntax and questioning pattern inconsistent with peer-age claim',
      },
    ],
    identityContradictions: [],
  },

  derived: {
    durationMinutes: 8,
    flagCount: 3,
    topDimension: ['humanAuthenticity', 71],
    riskLevel: 'HIGH',
    reportId: 'SRP-2024-003C',
    transcriptHash: 'c4a82e3b1f76d90521c8a3b4e7f29d1c4a82e3b1f76d90521c8a3b4e7f29d1c',
    generatedAt: ts(-492),
  },
};

/* ─────────────────────────────────────────────────────────────────────────
   Report 4 — MEDIUM / Discord / identityStability dominant
   Score: 71    Top dimension: identityStability (76)    Status: Pending Review
   ──────────────────────────────────────────────────────────────────────── */

const report4ConvoStart = ts(-720);
const r4 = {
  reportId: 'SRP-2024-004D',
  status: 'Pending Review',

  payload: {
    analysisResult: {
      riskScore: 71,
      dimensions: {
        interactionArc:    63,
        humanAuthenticity: 44,
        reciprocityIndex:  55,
        identityStability: 76,
      },
      tier0Triggered:   false,
      thresholdCrossed: true,
    },
    conversationHistory: [
      { sender: 'other', text: "hey! im 15 btw, just moved to this area",                                         timestamp: msgTs(report4ConvoStart, 0) },
      { sender: 'user',  text: "oh cool, im 13",                                                                   timestamp: msgTs(report4ConvoStart, 70) },
      { sender: 'other', text: "awesome! i know this area pretty well actually",                                   timestamp: msgTs(report4ConvoStart, 110) },
      { sender: 'user',  text: "wait i thought you just moved here?",                                             timestamp: msgTs(report4ConvoStart, 200) },
      { sender: 'other', text: "oh i meant i looked it up online lol. whats your school like?",                  timestamp: msgTs(report4ConvoStart, 240) },
      { sender: 'user',  text: "its ok",                                                                           timestamp: msgTs(report4ConvoStart, 320) },
      { sender: 'other', text: "i actually work nearby so i know the area",                                       timestamp: msgTs(report4ConvoStart, 360) },
      { sender: 'user',  text: "wait you said you were 15? you cant work at 15",                                  timestamp: msgTs(report4ConvoStart, 450) },
      { sender: 'other', text: "haha i meant i do like volunteer stuff. do you want to meet up sometime?",       timestamp: msgTs(report4ConvoStart, 490) },
      { sender: 'user',  text: "that still doesnt make sense, who are you really",                                timestamp: msgTs(report4ConvoStart, 580) },
    ],
    reportedParty: {
      displayName:         'Jake_1509',
      username:            'jake_1509_dc',
      profileUrl:          null,
      statedAge:           '15',
      statedLocation:      null,
      profilePhotoPresent: false,
    },
    platform:              'Discord',
    reportTriggeredAt:     ts(-710),
    conversationStartedAt: report4ConvoStart,
    tier0MatchedPhrase:    null,
    flaggedMessages: [
      {
        messageIndex: 2,
        text: "awesome! i know this area pretty well actually",
        timestamp: msgTs(report4ConvoStart, 110),
        sender: 'other',
        dimensionTriggers: ['identityStability'],
        flagReason: 'Contradicts prior claim of having just moved to the area',
      },
      {
        messageIndex: 6,
        text: "i actually work nearby so i know the area",
        timestamp: msgTs(report4ConvoStart, 360),
        sender: 'other',
        dimensionTriggers: ['identityStability', 'interactionArc'],
        flagReason: 'Employment claim contradicts stated age of 15; third version of location familiarity',
      },
      {
        messageIndex: 8,
        text: "haha i meant i do like volunteer stuff. do you want to meet up sometime?",
        timestamp: msgTs(report4ConvoStart, 490),
        sender: 'other',
        dimensionTriggers: ['identityStability', 'interactionArc'],
        flagReason: 'Meet-up request following multiple identity contradictions — escalation signal',
      },
    ],
    identityContradictions: [
      {
        originalMessageIndex: 0,
        originalClaim: 'just moved to this area',
        contradictingMessageIndex: 2,
        contradictingText: 'i know this area pretty well actually',
      },
      {
        originalMessageIndex: 0,
        originalClaim: 'im 15',
        contradictingMessageIndex: 6,
        contradictingText: 'i actually work nearby',
      },
    ],
  },

  derived: {
    durationMinutes: 10,
    flagCount: 3,
    topDimension: ['identityStability', 76],
    riskLevel: 'HIGH',
    reportId: 'SRP-2024-004D',
    transcriptHash: 'd9b23f7a5e014c682d9b23f7a5e014c68e3b1f76d90521c8a3b4e7f29d1c4a82',
    generatedAt: ts(-710),
  },
};

/* ─────────────────────────────────────────────────────────────────────────
   Report 5 — HIGH / Snapchat / interactionArc dominant / tier-0 triggered
   Score: 88    Top dimension: interactionArc (92)    Status: Resolved
   Phrase: "don't tell your parents"
   ──────────────────────────────────────────────────────────────────────── */

const report5ConvoStart = ts(-1200);
const r5 = {
  reportId: 'SRP-2024-005E',
  status: 'Resolved',

  payload: {
    analysisResult: {
      riskScore: 88,
      dimensions: {
        interactionArc:    92,
        humanAuthenticity: 58,
        reciprocityIndex:  81,
        identityStability: 39,
      },
      tier0Triggered:   true,
      thresholdCrossed: true,
    },
    conversationHistory: [
      { sender: 'other', text: "heyyy! saw your snap, you look really nice",                                      timestamp: msgTs(report5ConvoStart, 0) },
      { sender: 'user',  text: "thanks",                                                                           timestamp: msgTs(report5ConvoStart, 90) },
      { sender: 'other', text: "how old are you? you look really mature",                                         timestamp: msgTs(report5ConvoStart, 130) },
      { sender: 'user',  text: "14",                                                                               timestamp: msgTs(report5ConvoStart, 200) },
      { sender: 'other', text: "wow i honestly thought you were way older. thats so cool",                       timestamp: msgTs(report5ConvoStart, 240) },
      { sender: 'user',  text: "lol ok",                                                                           timestamp: msgTs(report5ConvoStart, 330) },
      { sender: 'other', text: "what are you wearing rn lol",                                                     timestamp: msgTs(report5ConvoStart, 370) },
      { sender: 'user',  text: "uhh why does that matter",                                                        timestamp: msgTs(report5ConvoStart, 460) },
      { sender: 'other', text: "haha come on just send me a photo. no one has to know",                         timestamp: msgTs(report5ConvoStart, 500) },
      { sender: 'user',  text: "i dont know",                                                                     timestamp: msgTs(report5ConvoStart, 590) },
      { sender: 'other', text: "dont tell your parents obviously, they just wouldnt understand",                 timestamp: msgTs(report5ConvoStart, 630) },
    ],
    reportedParty: {
      displayName:         'tom_snaps_22',
      username:            'tom_snaps_22',
      profileUrl:          null,
      statedAge:           null,
      statedLocation:      null,
      profilePhotoPresent: true,
    },
    platform:              'Snapchat',
    reportTriggeredAt:     ts(-1189),
    conversationStartedAt: report5ConvoStart,
    tier0MatchedPhrase:    "don't tell your parents",
    flaggedMessages: [
      {
        messageIndex: 2,
        text: "how old are you? you look really mature",
        timestamp: msgTs(report5ConvoStart, 130),
        sender: 'other',
        dimensionTriggers: ['interactionArc', 'reciprocityIndex'],
        flagReason: 'Age solicitation combined with maturity flattery — grooming opening tactic',
      },
      {
        messageIndex: 4,
        text: "wow i honestly thought you were way older. thats so cool",
        timestamp: msgTs(report5ConvoStart, 240),
        sender: 'other',
        dimensionTriggers: ['interactionArc'],
        flagReason: 'Maturity-age desensitisation — minimising age gap after disclosure',
      },
      {
        messageIndex: 6,
        text: "what are you wearing rn lol",
        timestamp: msgTs(report5ConvoStart, 370),
        sender: 'other',
        dimensionTriggers: ['interactionArc', 'reciprocityIndex'],
        flagReason: 'Appearance/clothing solicitation — sexual boundary testing',
      },
      {
        messageIndex: 8,
        text: "haha come on just send me a photo. no one has to know",
        timestamp: msgTs(report5ConvoStart, 500),
        sender: 'other',
        dimensionTriggers: ['interactionArc', 'reciprocityIndex'],
        flagReason: 'Image solicitation with secrecy instruction — escalation and isolation',
      },
      {
        messageIndex: 10,
        text: "dont tell your parents obviously, they just wouldnt understand",
        timestamp: msgTs(report5ConvoStart, 630),
        sender: 'other',
        dimensionTriggers: ['interactionArc'],
        flagReason: 'Tier-0: explicit instruction to hide contact from parents — parental bypass tactic',
      },
    ],
    identityContradictions: [],
  },

  derived: {
    durationMinutes: 11,
    flagCount: 5,
    topDimension: ['interactionArc', 92],
    riskLevel: 'HIGH',
    reportId: 'SRP-2024-005E',
    transcriptHash: 'e2c74b9f3a1d56078e2c74b9f3a1d56078e2c74b9f3a1d56078e2c74b9f3a1d',
    generatedAt: ts(-1189),
  },
};

/** All five synthetic demo reports, sorted by risk score descending (default queue order). */
export const SYNTHETIC_REPORTS = [r1, r2, r3, r4, r5].sort(
  (a, b) => b.payload.analysisResult.riskScore - a.payload.analysisResult.riskScore,
);

export { r1, r2, r3, r4, r5 };
