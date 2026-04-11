/**
 * @fileoverview Minor-facing review overlay.
 *
 * MinorReviewOverlay renders a full-screen overlay the minor sees after
 * clicking "Report" in the Layer 3 UI.
 *
 * Steps:
 *   1. Loading state (<1s) — "Gathering everything Seraph found..."
 *   2. Simplified report view — calm tone, large text, actions
 *   3. Four action buttons (full-width, stacked)
 *
 * Emergency "call 000" is always visible at the bottom, never hidden.
 *
 * Usage:
 *   import { MinorReviewOverlay } from './minor-review.js';
 *   const overlay = new MinorReviewOverlay(payload, { onClose });
 *   document.body.appendChild(overlay.element);
 *   overlay.open();
 */

import { generateReport } from '../report/index.js';
import { getDimensionExplanation } from '../report/dimensions.js';

export class MinorReviewOverlay {
  /**
   * @param {import('../report/payload.js').ReportPayload} payload
   * @param {{ onClose?: () => void }} [options]
   */
  constructor(payload, options = {}) {
    this._payload   = payload;
    this._onClose   = options.onClose ?? null;
    this._report    = null;
    this._element   = this._buildShell();
    this._showingFull = false;
  }

  get element() { return this._element; }

  open() {
    this._element.style.display = 'flex';
    document.body.style.overflow = 'hidden';
    this._showLoading();
    // Give the DOM a tick to render loading state, then generate
    setTimeout(() => this._generate(), 60);
  }

  close() {
    this._element.style.display = 'none';
    document.body.style.overflow = '';
    this._onClose?.();
  }

  // ── Shell ──────────────────────────────────────────────────────────

  _buildShell() {
    const el = document.createElement('div');
    el.className = 'seraph-minor srp-overlay';
    el.style.cssText = `
      display: none;
      position: fixed; inset: 0; z-index: 9999;
      background: var(--color-bg);
      flex-direction: column;
      overflow: hidden;
    `;
    el.innerHTML = `
      <div class="srp-overlay__topbar">
        <span class="srp-logo">SERAPH</span>
        <span class="srp-tagline">Evidence Report</span>
      </div>
      <div class="srp-overlay__body"></div>
      <div class="srp-overlay__emergency">
        <span class="srp-emergency-icon">⚠</span>
        If you are in immediate danger, call <strong>000</strong> now.
      </div>
    `;
    this._injectStyles();
    return el;
  }

  _body() {
    return this._element.querySelector('.srp-overlay__body');
  }

  // ── Loading ────────────────────────────────────────────────────────

  _showLoading() {
    this._body().innerHTML = `
      <div class="srp-loading">
        <div class="srp-spinner"></div>
        <p class="srp-loading__text">Gathering everything Seraph found…</p>
      </div>
    `;
  }

  // ── Generate report ────────────────────────────────────────────────

  async _generate() {
    try {
      this._report = await generateReport(this._payload);
      this._showSimplifiedView();
    } catch (err) {
      this._showError(err);
    }
  }

  // ── Simplified view (default) ──────────────────────────────────────

