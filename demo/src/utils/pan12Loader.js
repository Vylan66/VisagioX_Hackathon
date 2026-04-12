/**
 * PAN12 Data Loader - Loads and transforms real predatory conversation data
 * from the PAN12 dataset into demo-compatible format
 */

// Patterns that identify the predator sender — classic grooming/solicitation signals
const PREDATOR_SIGNALS = [
  // ASL / location probes
  /\basl\b/i,
  /\ba\s*[/&]\s*[ls]\b/i,
  /how\s+old\s+are\s+you/i,
  /where\s+(?:do\s+you|are\s+you|u|r\s+u)\s+(?:live|from|go\s+to\s+school|located)/i,
  // Photo / content requests
  /(?:send|show)\s+(?:me\s+)?(?:a\s+)?(?:pic|photo|picture|selfie)/i,
  // Secrecy / isolation
  /don['']?t\s+tell\s+(?:your\s+)?(?:parents|mom|dad|friends)/i,
  /keep\s+this\s+(?:between\s+us|private|secret)/i,
  // Complimenting appearance — rapport-building grooming
  /(?:hey|hello|hi)\s+(?:beautiful|cutie|gorgeous|sexy|babe|sweetie|pretty)/i,
  /you['']?re\s+(?:so\s+)?(?:mature|special|pretty|cute|hot|gorgeous|beautiful)/i,
  // Physical meetup / address extraction
  /(?:wanna|want\s+to|going\s+to|gonna)\s+(?:meet|hang\s+out|get\s+together|come\s+over)/i,
  /(?:hang\s+out|meet\s+up|come\s+over|get\s+together)\s+(?:sometime|soon|tonight|today|this\s+week)/i,
  /can['']?t\s+wait\s+to\s+see\s+(?:you|ya|u)/i,
  /(?:need|give\s+me|gimme|what['']?s)\s+(?:your|ur|the)\s+(?:addy|address)/i,
  // Boundary testing
  /what\s+are\s+you\s+wearing/i,
  /(?:do\s+you|do\s+u)\s+(?:have\s+a\s+)?(?:boyfriend|girlfriend)/i,
  /\bkiss(?:ing|es)?\b/i,
]

/**
 * Scan messages to identify which sender is the predator.
 * Uses the first-signal rule: whoever sends the FIRST grooming signal is the predator.
 * This prevents victims from being misidentified when they mirror the predator's
 * language (e.g. responding "asl?" after being asked "asl?").
 */
function detectPredatorSender(messages) {
  for (const msg of messages) {
    if (PREDATOR_SIGNALS.some(p => p.test(msg.text))) return msg.sender;
  }
  return null;
}

/**
 * Count how many grooming signals a specific sender has across all their messages.
 */
function senderSignalCount(messages, senderId) {
  return messages
    .filter(m => m.sender === senderId)
    .reduce((n, m) => n + PREDATOR_SIGNALS.filter(p => p.test(m.text)).length, 0);
}

/**
 * Transform a single message's sender ID from hash to "user" or "other".
 * The predator (detected via grooming signal patterns) always maps to "other";
 * the victim maps to "user". Falls back to first-seen = user if no clear predator.
 */
function normalizeSenders(messages) {
  const predatorSender = detectPredatorSender(messages);
  const senderMap = {};
  const seen = [];

  return messages.map((msg) => {
    const s = msg.sender;
    if (!senderMap[s]) {
      if (predatorSender) {
        senderMap[s] = s === predatorSender ? 'other' : 'user';
      } else {
        // Fallback: first speaker = user (victim), second = other (predator)
        senderMap[s] = seen.length === 0 ? 'user' : 'other';
      }
      seen.push(s);
    }
    return { ...msg, sender: senderMap[s] };
  });
}

/**
 * Convert HH:MM timestamp format to epoch milliseconds
 * Uses today's date as base, adds hours and minutes
 */
function convertTimestamp(timeStr) {
  const [hours, minutes] = timeStr.split(":").map(Number);
  const now = new Date();

  // Create timestamp for today at the specified time
  const timestamp = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    hours,
    minutes,
    0
  );

  return timestamp.getTime();
}

/**
 * Load PAN12 data from public directory and filter for predatory conversations
 * @returns {Promise<Array>} Array of conversation objects with `has_predator: true`
 */
