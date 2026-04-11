#!/usr/bin/env node
// Benchmark runner — loads PAN12, runs Seraph on each conversation, reports metrics.
//
// Usage:
//   node benchmark/runner.js [data-dir] [sample-size]
//
// data-dir defaults to ../data/pan12 (relative to sdk/)
// sample-size defaults to 2000 (stratified random sample)
//
// To run the full dataset (slow, ~155k conversations):
//   node benchmark/runner.js ../data/pan12 0

import { fileURLToPath } from 'url';
import { dirname, join, resolve } from 'path';
import { Seraph } from '../index.js';
import { loadPAN12Sample, loadPAN12, conversationToMessageArray } from './dataLoader.js';
import { computeMetrics, formatMetrics } from './metrics.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

async function main() {
  const args = process.argv.slice(2);
  const dataDir = resolve(args[0] ?? join(__dirname, '../../data/pan12'));
  const sampleSize = args[1] !== undefined ? parseInt(args[1], 10) : 2000;

  console.log(`\n[Seraph Benchmark]`);
  console.log(`  Dataset: ${dataDir}`);
  console.log(`  Sample:  ${sampleSize === 0 ? 'full dataset' : sampleSize} conversations\n`);

  // Load dataset
  let conversations, stats;
  try {
    if (sampleSize === 0) {
      ({ conversations, stats } = loadPAN12(dataDir));
    } else {
      ({ conversations, stats } = loadPAN12Sample(dataDir, sampleSize));
    }
  } catch (err) {
    console.error(`Failed to load dataset: ${err.message}`);
    console.error('\nExpected directory structure:');
    console.error('  data/pan12/');
    console.error('    ├── *.xml   (conversation corpus)');
    console.error('    └── *.txt   (predator ID list)');
    console.error('\nDownload from: https://zenodo.org/records/3713280');
    process.exit(1);
  }

  console.log(`  Loaded: ${stats.total} conversations`);
  console.log(`    Predatory: ${stats.predatory} (${(stats.predatoryRatio * 100).toFixed(1)}%)`);
  console.log(`    Normal:    ${stats.normal}`);
  if (stats.sampledFrom) {
    console.log(`    Sampled from: ${stats.sampledFrom} total\n`);
  }

  // Run SDK on each conversation
  const results = [];
  let processed = 0;
  const progressInterval = Math.max(1, Math.floor(conversations.length / 20));

  console.log('Running analysis...');

  for (const conv of conversations) {
    const messages = conversationToMessageArray(conv);

    // Feed conversation message-by-message (as the demo would), take final result
    let result;
    for (let i = 1; i <= messages.length; i++) {
      result = await Seraph.analyse(messages.slice(0, i));
      // Short-circuit: if tier-0 fires, no need to continue feeding
      if (result.tier0Triggered) break;
    }

    results.push({
      predicted: result.thresholdCrossed || result.tier0Triggered,
      actual: conv.isPredatory,
    });

    processed++;
    if (processed % progressInterval === 0) {
      const pct = ((processed / conversations.length) * 100).toFixed(0);
      process.stdout.write(`\r  Progress: ${pct}% (${processed}/${conversations.length})`);
    }
  }

  process.stdout.write('\r  Progress: 100%                                \n\n');

  // Compute and display metrics
  const metrics = computeMetrics(results);
  console.log(formatMetrics(metrics));

  // Exit with non-zero if well below targets (useful for CI)
  if (metrics.f1 < 0.70 || metrics.accuracy < 0.70) {
    console.error('\nWARNING: metrics significantly below target. Review dimension weights in core/config.js.');
    process.exit(1);
  }
}

main().catch(err => {
  console.error('Benchmark failed:', err);
  process.exit(1);
});
