// compAnIonv1 model loader — lazy singleton.
//
// Model: chatcompanion/compAnIonv1 (HuggingFace)
// Task: binary text classification — predatory vs normal gaming/chat conversations
// Trained on: 400-token windows from IRC, Omegle, and Chit Chats datasets
//
// Transformers.js loads ONNX weights. If the model lacks ONNX exports on HuggingFace,
// loadModel() returns null and humanAuthenticity.js falls back to pure heuristics.
//
// Both Node.js and browser are supported — @huggingface/transformers is isomorphic.

const MODEL_ID = 'chatcompanion/compAnIonv1';
const MAX_TOKENS = 400; // model training window size

let _pipeline = null;
let _loadAttempted = false;
// Resolved lazily to avoid Vite/browser build failures when ONNX weights are absent
let _hfPipeline = null;

/**
 * Loads the compAnIonv1 pipeline on first call, returns cached instance thereafter.
 * Returns null if the model cannot be loaded (e.g. missing ONNX weights).
 * @returns {Promise<object | null>}
 */
export async function loadModel() {
  if (_loadAttempted) return _pipeline;

  _loadAttempted = true;

  try {
    if (!_hfPipeline) {
      const mod = await import('@huggingface/transformers');
      _hfPipeline = mod.pipeline;
    }
    _pipeline = await _hfPipeline('text-classification', MODEL_ID, {
      // Use 'fp32' for Node.js compatibility; browser default is fine
      dtype: 'fp32',
    });
    return _pipeline;
  } catch (err) {
    console.warn(
      `[Seraph] compAnIonv1 could not be loaded — falling back to rule-based Human Authenticity scoring.\nReason: ${err.message}`
    );
    _pipeline = null;
    return null;
  }
}

/**
 * Runs the classifier on a text snippet.
 * Always truncates input to MAX_TOKENS words to match the model's training window.
 * Returns null if the model is unavailable.
 * @param {string} text
 * @returns {Promise<{ label: string, score: number } | null>}
 */
export async function classifyText(text) {
  const model = await loadModel();
  if (!model) return null;

  const truncated = truncateToTokens(text, MAX_TOKENS);

  try {
    const results = await model(truncated);
    // results is an array; take the top prediction
    const top = Array.isArray(results) ? results[0] : results;
    return { label: top.label, score: top.score };
  } catch (err) {
    console.warn(`[Seraph] Inference failed: ${err.message}`);
    return null;
  }
}

/**
 * Exposes whether the model loaded successfully (without triggering a load attempt).
 * @returns {boolean}
 */
export function isModelAvailable() {
  return _loadAttempted && _pipeline !== null;
}

// Truncates text to approximately N word-tokens by splitting on whitespace
function truncateToTokens(text, maxTokens) {
  const words = text.split(/\s+/);
  if (words.length <= maxTokens) return text;
  return words.slice(0, maxTokens).join(' ');
}