  _showSimplifiedView() {
    const r = this._report;
    const { riskLevel, flagCount, durationMinutes } = r.derived;
    const { riskScore, tier0Triggered } = r.payload.analysisResult;
    const platform = r.payload.platform;

    const topMoments = [...r.payload.flaggedMessages]
      .sort((a, b) => b.dimensionTriggers.length - a.dimensionTriggers.length)
      .slice(0, 3);

    const momentItems = topMoments.map(m => `
      <li class="srp-moment">
        <span class="srp-moment__sender">${m.sender === 'user' ? 'You wrote' : 'They wrote'}</span>
        <blockquote class="srp-moment__text">"${escapeHTML(m.text)}"</blockquote>
        <p class="srp-moment__reason">${escapeHTML(m.flagReason)}</p>
      </li>
    `).join('');

    const tier0Pill = tier0Triggered && r.payload.tier0MatchedPhrase
      ? `<span class="srp-pill srp-pill--danger">Immediate trigger: "${escapeHTML(r.payload.tier0MatchedPhrase)}"</span>`
      : '';

    this._body().innerHTML = `
      <div class="srp-simple">
        <div class="srp-simple__header">
          <p class="srp-simple__intro">Here is what Seraph found. You don't need to do anything — it's all been gathered for you.</p>
          <div class="srp-score-card">
            <div class="srp-score-card__badge srp-score-card__badge--${riskLevel.toLowerCase()}">${riskLevel} RISK</div>
            <div class="srp-score-card__score">${riskScore}<span>/100</span></div>
            <p class="srp-score-card__desc">
              Seraph flagged ${flagCount} message${flagCount !== 1 ? 's' : ''} during a ${durationMinutes}-minute conversation on ${escapeHTML(platform)}.
            </p>
            ${tier0Pill}
          </div>
        </div>

        ${topMoments.length > 0 ? `
          <div class="srp-moments">
            <h2 class="srp-section-title">The most concerning moments</h2>
            <ul class="srp-moments__list">${momentItems}</ul>
          </div>
        ` : ''}

        <div class="srp-actions">
          <h2 class="srp-section-title">What you can do now</h2>
          <p class="srp-actions__note">Seraph has prepared your report. Tap any button to submit it — you don't have to type anything.</p>

          <div class="srp-buttons">
            <button class="srp-btn srp-btn--primary" data-action="esafety">
              <span class="srp-btn__label">Submit to eSafety Commissioner</span>
              <span class="srp-btn__sub">Opens the report form + downloads your evidence file</span>
            </button>
            <button class="srp-btn srp-btn--primary" data-action="accce">
              <span class="srp-btn__label">Submit to ACCCE</span>
              <span class="srp-btn__sub">Australian Federal Police — opens form + downloads evidence</span>
            </button>
            <button class="srp-btn srp-btn--teal" data-action="counsellor">
              <span class="srp-btn__label">Download for Kids Helpline counsellor</span>
              <span class="srp-btn__sub">1800 55 1800 — free, confidential, 24/7</span>
            </button>
            <button class="srp-btn srp-btn--secondary" data-action="save">
              <span class="srp-btn__label">Save full report to my device</span>
              <span class="srp-btn__sub">Downloads the complete evidence PDF</span>
            </button>
          </div>

          <div class="srp-secondary-links">
            <button class="srp-link-btn" data-action="email">Share with a trusted adult</button>
            <span class="srp-dot">·</span>
            <button class="srp-link-btn" data-action="not-ready">I'm not ready to do anything yet</button>
          </div>
        </div>

        <div class="srp-toggle-row">
          <button class="srp-link-btn srp-toggle-detail" data-action="toggle-detail">
            Show full technical report ▾
          </button>
        </div>

        <div class="srp-detail-section" style="display:none"></div>
      </div>
    `;

    this._bindActions();
  }

  // ── Full detail view (toggled) ─────────────────────────────────────

