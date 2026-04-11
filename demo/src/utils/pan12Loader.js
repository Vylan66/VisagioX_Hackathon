/**
 * PAN12 Data Loader - Loads and transforms real predatory conversation data
 * from the PAN12 dataset into demo-compatible format
 */

/**
 * Transform a single message's sender ID from hash to "user" or "other"
 * Tracks unique senders to maintain consistent assignment
 */
function normalizeSenders(messages) {
  const senderMap = {};
  let userSender = null;
  let otherSender = null;

  return messages.map((msg) => {
    const sender = msg.sender;

    // First sender becomes "user", second becomes "other"
    if (!senderMap[sender]) {
      if (userSender === null) {
        userSender = sender;
        senderMap[sender] = "user";
      } else if (otherSender === null) {
        otherSender = sender;
        senderMap[sender] = "other";
      }
    }

    return {
      ...msg,
      sender: senderMap[sender],
    };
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
