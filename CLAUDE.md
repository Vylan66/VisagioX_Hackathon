# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Seraph — a grooming detection SDK integrated into a purpose-built demo chat platform for a child safety hackathon.

This repository contains two components:
1. **Evidence report generation system** — derives and exports a structured evidence report from a `ReportPayload`
2. **Moderator and investigator platform view** — professional case management UI at `/moderator-view`

## Do NOT touch

- `/sdk/` — the detection engine is built separately. Do not modify any file under sdk/.

## Repository Structure

```
sdk/                     — Seraph SDK (DO NOT TOUCH)
demo/
  src/
    styles/tokens.css    — Design tokens. Two palettes: .seraph-minor and .seraph-moderator
    report/
      payload.js         — ReportPayload JSDoc contract and createEmptyPayload()
      metadata.js        — deriveReportMetadata(), formatTimestamp(), formatTime(), dimensionTier()
      narrative.js       — generateNarrativeSummary() — 3+ template variants per risk level
      dimensions.js      — getDimensionExplanation() — 12 templates (4 dims × 3 tiers)
      actions.js         — generateRecommendedActions()
      pdf.js             — generateAndDownloadPDF() via jsPDF CDN
      plaintext.js       — generatePlainText() — === section dividers
      counsellor.js      — generateCounsellorExport() — Kids Helpline one-pager
      index.js           — generateReport(payload) — main entry, re-exports utilities
    data/
      synthetic.js       — 5 pre-populated synthetic demo reports (SYNTHETIC_REPORTS array)
    ui/
      svg-timeline.js    — buildRiskTimeline() — pure SVG, no external chart lib
      minor-review.js    — MinorReviewOverlay class
  minor-review.html      — Demo launcher for the minor-facing overlay
  moderator-view.html    — Moderator/investigator platform (standalone page)
  package.json           — ESM project, "type": "module"
  vite.config.js         — Multi-page Vite config
data/                    — PAN12 benchmark dataset (not committed) and test fixtures
```

## Commands

### Demo
```bash
cd demo
npm install
npm run dev       # dev server
npm run build     # production build
npm run preview   # preview build
```

Pages served at:
- `/minor-review.html` — minor-facing overlay demo
- `/moderator-view.html` — moderator platform

### SDK benchmark
```bash
cd sdk
npm install
npm run benchmark                          # 2000 conversation sample
node benchmark/runner.js ../data/pan12 0   # full dataset (~155k conversations)
```

## Critical constraints

- **No API calls** — no Anthropic API, no LLM calls, no external data requests
- **ESM throughout** — no CommonJS require(), match the SDK's "type": "module"
- **jsPDF from CDN** — `https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js`
  - Exposes `window.jspdf.jsPDF` when loaded via script tag
- **No external charting libraries** — SVG or canvas only
- **No real personal data** — all synthetic data files must start with the comment header
- **Design tokens** — all colours and spacing from `/src/styles/tokens.css`. Never hardcode.

## SDK Architecture (reference only)

The analysis pipeline in `sdk/core/analyser.js` runs on every `Seraph.analyse(conversationHistory)` call:

1. **Tier-0** (`triggers/tier0.js`) — synchronous regex check for high-specificity phrases (NCMEC/Thorn-sourced). Instantly triggers; spikes `riskScore` floor to 60.
2. **Contextual calibration** (`calibration/contextualCalibration.js`) — raises threshold up to +20 pts for peer-conversation signals (mutual ages, shared school, mutual friends).
3. **Sliding window** (`core/slidingWindow.js`) — requires 2 consecutive flagged windows before `thresholdCrossed` is set.
4. **Four dimensions** scored in parallel: `interactionArc` (0.35), `humanAuthenticity` (0.25), `reciprocityIndex` (0.25), `identityStability` (0.15).
5. **Aggregation** (`core/aggregator.js`) — weighted sum → `riskScore` (0–100).

Input format: `Array<{ sender: 'user' | 'other', text: string, timestamp: number }>`

## ReportPayload contract

The `ReportPayload` type is defined with full JSDoc in `src/report/payload.js`.
The chat platform passes this to the report system when the user clicks "Report".
Do not duplicate state or create a parallel scoring system.

## Risk level thresholds

- `>= 60` → HIGH (tier-0 triggers always force HIGH regardless of numeric score)
- `> 55 and < 60` → MEDIUM
- `<= 55` → LOW
- `tier0Triggered = true` → always HIGH

## Key URLs (embedded in generated reports)

- ACCCE: https://www.accce.gov.au/report
- eSafety Commissioner: https://www.esafety.gov.au/report
- Kids Helpline webchat: https://kidshelpline.com.au/get-help/webchat-counselling
- Kids Helpline phone: 1800 55 1800
- Emergency: 000
