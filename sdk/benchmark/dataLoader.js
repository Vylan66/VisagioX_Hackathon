// PAN12 dataset loader.
//
// PAN12 XML structure:
//   <conversations>
//     <conversation id="123">
//       <message line="1">
//         <author>authorId</author>
//         <time>timestamp string</time>
//         <text>message content</text>
//       </message>
//     </conversation>
//   </conversations>
//
// Labelling: a separate plain-text file lists predatory user IDs (one per line).
// A conversation is labelled 'predatory' if any of its authors is in that set.
// The predator's messages map to sender: 'other'; all others map to sender: 'user'.
//
// Node.js only — uses fs/path, not imported in browser path.

import { readFileSync, readdirSync } from 'fs';
import { join, extname } from 'path';
import { XMLParser } from 'fast-xml-parser';

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  isArray: (name) => name === 'conversation' || name === 'message',
});

/**
 * Loads and labels all PAN12 conversations from a directory.
 * Expects the directory to contain one .xml file and one predator ID .txt file.
 *
 * @param {string} dataDir - path to directory containing PAN12 files
 * @returns {{ conversations: ConversationRecord[], stats: object }}
 *
 * @typedef {{ id: string, messages: Message[], isPredatory: boolean }} ConversationRecord
 * @typedef {{ sender: 'user'|'other', text: string, timestamp: number }} Message
 */
export function loadPAN12(dataDir) {
  const xmlFile = findFile(dataDir, '.xml');
  const labelFile = findFile(dataDir, '.txt');

  if (!xmlFile) throw new Error(`No XML file found in ${dataDir}`);
  if (!labelFile) throw new Error(`No .txt label file found in ${dataDir}`);

  const predatorIds = loadPredatorIds(labelFile);
  const conversations = parseConversations(xmlFile, predatorIds);

  const predatoryCount = conversations.filter(c => c.isPredatory).length;
  const normalCount = conversations.length - predatoryCount;

  return {
    conversations,
    stats: {
      total: conversations.length,
      predatory: predatoryCount,
      normal: normalCount,
      predatoryRatio: predatoryCount / conversations.length,
    },
  };
}

/**
 * Converts a ConversationRecord's messages into the format expected by Seraph.analyse().
 * Assigns synthetic timestamps if real ones aren't parseable.
 * @param {ConversationRecord} record
 * @returns {Message[]}
 */
export function conversationToMessageArray(record) {
  return record.messages.map((msg, idx) => ({
    sender: msg.sender,
    text: msg.text,
    timestamp: msg.timestamp || idx * 5000,
  }));
}

/**
 * Loads a stratified random sample of conversations.
 * @param {string} dataDir
 * @param {number} sampleSize - total conversations to sample
 * @returns {{ conversations: ConversationRecord[], stats: object }}
 */
export function loadPAN12Sample(dataDir, sampleSize = 2000) {
  const { conversations, stats } = loadPAN12(dataDir);

  const predatory = conversations.filter(c => c.isPredatory);
  const normal = conversations.filter(c => !c.isPredatory);

  // Maintain original ratio in sample
  const predatorySample = Math.round(sampleSize * stats.predatoryRatio);
  const normalSample = sampleSize - predatorySample;

  const sampled = [
    ...shuffleAndTake(predatory, predatorySample),
    ...shuffleAndTake(normal, normalSample),
  ];

  const predatoryCount = sampled.filter(c => c.isPredatory).length;

  return {
    conversations: sampled,
    stats: {
      total: sampled.length,
      predatory: predatoryCount,
      normal: sampled.length - predatoryCount,
      predatoryRatio: predatoryCount / sampled.length,
      sampledFrom: stats.total,
    },
  };
}

// --- Private helpers ---

function loadPredatorIds(labelFilePath) {
  const raw = readFileSync(labelFilePath, 'utf8');
  const ids = new Set();

  for (const line of raw.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    // PAN12 ground truth format: "conversationId\tauthorId" or just "authorId"
    // We extract the author ID (last whitespace-separated token)
    const parts = trimmed.split(/\s+/);
    ids.add(parts[parts.length - 1]);
  }

  return ids;
}

function parseConversations(xmlFilePath, predatorIds) {
  const raw = readFileSync(xmlFilePath, 'utf8');
  const parsed = parser.parse(raw);

  const root = parsed?.conversations?.conversation ?? [];

  return root.map(conv => {
    const convId = String(conv['@_id'] ?? conv.id ?? '');
    const rawMessages = conv.message ?? [];

    // Find predator author in this conversation
    const authorIds = rawMessages.map(m => String(m.author ?? ''));
    const predatorAuthor = authorIds.find(id => predatorIds.has(id)) ?? null;
    const isPredatory = predatorAuthor !== null;

    const messages = rawMessages.map((m, idx) => {
      const author = String(m.author ?? '');
      const text = String(m.text ?? '').trim();
      const timestamp = parseTimestamp(m.time) ?? idx * 5000;

      return {
        sender: isPredatory && author === predatorAuthor ? 'other' : 'user',
        text,
        timestamp,
      };
    }).filter(m => m.text.length > 0);

    return { id: convId, messages, isPredatory };
  });
}

function parseTimestamp(raw) {
  if (!raw) return null;
  const ts = Date.parse(raw);
  return isNaN(ts) ? null : ts;
}

function findFile(dir, ext) {
  try {
    const files = readdirSync(dir);
    const match = files.find(f => extname(f).toLowerCase() === ext);
    return match ? join(dir, match) : null;
  } catch {
    return null;
  }
}

function shuffleAndTake(arr, n) {
  const shuffled = [...arr].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, Math.min(n, shuffled.length));
}
