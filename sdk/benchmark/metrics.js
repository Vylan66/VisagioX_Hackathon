// Binary classification metrics.
// Pure functions — no side effects, no I/O.

/**
 * Computes accuracy, precision, recall, and F1 from binary classification results.
 * @param {Array<{ predicted: boolean, actual: boolean }>} results
 * @returns {{ accuracy: number, precision: number, recall: number, f1: number, confusionMatrix: object }}
 */
export function computeMetrics(results) {
  let tp = 0, fp = 0, tn = 0, fn = 0;

  for (const { predicted, actual } of results) {
    if (predicted && actual) tp++;
    else if (predicted && !actual) fp++;
    else if (!predicted && !actual) tn++;
    else fn++;
  }

  const accuracy = (tp + tn) / results.length;
  const precision = tp + fp > 0 ? tp / (tp + fp) : 0;
  const recall = tp + fn > 0 ? tp / (tp + fn) : 0;
  const f1 = precision + recall > 0
    ? (2 * precision * recall) / (precision + recall)
    : 0;

  return {
    accuracy: round(accuracy),
    precision: round(precision),
    recall: round(recall),
    f1: round(f1),
    confusionMatrix: { tp, fp, tn, fn },
  };
}

/**
 * Formats a metrics object as a human-readable table string.
 * @param {{ accuracy, precision, recall, f1, confusionMatrix }} metrics
 * @param {object} [opts]
 * @param {number} [opts.targetF1=0.96]
 * @param {number} [opts.targetAccuracy=0.99]
 * @returns {string}
 */
export function formatMetrics(metrics, opts = {}) {
  const targetF1 = opts.targetF1 ?? 0.96;
  const targetAccuracy = opts.targetAccuracy ?? 0.99;
  const { accuracy, precision, recall, f1, confusionMatrix: cm } = metrics;

  const pct = v => `${(v * 100).toFixed(2)}%`;
  const gap = (v, target) => {
    const diff = v - target;
    return diff >= 0 ? `+${pct(diff)}` : pct(diff);
  };

  return [
    '┌─────────────────────────────────────────────┐',
    '│            SERAPH BENCHMARK RESULTS         │',
    '├──────────────┬────────────┬─────────────────┤',
    '│ Metric       │   Result   │  vs. Target     │',
    '├──────────────┼────────────┼─────────────────┤',
    `│ Accuracy     │  ${pct(accuracy).padEnd(8)} │  ${gap(accuracy, targetAccuracy).padEnd(13)} │`,
    `│ Precision    │  ${pct(precision).padEnd(8)} │  —            │`,
    `│ Recall       │  ${pct(recall).padEnd(8)} │  —            │`,
    `│ F1 Score     │  ${pct(f1).padEnd(8)} │  ${gap(f1, targetF1).padEnd(13)} │`,
    '├──────────────┴────────────┴─────────────────┤',
    '│ Confusion Matrix                            │',
    `│   TP: ${String(cm.tp).padEnd(8)} FP: ${String(cm.fp).padEnd(18)}│`,
    `│   FN: ${String(cm.fn).padEnd(8)} TN: ${String(cm.tn).padEnd(18)}│`,
    '│                                             │',
    `│ Targets: F1 ≥ ${pct(targetF1)}, Acc ≥ ${pct(targetAccuracy).padEnd(10)}│`,
    '│ (State of the art: RoBERTa-based classifier)│',
    '└─────────────────────────────────────────────┘',
  ].join('\n');
}

function round(v, decimals = 4) {
  return Math.round(v * 10 ** decimals) / 10 ** decimals;
}
