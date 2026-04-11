# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Seraph** — a real-time online grooming detection SDK and demo app built for the VisagioX Hackathon. It analyses chat conversation history and returns a risk score with per-dimension breakdown.

## Repository Structure

```
sdk/          — seraph-sdk (Node.js ESM, no bundler needed)
demo/         — React + Vite + Tailwind UI (consumes sdk/ directly)
data/         — PAN12 benchmark dataset (not committed) and test fixtures
```

## Commands

### SDK
```bash
cd sdk
npm install
npm run benchmark              # Run against PAN12 dataset (default: 2000 sample)
node benchmark/runner.js ../data/pan12 0   # Full dataset (~155k conversations)
```

### Demo
```bash
cd demo
npm install
npm run dev      # Start Vite dev server
npm run build
npm run preview
```

The demo's `vite.config.js` sets `publicDir: '../data'` so PAN12 fixtures and test data are served as static assets.

## SDK Architecture

The analysis pipeline in `sdk/core/analyser.js` orchestrates these steps on every `Seraph.analyse(conversationHistory)` call:

1. **Tier-0** (`triggers/tier0.js`) — synchronous regex check for high-specificity phrases (NCMEC/Thorn-sourced). Instantly triggers if matched; `tier0Triggered: true` spikes `riskScore` to a floor of 60.

2. **Contextual calibration** (`calibration/contextualCalibration.js`) — raises the detection threshold (up to +20 pts) when shared-context signals are present (mutual ages, mutual friends, shared school) to reduce false positives in peer conversations.

3. **Sliding window** (`core/slidingWindow.js`) — splits history into overlapping windows. Requires **2 consecutive flagged windows** before `thresholdCrossed` is set (single-window false-positive protection).

4. **Four dimensions** scored in parallel on the full history:
   - `interactionArc` (weight 0.35) — Thorn's 4-stage grooming model: trust building → isolation → boundary testing → desensitisation/escalation. Rule-based regex per stage.
   - `humanAuthenticity` (weight 0.25) — bot-likelihood via heuristics (TTR, sentence-length variance, filler phrases, self-corrections) **plus** optional ML via `chatcompanion/compAnIonv1` (HuggingFace ONNX). Falls back gracefully to heuristics if model unavailable.
   - `reciprocityIndex` (weight 0.25) — PII asymmetry: one party sharing disproportionate personal information.
   - `identityStability` (weight 0.15) — persona contradiction detection.

5. **Aggregation** (`core/aggregator.js`) — weighted sum of dimension scores → `riskScore` (0–100). `thresholdCrossed` is true when: tier-0 fired **or** (consecutive window warning **and** score ≥ calibrated threshold, default 55).

### Key configuration

All tunable constants are in `sdk/core/config.js`: dimension weights, `RISK_THRESHOLD`, `TIER0_FLOOR`, window sizes, calibration boosts, `TIER0_PHRASES`, and `FILLER_PHRASES`.

### Input format

```js
conversationHistory: Array<{ sender: 'user' | 'other', text: string, timestamp: number }>
```

Only `'other'` messages are scored for most dimensions — `'user'` messages are used for reciprocity/calibration signals only.

### ML model

`sdk/models/companionLoader.js` — lazy singleton that loads `chatcompanion/compAnIonv1` via `@huggingface/transformers` (isomorphic, works in both Node and browser). If ONNX weights are unavailable on HuggingFace the SDK logs a warning and continues with pure heuristics.

## Benchmark

The benchmark (`sdk/benchmark/`) loads PAN12 XML corpus, runs `Seraph.analyse()` message-by-message per conversation (short-circuiting on tier-0), and reports precision/recall/F1/accuracy. Exits non-zero if F1 or accuracy < 0.70. Tune weights in `core/config.js` based on results.

PAN12 dataset download: https://zenodo.org/records/3713280 — place in `data/pan12/` (XML + predator ID `.txt` files).