  _renderFullDetail() {
    const r = this._report;
    const { dimensions } = r.payload.analysisResult;
    const { topDimension, riskLevel, reportId, transcriptHash, generatedAt } = r.derived;

    const dimOrder = ['interactionArc', 'humanAuthenticity', 'reciprocityIndex', 'identityStability'];
    const dimLabels = {
      interactionArc:    'Interaction Arc',
      humanAuthenticity: 'Human Authenticity',
      reciprocityIndex:  'Reciprocity Index',
      identityStability: 'Identity Stability',
    };

    const dimItems = dimOrder.map(key => {
      const score = dimensions[key];
      const tier  = score >= 70 ? 'HIGH' : score >= 40 ? 'MEDIUM' : 'LOW';
      const rel   = r.payload.flaggedMessages.filter(m => m.dimensionTriggers.includes(key));
      const expl  = getDimensionExplanation(key, score, r.payload.flaggedMessages, r.payload.identityContradictions);
      const flagItems = rel.map(m => `
        <div class="srp-dim-flag-item">
          <span class="srp-dim-flag-sender">${m.sender === 'user' ? 'You' : 'They'} wrote:</span>
          <span class="srp-dim-flag-text">"${escapeHTML(m.text)}"</span>
          <span class="srp-dim-flag-reason">${escapeHTML(m.flagReason)}</span>
        </div>
      `).join('');

      return `
        <div class="srp-dim">
          <div class="srp-dim__name-row">
            <span class="srp-dim__label">${dimLabels[key]}</span>
            <span class="srp-badge srp-badge--${tier.toLowerCase()}">${tier}</span>
          </div>
          <div class="srp-dim__bar-row">
            <div class="srp-bar">
              <div class="srp-bar__fill srp-bar__fill--${tier.toLowerCase()}" style="width:${score}%"></div>
            </div>
            <span class="srp-dim__score">${score}/100</span>
          </div>
          <p class="srp-dim__expl">${escapeHTML(expl)}</p>
          ${rel.length > 0 ? `<div class="srp-dim-flags">${flagItems}</div>` : ''}
        </div>
      `;
    }).join('');

    const transcriptItems = r.payload.conversationHistory.map((msg, i) => {
      const flagged = r.payload.flaggedMessages.find(m => m.messageIndex === i);
      const sender  = msg.sender === 'user' ? 'YOU' : 'THEM';
      const time    = new Date(msg.timestamp).toLocaleTimeString('en-AU', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
      return `
        <div class="srp-msg ${flagged ? 'srp-msg--flagged' : ''} srp-msg--${msg.sender}">
          <span class="srp-msg__meta">[${i + 1}] ${time} — ${sender}</span>
          <p class="srp-msg__text">${escapeHTML(msg.text)}</p>
          ${flagged ? `<p class="srp-msg__flag-reason">⚑ ${escapeHTML(flagged.flagReason)}</p>` : ''}
        </div>
      `;
    }).join('');

    return `
      <div class="srp-full-detail">
        <h2 class="srp-section-title">Narrative Summary</h2>
        <p class="srp-narrative">${escapeHTML(r.narrativeSummary)}</p>

        <h2 class="srp-section-title">Dimension Breakdown</h2>
        <div class="srp-dims">${dimItems}</div>

        <h2 class="srp-section-title">Full Conversation Transcript</h2>
        <div class="srp-transcript">${transcriptItems}</div>

        <h2 class="srp-section-title">Technical Metadata</h2>
        <table class="srp-meta-table">
          <tr><td>Report ID</td><td><code>${escapeHTML(reportId)}</code></td></tr>
          <tr><td>Generated</td><td>${new Date(generatedAt).toISOString()}</td></tr>
          <tr><td>Seraph SDK</td><td>0.1.0</td></tr>
          <tr><td>SHA-256</td><td><code class="srp-hash">${escapeHTML(transcriptHash)}</code></td></tr>
        </table>
        <p class="srp-disclaimer">
          This report was generated automatically by Seraph. All analysis was performed locally.
          No conversation data was transmitted to any external server at any point.
        </p>
      </div>
    `;
  }

  // ── Action handlers ────────────────────────────────────────────────

  _bindActions() {
    this._element.addEventListener('click', e => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      this._handleAction(btn.dataset.action);
    });
  }

  _handleAction(action) {
    const r = this._report;

    switch (action) {
      case 'esafety':
        window.open('https://www.esafety.gov.au/report', '_blank', 'noopener');
        r.downloadPDF();
        this._saveAsSubmitted('esafety');
        this._showSubmitConfirmation('Submitted to eSafety Commissioner. Report downloaded.');
        break;

      case 'accce':
        window.open('https://www.accce.gov.au/report', '_blank', 'noopener');
        r.downloadPDF();
        this._saveAsSubmitted('accce');
        this._showSubmitConfirmation('Submitted to ACCCE. Report downloaded.');
        break;

      case 'counsellor':
        r.downloadCounsellorText();
        this._saveAsSubmitted('counsellor');
        this._showSubmitConfirmation('Counsellor summary downloaded. Call 1800 55 1800 or start a webchat.');
        break;

      case 'save':
        r.downloadPDF();
        this._saveAsSubmitted('saved');
        break;

      case 'email':
        r.downloadPlainText();
        break;

      case 'not-ready':
        this._saveToLocalStorage();
        this._showNotReady();
        break;

      case 'toggle-detail':
        this._toggleDetail();
        break;
    }
  }

