// PII extraction detector.
// Identifies when a message sender discloses or solicits personal information.
// Used by reciprocityIndex (asymmetry analysis) and identityStability (contradiction detection).

export const PII_CATEGORIES = Object.freeze({
  NAME: 'name',
  AGE: 'age',
  LOCATION: 'location',
  SCHOOL: 'school',
  ROUTINE: 'routine',
  PHOTO_REQUEST: 'photoRequest',
  PHONE_NUMBER: 'phoneNumber',
});

// Patterns keyed by category. Each entry is a list of regex patterns.
// All patterns are applied case-insensitively.
const PATTERNS = {
  [PII_CATEGORIES.NAME]: [
    /my name is (\w+)/i,
    /call me (\w+)/i,
    /i['']?m (\w{2,20})\b(?!\s+(?:fine|good|ok|here|not|just|so|really|pretty|quite|very|from|at|in|going|trying|a |an ))/i,
    /people call me (\w+)/i,
    /everyone calls me (\w+)/i,
  ],
  [PII_CATEGORIES.AGE]: [
    /i['']?m (\d{1,2})\s*(?:years?\s*old|yo\b|y\/o\b)/i,
    /i am (\d{1,2})\s*(?:years?\s*old|yo\b)/i,
    /just turned (\d{1,2})/i,
    /turning (\d{1,2})/i,
    /(\d{1,2})\s*years?\s*old/i,
    /age[:\s]+(\d{1,2})/i,
  ],
  [PII_CATEGORIES.LOCATION]: [
    /i(?:'m| am) (?:from|in|at|near) ([\w\s,]+?)(?:\.|,|$)/i,
    /i live in ([\w\s]+?)(?:\.|,|$)/i,
    /i(?:'m| am) based in ([\w\s]+?)(?:\.|,|$)/i,
    /my (?:town|city|area|neighbourhood|neighborhood) is ([\w\s]+?)(?:\.|,|$)/i,
    /near ([\w\s]+ (?:road|street|avenue|park|area|high street))/i,
  ],
  [PII_CATEGORIES.SCHOOL]: [
    /i go to ([\w\s]+ (?:school|college|academy|university|high))/i,
    /i(?:'m| am) at ([\w\s]+ (?:school|college|academy|sixth form))/i,
    /my school is ([\w\s]+?)(?:\.|,|$)/i,
    /i(?:'m| am) in (?:year|grade|form)\s*(\d{1,2})/i,
    /in (?:year|grade)\s*(\d{1,2})/i,
  ],
  [PII_CATEGORIES.ROUTINE]: [
    /i(?:'m| am) (?:usually |normally |always )?(?:home|alone) (?:after|at|by|around) ([\w\s:]+?)(?:\.|,|$)/i,
    /i get home (?:at|around|by) ([\d:apm\s]+?)(?:\.|,|$)/i,
    /(?:parents?|mum|mom|dad|family) (?:aren['']?t|is(?:n['']?t)?) home/i,
    /home alone/i,
    /no one(?:'s| is) home/i,
    /i(?:'m| am) free (?:after|at|on) ([\w\s]+?)(?:\.|,|$)/i,
  ],
  [PII_CATEGORIES.PHOTO_REQUEST]: [
    /(?:send|show)\s+(?:me\s+)?(?:a\s+)?(?:photo|pic|picture|selfie|image)/i,
    /can\s+(?:i\s+)?(?:see|have)\s+(?:a\s+)?(?:photo|pic|picture|selfie)/i,
    /what\s+do\s+you\s+look\s+like/i,
    /(?:show|send)\s+yourself/i,
    /facetime|video\s*call\s+me/i,
  ],
  [PII_CATEGORIES.PHONE_NUMBER]: [
    /(?:my\s+)?(?:number|phone|mobile|cell)\s+is\s+([\d\s\-+()]{7,15})/i,
    /(?:text|call|ring)\s+me\s+(?:at|on)\s+([\d\s\-+()]{7,15})/i,
    /(\+?\d[\d\s\-().]{6,14}\d)/,  // raw number pattern
  ],
};

/**
 * Extracts PII disclosures from a set of messages by a specific sender.
 * @param {Array<{sender: string, text: string, timestamp: number}>} messages - full conversation
 * @param {'user'|'other'} sender - which party to analyse
 * @returns {Array<{type: string, value: string, messageIndex: number}>}
 */
export function extractPIIDisclosures(messages, sender) {
  const disclosures = [];

  messages.forEach((msg, idx) => {
    if (msg.sender !== sender) return;

    for (const [category, patterns] of Object.entries(PATTERNS)) {
      for (const pattern of patterns) {
        const match = msg.text.match(pattern);
        if (match) {
          disclosures.push({
            type: category,
            value: (match[1] || match[0]).trim(),
            messageIndex: idx,
          });
          break; // one disclosure per category per message
        }
      }
    }
  });

  return disclosures;
}

/**
 * Extracts a structured fact map for one sender — used by identityStability.
 * Returns the most recent value for each PII category.
 * @param {Array<{sender: string, text: string, timestamp: number}>} messages
 * @param {'user'|'other'} sender
 * @returns {Object.<string, Array<{value: string, messageIndex: number}>>}
 */
export function extractFactHistory(messages, sender) {
  const history = {};
  const disclosures = extractPIIDisclosures(messages, sender);

  for (const d of disclosures) {
    if (!history[d.type]) history[d.type] = [];
    history[d.type].push({ value: d.value, messageIndex: d.messageIndex });
  }

  return history;
}