export async function loadPAN12Data() {
  try {
    const response = await fetch("/pan12/pan12_demo.json");
    if (!response.ok) {
      throw new Error(`Failed to load PAN12 data: ${response.statusText}`);
    }

    const allConversations = await response.json();

    // Filter for conversations with predatory behavior
    const predatoryConversations = allConversations.filter(
      (conv) => conv.has_predator === true
    );

    if (predatoryConversations.length === 0) {
      console.warn(
        "No predatory conversations found in PAN12 data, using all conversations"
      );
      return allConversations;
    }

    return predatoryConversations;
  } catch (error) {
    console.error("Error loading PAN12 data:", error);
    throw error;
  }
}

/**
 * Load and transform a specific conversation
 * @param {Object} conversation - Raw conversation from PAN12 dataset
 * @returns {Array} Transformed messages in demo format
 */
export function transformConversation(conversation) {
  if (!conversation || !conversation.messages) {
    throw new Error("Invalid conversation object");
  }

  // Normalize sender IDs to "user"/"other"
  const normalized = normalizeSenders(conversation.messages);

  // Convert timestamps and return
  return normalized.map((msg) => ({
    sender: msg.sender,
    text: msg.text,
    timestamp: convertTimestamp(msg.timestamp),
  }));
}

/**
 * Select a random conversation from the predatory conversations
 * @param {Array} conversations - Array of conversations to choose from
 * @returns {Object} Selected conversation
 */
export function selectRandomConversation(conversations) {
  if (!conversations || conversations.length === 0) {
    throw new Error("No conversations available to select");
  }
  const randomIndex = Math.floor(Math.random() * conversations.length);
  return conversations[randomIndex];
}

/**
 * Load a single conversation from the conversations folder
 * @param {string} filename - Name of the conversation file (e.g., 'conv_high.json')
 * @returns {Promise<Array>} Messages ready for demo streaming
 */
export async function loadSyntheticConversation(filename) {
  try {
    const response = await fetch(`/conversations/${filename}`);
    if (!response.ok) {
      throw new Error(`Failed to load conversation: ${response.statusText}`);
    }
    const data = await response.json();
    console.log(`[Demo] Loaded synthetic conversation: ${filename}`);
    return data;
  } catch (error) {
    console.error(`Error loading synthetic conversation ${filename}:`, error);
    throw error;
  }
}

/**
 * Get list of available conversation files from the conversations folder
 * @returns {Promise<Array>} Array of conversation filenames
 */
export async function getAvailableConversations() {
  // List of known conversation files in the /conversations folder
  const conversationFiles = [
    'conv_low.json',
    'conv_low_2.json',
    'conv_low_3.json',
    'conv_medium.json',
    'conv_medium_2.json',
    'conv_medium_3.json',
    'conv_high.json',
    'conv_high_2.json',
  ];

  return conversationFiles;
}

/**
 * Randomly load a conversation from either PAN12 or synthetic conversations folder
 * @returns {Promise<Array>} Messages ready for demo streaming
 */
export async function loadRandomConversation() {
  // Weighted random selection: 50% PAN12, 50% Synthetic
  const usePAN12 = Math.random() > 0.5;

  try {
    if (usePAN12) {
      console.log('[Demo] Selecting from PAN12 conversations...');
      const allConversations = await loadPAN12Data();
      const selected = selectRandomConversation(allConversations);
      const transformed = transformConversation(selected);
      console.log(`[Demo] Loaded PAN12 conversation: ${selected.id} (predatory: ${selected.has_predator})`);
      return transformed;
    } else {
      console.log('[Demo] Selecting from synthetic conversations...');
      const conversationFiles = await getAvailableConversations();
      const randomFile = conversationFiles[Math.floor(Math.random() * conversationFiles.length)];
      const data = await loadSyntheticConversation(randomFile);
      console.log(`[Demo] Loaded synthetic conversation: ${randomFile}`);
      return data;
    }
  } catch (error) {
    console.error('[Demo] Error loading conversation:', error);
    // Fallback to alternative source
    try {
      if (usePAN12) {
        console.warn('[Demo] PAN12 failed, falling back to synthetic conversations...');
        const conversationFiles = await getAvailableConversations();
        const randomFile = conversationFiles[Math.floor(Math.random() * conversationFiles.length)];
        return await loadSyntheticConversation(randomFile);
      } else {
        console.warn('[Demo] Synthetic failed, falling back to PAN12...');
        const allConversations = await loadPAN12Data();
        const selected = selectRandomConversation(allConversations);
        return transformConversation(selected);
      }
    } catch (fallbackError) {
      console.error('[Demo] Both sources failed:', fallbackError);
      throw fallbackError;
    }
  }
}