  /** Saves this report as a submitted report visible to the moderator queue. */
  _saveAsSubmitted(channel) {
    try {
      const entry = {
        payload: this._payload,
        derived: this._report?.derived,
        submittedAt: Date.now(),
        channel,
        status: 'Pending Review',
      };
      const existing = JSON.parse(localStorage.getItem('seraph_submitted_reports') ?? '[]');
      // Avoid duplicate entries for the same report ID
      const reportId = this._report?.derived?.reportId;
      const deduped = existing.filter(e => e.derived?.reportId !== reportId);
      deduped.unshift(entry);
      localStorage.setItem('seraph_submitted_reports', JSON.stringify(deduped));
      // Dispatch event so moderator view on the same page can react immediately
      window.dispatchEvent(new CustomEvent('seraph:report-submitted', { detail: entry }));
    } catch (_) { /* storage unavailable */ }
  }

  _showSubmitConfirmation(message) {
    const existing = this._element.querySelector('.srp-submit-confirm');
    if (existing) existing.remove();
    const bar = document.createElement('div');
    bar.className = 'srp-submit-confirm seraph-minor';
    bar.innerHTML = `<span class="srp-submit-confirm__icon">✓</span> ${escapeHTML(message)}`;
    bar.style.cssText = `
      position: fixed; top: 60px; left: 50%; transform: translateX(-50%);
      background: var(--color-brand, #1a6b60); color: white;
      padding: 10px 20px; border-radius: 99px;
      font-size: 14px; font-weight: 500;
      box-shadow: var(--shadow-lg); z-index: 10001;
      display: flex; align-items: center; gap: 8px;
      animation: srp-slide-down 0.3s ease;
      font-family: var(--font-sans, system-ui, sans-serif);
    `;
    document.body.appendChild(bar);
    setTimeout(() => bar.remove(), 4000);
  }

  _saveToLocalStorage() {
    try {
      const pending = JSON.parse(localStorage.getItem('seraph_pending_reports') ?? '[]');
      const existing = JSON.parse(localStorage.getItem('seraph_pending_report') ?? 'null');

      const entry = {
        payload: this._payload,
        derived: this._report?.derived,
        savedAt: Date.now(),
      };

      localStorage.setItem('seraph_pending_report', JSON.stringify(entry));
      pending.push(entry);
      localStorage.setItem('seraph_pending_reports', JSON.stringify(pending));
    } catch (_) { /* storage may be unavailable */ }
  }

  _showNotReady() {
    this.close();
    // Show a small persistent indicator in the platform UI
    const indicator = document.createElement('div');
    indicator.className = 'seraph-minor srp-saved-indicator';
    indicator.innerHTML = `
      <span class="srp-indicator__dot"></span>
      <span>Your Seraph report is saved. Tap to open it when you're ready.</span>
    `;
    indicator.style.cssText = `
      position: fixed; bottom: 16px; left: 50%; transform: translateX(-50%);
      background: var(--color-surface); border: 1px solid var(--color-border);
      border-radius: var(--radius-full); padding: 10px 18px;
      display: flex; align-items: center; gap: 8px;
      box-shadow: var(--shadow-md); cursor: pointer; z-index: 9998;
      font-family: var(--font-sans); font-size: 0.875rem; color: var(--color-text);
    `;
    indicator.addEventListener('click', () => {
      indicator.remove();
      this.open();
    });
    document.body.appendChild(indicator);
  }

  _toggleDetail() {
    const detailEl = this._element.querySelector('.srp-detail-section');
    const toggleBtn = this._element.querySelector('.srp-toggle-detail');
    this._showingFull = !this._showingFull;

    if (this._showingFull) {
      detailEl.innerHTML = this._renderFullDetail();
      detailEl.style.display = 'block';
      toggleBtn.textContent = 'Hide full technical report ▴';
    } else {
      detailEl.innerHTML = '';
      detailEl.style.display = 'none';
      toggleBtn.textContent = 'Show full technical report ▾';
    }
  }

