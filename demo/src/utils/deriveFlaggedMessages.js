/**
 * @fileoverview Derives a best-effort flaggedMessages array from a conversation.
 *
 * The SDK's final AnalysisResult does not expose per-message signals — they are
 * aggregated into dimension scores before reaching the UI. This helper pattern-
 * matches each "other" sender message against the same behavioural regex patterns
 * used by extractConversationContext in Dashboard.jsx, producing FlaggedMessage-
 * shaped objects that populate the PDF report and moderator view.
 *
 * NOTE: This is a heuristic approximation. It will produce some false positives
 * and miss signals the ML dimension scoring would have caught. It is accurate
 * enough for the demo. The patterns here must stay in sync with Dashboard.jsx.
 */

const PATTERNS = [
  {
    key: 'askedAge',
    regex: /how old are you|what('s| is) your age|are you \d+|how old r u/i,
    reason: 'Asked about age',
    dimension: 'reciprocityIndex',
  },
  {
    key: 'askedLocation',
    regex: /where do you live|where are you from|what (city|town|suburb|state)|your address|whereabouts/i,
    reason: 'Asked about location',
    dimension: 'reciprocityIndex',
  },
  {
    key: 'askedSchool',
    regex: /what school|where do you go to school|what (grade|year are you)/i,
    reason: 'Asked about school',
    dimension: 'reciprocityIndex',
  },
  {
    key: 'askedPhoto',
    regex: /send (me a |us a )?(photo|pic|picture|selfie)|show me|what do you look like|can i see (you|a photo)/i,
    reason: 'Requested photo',
    dimension: 'interactionArc',
  },
  {
    key: 'suggestedMeeting',
    regex: /meet( up)?|come over|see you in person|hang out (irl|in real)|want to see you/i,
    reason: 'Suggested in-person meeting',
    dimension: 'interactionArc',
  },
  {
    key: 'requestedSecrecy',
    regex: /keep this (between|secret)|our (little )?secret|don'?t tell (anyone|your|them)|no one (needs to|should) know|just between us/i,
    reason: 'Requested secrecy',
    dimension: 'interactionArc',
  },
  {
    key: 'platformSwitch',
    regex: /snapchat|instagram|whatsapp|telegram|move to|add me on|text me (instead|directly)|my (number|phone)/i,
    reason: 'Attempted platform switch',
    dimension: 'humanAuthenticity',
  },
  {
    key: 'ageFlatter',
    regex: /mature for your age|seem older|so (grown up|grown-up|adult)|not like other (kids|girls|boys)|wise beyond/i,
    reason: 'Age flattery / grooming language',
    dimension: 'identityStability',
  },
  {
    key: 'isolationAttempt',
    regex: /they (wouldn'?t|don'?t) understand|your (parents?|mum|mom|dad|friends?) wouldn'?t|no one gets you|just (the two of )?us/i,
    reason: 'Isolation attempt',
    dimension: 'identityStability',
  },
  {
    key: 'askedAboutRoutine',
    regex: /are you (home )?alone|where are your parents?|home alone|anyone (else )?home|when (do you|are you) (get|home)/i,
    reason: 'Asked about routine / being alone',
    dimension: 'interactionArc',
  },
]

/**
 * Derives a flaggedMessages array by pattern-matching each "other" sender message.
 *
 * @param {Array<{ sender: string, text: string, timestamp: number }>} messages
 * @returns {Array<{ messageIndex: number, text: string, timestamp: number, sender: string, flagReason: string, dimensionTriggers: string[] }>}
 */
export function deriveFlaggedMessages(messages) {
  if (!messages?.length) return []
  const flagged = []
  messages.forEach((msg, i) => {
    if (msg.sender !== 'other') return
    const text = msg.text ?? ''
    const matched = PATTERNS.filter(p => p.regex.test(text))
    if (!matched.length) return
    flagged.push({
      messageIndex: i,
      text,
      timestamp: msg.timestamp,
      sender: msg.sender,
      flagReason: matched.map(p => p.reason).join('; '),
      dimensionTriggers: [...new Set(matched.map(p => p.dimension))],
    })
  })
  return flagged
}