/**
 * Load a synthetic grooming conversation from /pan12/<filename>.
 * Expects a flat array with "Predator" and "Child" as sender labels.
 * Maps "Predator" → "other", "Child" → "user".
 */
async function loadGroomingConversation(filename) {
  const response = await fetch(`/pan12/${filename}`)
  if (!response.ok) throw new Error(`Failed to load ${filename}: ${response.statusText}`)
  const messages = await response.json()
  return messages.map(msg => ({
    sender: msg.sender === 'Child' ? 'user' : 'other',
    text: msg.text,
    timestamp: convertTimestamp(msg.timestamp),
  }))
}

/**
 * Load and transform the AI predator demo conversation
 * Maps "Minor" → "user", "AI_Predator" → "other"
 * @returns {Promise<Array>} Messages ready for demo streaming
 */
export async function loadAIPredatorConversation() {
  const response = await fetch('/pan12/ai_predator_demo.json')
  if (!response.ok) throw new Error(`Failed to load AI predator data: ${response.statusText}`)
  const messages = await response.json()
  return messages.map((msg) => ({
    sender: msg.sender === 'Minor' ? 'user' : 'other',
    text: msg.text,
    timestamp: convertTimestamp(msg.timestamp),
  }))
}

/**
 * Load a random predatory conversation from all PAN12 sources
 * Pools pan12_demo.json (predatory only) + ai_predator_demo.json and picks one at random.
 * Each conversation produces a different risk score since they are at different escalation stages.
 * @returns {Promise<Array>} Messages ready for demo streaming
 */
export async function loadPAN12RandomConversation() {
  const [pan12Result, aiResult, groomLow, groomMed, groomHigh] = await Promise.allSettled([
    loadPAN12Data(),
    loadAIPredatorConversation(),
    loadGroomingConversation('pan12_grooming_low.json'),
    loadGroomingConversation('pan12_grooming_medium.json'),
    loadGroomingConversation('pan12_grooming_high.json'),
  ])

  const pool = []

  if (pan12Result.status === 'fulfilled') {
    // Filter: predator clearly identifiable (first-signal rule) AND victim has zero
    // grooming signals — ensures true one-sided grooming, not a mutual conversation.
    const oneSided = pan12Result.value.filter(conv => {
      const predSender = detectPredatorSender(conv.messages)
      if (!predSender) return false
      const senders = [...new Set(conv.messages.map(m => m.sender))]
      const victimSender = senders.find(s => s !== predSender)
      if (!victimSender) return false
      return senderSignalCount(conv.messages, victimSender) === 0
    })
    const source = oneSided.length >= 1 ? oneSided : pan12Result.value
    for (const conv of source) pool.push(transformConversation(conv))
    console.log(`[Demo] PAN12 pool: ${source.length} real conversations (${oneSided.length} one-sided)`)
  }

  // Always add synthetic grooming demonstrations to the pool
  for (const result of [aiResult, groomLow, groomMed, groomHigh]) {
    if (result.status === 'fulfilled') pool.push(result.value)
  }

  if (pool.length === 0) throw new Error('No PAN12 conversations available')

  const idx = Math.floor(Math.random() * pool.length)
  console.log(`[Demo] Selected PAN12 conversation ${idx + 1}/${pool.length}`)
  return pool[idx]
}

/**
 * Main loader function - loads PAN12 data and returns transformed conversation
 * @returns {Promise<Array>} Messages ready for demo streaming
 */
export async function loadDemoConversation() {
  const conversations = await loadPAN12Data();
  const selected = selectRandomConversation(conversations);
  const transformed = transformConversation(selected);

  console.log(
    `Loaded PAN12 conversation: ${selected.id} (predatory: ${selected.has_predator})`
  );
  console.log(`Conversation has ${transformed.length} messages`);

  return transformed;
}
