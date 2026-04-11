/**
 * @fileoverview SVG risk timeline component.
 * Renders a line chart of risk score over message index.
 * Pure SVG — no external charting library.
 */

/**
 * Builds an SVG risk timeline element.
 *
 * @param {import('../report/payload.js').FlaggedMessage[]} flaggedMessages
 * @param {number}  finalScore       — the final riskScore from the AnalysisResult
 * @param {number}  totalMessages    — total number of messages in the conversation
 * @param {boolean} tier0Triggered
 * @param {number}  [width=560]
 * @param {number}  [height=180]
 * @returns {SVGSVGElement}
 */
export function buildRiskTimeline(
  flaggedMessages,
  finalScore,
  totalMessages,
  tier0Triggered = false,
  width = 560,
  height = 180,
) {
  const NS      = 'http://www.w3.org/2000/svg';
  const padL    = 40;
  const padR    = 20;
  const padT    = 16;
  const padB    = 32;
  const chartW  = width - padL - padR;
  const chartH  = height - padT - padB;

  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
  svg.setAttribute('width', '100%');
  svg.setAttribute('style', 'display:block;overflow:visible');

  function el(tag, attrs = {}, text = null) {
    const e = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    if (text !== null) e.textContent = text;
    return e;
  }

  function xPos(msgIndex) {
    if (totalMessages <= 1) return padL + chartW / 2;
    return padL + (msgIndex / (totalMessages - 1)) * chartW;
  }

  function yPos(score) {
    return padT + chartH - (score / 100) * chartH;
  }

  // ── Background ──────────────────────────────────────────────────────
  svg.appendChild(el('rect', {
    x: padL, y: padT, width: chartW, height: chartH,
    fill: '#f8fafc', rx: '4',
  }));

  // ── Threshold line (score 55) ────────────────────────────────────────
  const thresholdY = yPos(55);
  svg.appendChild(el('line', {
    x1: padL, y1: thresholdY, x2: padL + chartW, y2: thresholdY,
    stroke: '#fcd34d', 'stroke-width': '1', 'stroke-dasharray': '4 3',
  }));
  svg.appendChild(el('text', {
    x: padL + 4, y: thresholdY - 3,
    'font-size': '7', fill: '#b45309', 'font-family': 'system-ui, sans-serif',
  }, 'Threshold'));

  // ── Y axis labels ────────────────────────────────────────────────────
  [0, 25, 50, 75, 100].forEach(score => {
    const y = yPos(score);
    svg.appendChild(el('line', {
      x1: padL - 4, y1: y, x2: padL + chartW, y2: y,
      stroke: '#e2e8f0', 'stroke-width': '0.5',
    }));
    svg.appendChild(el('text', {
      x: padL - 6, y: y + 3,
      'font-size': '7.5', fill: '#94a3b8', 'text-anchor': 'end',
      'font-family': 'system-ui, sans-serif',
    }, String(score)));
  });

  // ── Build data points ─────────────────────────────────────────────────
  // We interpolate: start at 0, rise through flagged messages, end at finalScore
  const flaggedMap = {};
  flaggedMessages.forEach(m => {
    // Use max score per message if multiple entries
    const approxScore = Math.min(99, 55 + m.dimensionTriggers.length * 12);
    flaggedMap[m.messageIndex] = Math.max(flaggedMap[m.messageIndex] ?? 0, approxScore);
  });

  const points = [{ index: 0, score: 0 }];

  for (let i = 1; i < totalMessages; i++) {
    if (flaggedMap[i] !== undefined) {
      points.push({ index: i, score: flaggedMap[i], flagged: true });
    }
  }

  // Ensure final score lands at the last message
  if (points[points.length - 1].index !== totalMessages - 1) {
    points.push({ index: totalMessages - 1, score: finalScore });
  } else {
    points[points.length - 1].score = finalScore;
  }

  // ── Gradient fill area ───────────────────────────────────────────────
  const gradId = 'timeline-grad-' + Math.random().toString(36).slice(2);
  const defs = el('defs');
  const grad = el('linearGradient', { id: gradId, x1: '0', y1: '0', x2: '0', y2: '1' });
  grad.appendChild(el('stop', { offset: '0%',   'stop-color': '#dc2626', 'stop-opacity': '0.15' }));
  grad.appendChild(el('stop', { offset: '100%', 'stop-color': '#dc2626', 'stop-opacity': '0' }));
  defs.appendChild(grad);
  svg.appendChild(defs);

  const areaCoords = points.map(p => `${xPos(p.index)},${yPos(p.score)}`).join(' ');
  const areaPath =
    `M ${xPos(0)},${yPos(0)} ` +
    points.map(p => `L ${xPos(p.index)},${yPos(p.score)}`).join(' ') +
    ` L ${xPos(totalMessages - 1)},${padT + chartH} L ${xPos(0)},${padT + chartH} Z`;

  svg.appendChild(el('path', {
    d: areaPath, fill: `url(#${gradId})`, stroke: 'none',
  }));

  // ── Line ─────────────────────────────────────────────────────────────
  const lineCoords = points.map(p => `${xPos(p.index)},${yPos(p.score)}`).join(' L ');
  svg.appendChild(el('polyline', {
    points: lineCoords,
    fill: 'none', stroke: '#dc2626', 'stroke-width': '1.8',
    'stroke-linejoin': 'round', 'stroke-linecap': 'round',
  }));

  // ── Flagged points ────────────────────────────────────────────────────
  points.filter(p => p.flagged).forEach(p => {
    const cx = xPos(p.index);
    const cy = yPos(p.score);
    // Outer ring
    svg.appendChild(el('circle', { cx, cy, r: '6', fill: '#fee2e2', stroke: '#dc2626', 'stroke-width': '1.5' }));
    // Inner dot
    svg.appendChild(el('circle', { cx, cy, r: '2.5', fill: '#dc2626' }));
    // Message index label
    svg.appendChild(el('text', {
      x: cx, y: cy - 9,
      'font-size': '7', fill: '#dc2626', 'text-anchor': 'middle',
      'font-family': 'system-ui, sans-serif', 'font-weight': '600',
    }, `#${p.index + 1}`));
  });

  // ── Start point ──────────────────────────────────────────────────────
  svg.appendChild(el('circle', { cx: xPos(0), cy: yPos(0), r: '3', fill: '#94a3b8' }));

  // ── End point ────────────────────────────────────────────────────────
  const endX = xPos(totalMessages - 1);
  const endY = yPos(finalScore);
  const endColor = finalScore >= 60 ? '#dc2626' : finalScore > 55 ? '#d97706' : '#16a34a';
  svg.appendChild(el('circle', { cx: endX, cy: endY, r: '4', fill: endColor }));
  svg.appendChild(el('text', {
    x: endX + 6, y: endY + 3,
    'font-size': '8', fill: endColor, 'font-family': 'system-ui, sans-serif', 'font-weight': '700',
  }, `${finalScore}`));

  // ── X axis label ─────────────────────────────────────────────────────
  svg.appendChild(el('text', {
    x: padL + chartW / 2, y: height - 4,
    'font-size': '8', fill: '#94a3b8', 'text-anchor': 'middle',
    'font-family': 'system-ui, sans-serif',
  }, 'Message index →'));

  // ── Y axis label ─────────────────────────────────────────────────────
  const yLabel = el('text', {
    x: 0, y: 0,
    'font-size': '8', fill: '#94a3b8', 'text-anchor': 'middle',
    'font-family': 'system-ui, sans-serif',
    transform: `translate(10, ${padT + chartH / 2}) rotate(-90)`,
  }, 'Risk score');
  svg.appendChild(yLabel);

  return svg;
}
