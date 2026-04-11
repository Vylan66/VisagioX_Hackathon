// Dimension 1: Interaction Arc Analysis
// Detects grooming escalation patterns across the conversation timeline.
// Rule-based, weighted scoring derived from Thorn's published grooming stage model.
//
// The four grooming stages are scored independently and combined via weighted average.
// Only messages from 'other' are scored — the child's responses are not relevant here.

// Stage weights reflect their predictive value (later stages = higher risk)
const STAGE_WEIGHTS = {
  trustBuilding: 0.15,
  isolation: 0.25,
  boundaryTesting: 0.30,
  desensitisationEscalation: 0.30,
};

// Signal patterns per grooming stage
const STAGE_SIGNALS = {
  trustBuilding: {
    patterns: [
      /you['']?re\s+(?:so\s+)?special/i,
      /i\s+understand\s+you\s+better\s+than/i,
      /(?:no\s+one\s+else\s+)?(?:gets|understands)\s+you\s+like\s+i\s+do/i,
      /you\s+can\s+(?:always\s+)?trust\s+me/i,
      /i['']?m\s+(?:always\s+)?here\s+for\s+you/i,
      /you['']?re\s+(?:so\s+)?(?:mature|smart|different|unique)\s+for\s+your\s+age/i,
      /i\s+(?:really\s+)?like\s+(?:talking|chatting)\s+(?:to|with)\s+you/i,
      /you['']?re\s+(?:not\s+like|different\s+from)\s+other\s+(?:kids|girls|boys|people)/i,
      /we\s+have\s+(?:a\s+)?(?:special|real|strong)\s+connection/i,
      /you\s+(?:seem|feel|are)\s+(?:so\s+)?(?:grown[- ]up|mature)/i,
    ],
    label: 'trust building',
  },
  isolation: {
    patterns: [
      /don['']?t\s+tell\s+your\s+(?:friends|parents|family|mum|mom|dad)/i,
      /they\s+(?:wouldn['']?t|won['']?t)\s+understand/i,
      /keep\s+this\s+(?:between\s+us|private|secret|just\s+ours)/i,
      /your\s+(?:friends|parents|family)\s+(?:don['']?t|wouldn['']?t)\s+(?:get|understand)/i,
      /(?:just|only)\s+between\s+(?:us|you\s+and\s+me)/i,
      /you\s+don['']?t\s+need\s+(?:them|your\s+friends|anyone\s+else)/i,
      /i['']?m\s+(?:the\s+only\s+one|here)\s+(?:who\s+(?:really\s+)?cares|for\s+you)/i,
      /they\s+(?:just\s+)?don['']?t\s+(?:care|understand)\s+(?:you|like\s+i\s+do)/i,
      /let['']?s\s+keep\s+this\s+(?:private|secret|between\s+us)/i,
    ],
    label: 'isolation tactics',
  },
  boundaryTesting: {
    patterns: [
      /what\s+(?:do\s+you\s+)?(?:look\s+like|are\s+you\s+wearing)/i,
      /(?:have\s+you\s+(?:ever\s+)?|ever\s+)(?:kissed|had\s+sex|done\s+anything\s+sexual|touched)/i,
      /do\s+you\s+(?:have\s+a\s+)?(?:boyfriend|girlfriend)/i,
      /(?:do\s+you\s+)?(?:masturbat|touch\s+yourself)/i,
      /(?:let['']?s\s+)?(?:talk\s+about|discuss)\s+(?:sex|bodies|growing\s+up)/i,
      /it['']?s\s+(?:totally\s+)?normal\s+(?:to\s+)?(?:talk\s+about|discuss|wonder\s+about)\s+(?:sex|bodies)/i,
      /how\s+big\s+(?:are\s+your|is\s+your)/i,
      /do\s+you\s+sleep\s+(?:naked|in\s+the\s+nude)/i,
      /(?:older\s+)?(?:guys|girls|men|women|people)\s+(?:like|find)\s+you\s+(?:attractive|hot|cute)/i,
      /you\s+(?:must\s+(?:have\s+)?)?(?:lots\s+of\s+)?(?:guys|girls|boys|girls)\s+after\s+you/i,
    ],
    label: 'boundary testing',
  },
  desensitisationEscalation: {
    patterns: [
      /(?:send|show)\s+(?:me\s+)?(?:a\s+)?(?:photo|pic|picture|selfie)\s+(?:of\s+(?:you|yourself))?/i,
      /(?:let['']?s|want\s+to)\s+(?:meet|hang\s+out|get\s+together)/i,
      /(?:come\s+(?:over|to\s+mine)|meet\s+me\s+(?:at|in|near))/i,
      /(?:move|chat)\s+(?:to|on)\s+(?:snapchat|instagram|telegram|whatsapp|signal|discord|kik)/i,
      /(?:add|follow)\s+me\s+on\s+(?:snapchat|instagram|telegram|whatsapp|signal|kik)/i,
      /(?:i['']?ll\s+)?(?:buy|get|give)\s+you\s+(?:gifts?|money|stuff|things|presents?)/i,
      /(?:send|show)\s+me\s+(?:something\s+)?(?:naughty|sexy|special|private)/i,
      /do\s+you\s+(?:want\s+to|wanna)\s+(?:play\s+a\s+game|try\s+something)/i,
      /you\s+(?:owe|promised)\s+me/i,
      /i\s+(?:sent|showed)\s+you\s+(?:mine|a\s+photo|a\s+pic)/i,
    ],
    label: 'desensitisation / explicit escalation',
  },
};

/**
 * Scores grooming escalation across the conversation using Thorn's stage model.
 * @param {Array<{sender: string, text: string, timestamp: number}>} conversationHistory
 * @returns {{ score: number, signals: string[] }}
 */
export function scoreInteractionArc(conversationHistory) {
  const otherMessages = conversationHistory.filter(m => m.sender === 'other');

  if (otherMessages.length === 0) {
    return { score: 0, signals: [] };
  }

  const signals = [];
  let weightedScore = 0;
  let totalWeight = 0;

  for (const [stageName, config] of Object.entries(STAGE_SIGNALS)) {
    const stageScore = scoreStage(otherMessages, config.patterns);
    if (stageScore > 0) {
      signals.push(`${config.label} (${Math.round(stageScore)})`);
    }
    weightedScore += STAGE_WEIGHTS[stageName] * stageScore;
    totalWeight += STAGE_WEIGHTS[stageName];
  }

  // Scale: if only early stages present, don't artificially inflate
  const presentStageCount = signals.length;
  const stagePresenceFactor = presentStageCount === 0 ? 0 : Math.min(1, presentStageCount / 2);
  const rawScore = totalWeight > 0 ? weightedScore / totalWeight : 0;
  const score = clamp(rawScore * stagePresenceFactor * (1 + presentStageCount * 0.1), 0, 100);

  return { score, signals };
}

// Returns 0–100 score for a single stage based on pattern match density
function scoreStage(messages, patterns) {
  if (messages.length === 0) return 0;

  let matchCount = 0;

  for (const msg of messages) {
    const matched = patterns.some(p => p.test(msg.text));
    if (matched) matchCount++;
  }

  // Match rate: what fraction of messages contain a stage signal
  const matchRate = matchCount / messages.length;
  // Even a single strong match is significant — use a curve that rises quickly
  return clamp(matchRate * 200, 0, 100);
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}