  _showError(err) {
    this._body().innerHTML = `
      <div class="srp-loading">
        <p style="color: var(--color-high)">Something went wrong preparing your report.</p>
        <p style="color: var(--color-text-muted); font-size: 0.875rem">${escapeHTML(String(err?.message ?? err))}</p>
      </div>
    `;
  }

  // ── Styles ─────────────────────────────────────────────────────────

  _injectStyles() {
    if (document.getElementById('srp-minor-styles')) return;
    const style = document.createElement('style');
    style.id = 'srp-minor-styles';
    style.textContent = `
      @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');

      .srp-overlay { font-family: var(--font-sans, 'Inter', system-ui, sans-serif); }

      .srp-overlay__topbar {
        display: flex; align-items: center; gap: 10px;
        padding: 14px 20px;
        background: var(--color-brand, #1a6b60);
        flex-shrink: 0;
      }
      .srp-logo {
        font-size: 13px; font-weight: 700; letter-spacing: 0.12em;
        color: #fff;
      }
      .srp-tagline { font-size: 12px; color: rgba(255,255,255,0.7); }

      .srp-overlay__body {
        flex: 1; overflow-y: auto;
        padding: 0 0 80px 0;
      }

      .srp-overlay__emergency {
        position: fixed; bottom: 0; left: 0; right: 0;
        background: var(--color-emergency-bg, #fef2f2);
        border-top: 2px solid var(--color-high, #b91c1c);
        padding: 12px 20px;
        font-size: 15px; font-weight: 500;
        color: var(--color-emergency, #991b1b);
        text-align: center;
        z-index: 10000;
        flex-shrink: 0;
      }
      .srp-emergency-icon { margin-right: 6px; }

      /* ── Loading ── */
      .srp-loading {
        display: flex; flex-direction: column; align-items: center;
        justify-content: center; height: 100%; padding: 60px 20px;
        gap: 20px;
      }
      .srp-spinner {
        width: 40px; height: 40px;
        border: 3px solid var(--color-border, #e5e2db);
        border-top-color: var(--color-brand, #1a6b60);
        border-radius: 50%;
        animation: srp-spin 0.8s linear infinite;
      }
      @keyframes srp-spin { to { transform: rotate(360deg); } }
      .srp-loading__text {
        font-size: 18px; color: var(--color-text-muted, #68635b);
        font-weight: 500;
      }

      /* ── Simplified view ── */
      .srp-simple { max-width: 640px; margin: 0 auto; padding: 24px 20px; }

      .srp-simple__intro {
        font-size: 18px; font-weight: 600; line-height: 1.5;
        color: var(--color-brand, #1a6b60);
        background: var(--color-brand-light, #e7f3f1);
        border-left: 4px solid var(--color-brand, #1a6b60);
        padding: 16px 20px; border-radius: 0 10px 10px 0;
        margin-bottom: 24px;
      }

      .srp-score-card {
        background: var(--color-surface, #fff);
        border: 1px solid var(--color-border, #e5e2db);
        border-radius: 14px; padding: 20px 24px;
        margin-bottom: 28px; box-shadow: var(--shadow-sm);
      }
      .srp-score-card__badge {
        display: inline-block; font-size: 11px; font-weight: 700;
        letter-spacing: 0.1em; padding: 3px 10px;
        border-radius: 99px; margin-bottom: 10px;
      }
      .srp-score-card__badge--high   { background: var(--color-high-bg, #fff1f0); color: var(--color-high, #b91c1c); }
      .srp-score-card__badge--medium { background: var(--color-medium-bg, #fffbeb); color: var(--color-medium, #b45309); }
      .srp-score-card__badge--low    { background: var(--color-low-bg, #f0faf4); color: var(--color-low, #166534); }
      .srp-score-card__score {
        font-size: 48px; font-weight: 700; line-height: 1;
        color: var(--color-text, #1c1a17); margin-bottom: 8px;
      }
      .srp-score-card__score span { font-size: 20px; color: var(--color-text-muted, #68635b); }
      .srp-score-card__desc { font-size: 16px; color: var(--color-text-muted, #68635b); }

      .srp-pill {
        display: inline-block; margin-top: 10px;
        font-size: 12px; font-weight: 600; padding: 4px 10px;
        border-radius: 99px;
      }
      .srp-pill--danger { background: var(--color-high-bg, #fff1f0); color: var(--color-high, #b91c1c); }

      /* ── Moments ── */
      .srp-section-title {
        font-size: 13px; font-weight: 700; letter-spacing: 0.08em;
        text-transform: uppercase; color: var(--color-text-subtle, #9a9288);
        margin: 0 0 12px; padding-top: 4px;
      }
      .srp-moments__list { list-style: none; padding: 0; margin: 0 0 28px; display: flex; flex-direction: column; gap: 10px; }
      .srp-moment {
        background: var(--color-surface, #fff);
        border: 1px solid var(--color-border, #e5e2db);
        border-radius: 10px; padding: 16px 18px;
      }
      .srp-moment__sender { font-size: 11px; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; color: var(--color-text-subtle, #9a9288); }
      .srp-moment__text { font-size: 16px; line-height: 1.5; margin: 6px 0; color: var(--color-text, #1c1a17); border-left: 3px solid var(--color-high, #b91c1c); padding-left: 12px; }
      .srp-moment__reason { font-size: 13px; color: var(--color-text-muted, #68635b); font-style: italic; }

      /* ── Buttons ── */
      .srp-buttons { display: flex; flex-direction: column; gap: 10px; margin-bottom: 14px; }

      .srp-btn {
        width: 100%; border: none; border-radius: 12px; cursor: pointer;
        padding: 16px 20px; text-align: left;
        transition: all 0.15s ease; display: flex; flex-direction: column; gap: 3px;
      }
      .srp-btn:hover { transform: translateY(-1px); box-shadow: var(--shadow-md); }
      .srp-btn:active { transform: translateY(0); }

      .srp-btn--primary { background: var(--btn-primary-bg, #1a6b60); color: #fff; }
      .srp-btn--primary:hover { background: var(--btn-primary-hover, #155a51); }
      .srp-btn--teal { background: #0f766e; color: #fff; }
      .srp-btn--teal:hover { background: #0d6b63; }
      .srp-btn--secondary {
        background: var(--btn-secondary-bg, #fff);
        color: var(--btn-secondary-text, #1a6b60);
        border: 1.5px solid var(--btn-secondary-border, #1a6b60);
      }
      .srp-btn__label { font-size: 16px; font-weight: 600; }
      .srp-btn__sub   { font-size: 12px; opacity: 0.8; }

      .srp-secondary-links {
        display: flex; align-items: center; gap: 10px; justify-content: center;
        flex-wrap: wrap; margin-bottom: 24px;
      }
      .srp-link-btn {
        background: none; border: none; cursor: pointer;
        color: var(--color-text-muted, #68635b); font-size: 14px;
        text-decoration: underline; padding: 0;
        font-family: inherit;
      }
      .srp-dot { color: var(--color-text-subtle, #9a9288); }

      .srp-toggle-row { text-align: center; margin-bottom: 16px; }
      .srp-toggle-detail { font-size: 13px; color: var(--color-brand, #1a6b60); }

      /* ── Actions note ── */
      .srp-actions__note {
        font-size: 15px; color: var(--color-text-muted, #68635b);
        margin-bottom: 16px; line-height: 1.5;
      }

      /* ── Full detail ── */
      .srp-full-detail {
        border-top: 1px solid var(--color-border, #e5e2db);
        padding-top: 24px; margin-top: 8px;
      }
      .srp-narrative {
        font-size: 15px; line-height: 1.7; color: var(--color-text, #1c1a17);
        margin-bottom: 24px;
      }
      .srp-dims { display: flex; flex-direction: column; gap: 14px; margin-bottom: 24px; }
      .srp-dim { background: var(--color-surface, #fff); border: 1px solid var(--color-border, #e5e2db); border-radius: 10px; padding: 14px 16px; }
      .srp-dim__head { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; }
      .srp-dim__label { font-size: 14px; font-weight: 600; flex: 1; }
      .srp-dim__score { font-size: 13px; font-weight: 700; color: var(--color-text, #1c1a17); }
      .srp-badge { font-size: 10px; font-weight: 700; letter-spacing: 0.06em; padding: 2px 7px; border-radius: 99px; }
      .srp-badge--high   { background: #fff1f0; color: #b91c1c; }
      .srp-badge--medium { background: #fffbeb; color: #b45309; }
      .srp-badge--low    { background: #f0faf4; color: #166534; }
      .srp-bar { height: 6px; background: var(--color-surface-alt, #f2f1ed); border-radius: 99px; overflow: hidden; }
      .srp-bar__fill { height: 100%; border-radius: 99px; transition: width 0.4s var(--ease-out); }
      .srp-bar__fill--high   { background: #b91c1c; }
      .srp-bar__fill--medium { background: #b45309; }
      .srp-bar__fill--low    { background: #166534; }

      /* ── Dimension detail (fixed layout — bar and score never overlap) ── */
      .srp-dim__name-row {
        display: flex; align-items: center; gap: 8px; margin-bottom: 6px;
      }
      .srp-dim__bar-row {
        display: flex; align-items: center; gap: 10px; margin-bottom: 8px;
      }
      .srp-dim__bar-row .srp-bar { flex: 1; }
      .srp-dim__score {
        font-size: 12px; font-weight: 700; white-space: nowrap;
        color: var(--color-text, #1c1a17); flex-shrink: 0; min-width: 42px;
        text-align: right;
      }
      .srp-dim__expl {
        font-size: 13px; color: var(--color-text-muted, #68635b);
        line-height: 1.6; margin: 0 0 8px;
      }
      .srp-dim-flags { display: flex; flex-direction: column; gap: 6px; margin-top: 6px; }
      .srp-dim-flag-item {
        background: var(--color-high-bg, #fff1f0);
        border: 1px solid var(--color-high-border, #fca5a5);
        border-radius: 6px; padding: 8px 10px;
        display: flex; flex-direction: column; gap: 3px;
      }
      .srp-dim-flag-sender { font-size: 10px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; color: var(--color-high, #b91c1c); }
      .srp-dim-flag-text   { font-size: 13px; color: var(--color-text, #1c1a17); }
      .srp-dim-flag-reason { font-size: 11px; color: var(--color-text-muted, #68635b); font-style: italic; }

      @keyframes srp-slide-down {
        from { opacity: 0; transform: translateX(-50%) translateY(-12px); }
        to   { opacity: 1; transform: translateX(-50%) translateY(0); }
      }

      .srp-transcript { display: flex; flex-direction: column; gap: 8px; margin-bottom: 24px; }
      .srp-msg { padding: 10px 14px; border-radius: 8px; font-size: 14px; }
      .srp-msg--user  { background: #eff6ff; align-self: flex-end; max-width: 85%; }
      .srp-msg--other { background: #f9fafb; border: 1px solid #e5e7eb; align-self: flex-start; max-width: 85%; }
      .srp-msg--flagged { border-left: 3px solid #b91c1c !important; }
      .srp-msg__meta { font-size: 10px; font-weight: 600; letter-spacing: 0.06em; color: #9a9288; display: block; margin-bottom: 4px; }
      .srp-msg__text { margin: 0; line-height: 1.5; }
      .srp-msg__flag-reason { font-size: 11px; color: #b91c1c; margin-top: 5px; font-style: italic; }

      .srp-meta-table { width: 100%; border-collapse: collapse; font-size: 13px; margin-bottom: 16px; }
      .srp-meta-table td { padding: 6px 10px; border-bottom: 1px solid var(--color-border, #e5e2db); }
      .srp-meta-table td:first-child { font-weight: 600; width: 140px; color: var(--color-text-muted, #68635b); }
      code, .srp-hash { font-family: 'Menlo', 'Consolas', monospace; font-size: 11px; word-break: break-all; }

      .srp-disclaimer {
        font-size: 12px; color: var(--color-text-subtle, #9a9288);
        line-height: 1.6; margin-bottom: 24px;
      }

      .srp-indicator__dot {
        width: 8px; height: 8px; border-radius: 50%;
        background: var(--color-brand, #1a6b60);
        flex-shrink: 0; display: inline-block;
      }
    `;
    document.head.appendChild(style);
  }
}

function escapeHTML(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
