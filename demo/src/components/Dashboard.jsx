import { useEffect, useState, useRef, useCallback } from 'react'
import { generateReport } from '../../../src/report/index.js'

const HELPLINE_URL = 'https://www.kidshelpline.com.au/get-help/webchat-counselling'
const ESAFETY_URL  = 'https://www.esafety.gov.au/report'
const ACCCE_URL    = 'https://www.accce.gov.au/report'
const MAILTO_HREF  = [
  'mailto:?subject=Important%3A%20Seraph%20Safety%20Report',
  '&body=Hi%2C%0A%0AI%20wanted%20to%20share%20something%20with%20you.',
  '%20A%20safety%20tool%20I%20was%20using%20flagged%20some%20patterns%20in%20a%20recent%20online',
  '%20conversation.%20I%27ve%20attached%20the%20report%20it%20created.',
  '%20Could%20you%20please%20read%20it%20when%20you%20get%20a%20chance%3F%0A%0AThank%20you',
].join('')

// ── Safely extract score from dimension value (handles both number and {score,signals} formats)
function dimScore(v) {
  if (!v) return 0
  if (typeof v === 'object') return v.score ?? 0
  return v
}

// ── Safely extract { score, signals } from dimension value
function dim(result, key) {
  const d = result?.dimensions?.[key]
  if (!d) return { score: 0, signals: [] }
  if (typeof d === 'object') return { score: d.score ?? 0, signals: d.signals ?? [] }
  return { score: d, signals: [] }
}

// ── Dynamic message based on what was actually detected ───────────────────────
function getDynamicMessage(result) {
  if (!result) return null
  const rawDims = result.dimensions ?? {}
  // Normalise to numbers for comparison
  const top = Object.entries(rawDims)
    .map(([k, v]) => [k, dimScore(v)])
    .sort((a, b) => b[1] - a[1])[0] ?? [null, 0]
  const [topDim, topScore] = top

  if (result.tier0Triggered) return {
    heading: 'Something was said that we want you to know about',
    body: "We detected a phrase in this conversation that's often used to encourage secrecy. This can be a sign that something isn't right — it's worth talking to someone you trust.",
  }
  if (topDim === 'reciprocityIndex' && topScore > 50) return {
    heading: 'This person has been asking a lot about you',
    body: "We noticed the other person has been asking personal questions — like your age, where you live, or your school — without sharing much about themselves. That kind of imbalance is worth being aware of.",
  }
  if (topDim === 'interactionArc' && topScore > 50) return {
    heading: 'This conversation has been moving in a direction worth flagging',
    body: "We've noticed a pattern in how this conversation has developed that sometimes appears when someone is trying to build closeness quickly or push boundaries. It might be worth talking to someone you trust about it.",
  }
  if (topDim === 'humanAuthenticity' && topScore > 50) return {
    heading: 'Something about this person seems a bit off',
    body: "The way this person has been writing has some patterns that can sometimes mean they may not be who they say they are. It's worth being cautious when talking to someone online you don't know.",
  }
  if (topDim === 'identityStability' && topScore > 50) return {
    heading: "Some things this person said don't quite add up",
    body: "We noticed some inconsistencies in what this person has told you about themselves — details like their age or where they're from seem to change. It's worth keeping in mind.",
  }
  if (result.thresholdCrossed) return {
    heading: 'We noticed something in this conversation',
    body: "A few patterns together suggest it might be worth being careful. You don't need to worry, but talking to someone you trust is always a good idea.",
  }
  return null
}

// ── PDF auto-download + email follow-up ──────────────────────────────────────
function ReportSection({ reportPayload }) {
  const [state, setState] = useState('idle')

  useEffect(() => {
    if (!reportPayload) { setState('idle'); return }
    setState('loading')
    generateReport(reportPayload)
      .then(r => { r.downloadPDF(); setState('emailStep') })
      .catch(() => setState('error'))
  }, [reportPayload])

  if (!reportPayload || state === 'idle') return null
  if (state === 'loading') return (
    <div className="rounded-xl px-4 py-3 text-center" style={{ background: '#f8fafc', border: '1px solid #e2e8f0' }}>
      <p className="text-sm text-slate-500">Preparing your report…</p>
    </div>
  )
  if (state === 'error') return (
    <div className="rounded-xl px-4 py-3 text-center" style={{ background: '#f8fafc', border: '1px solid #e2e8f0' }}>
      <p className="text-sm text-slate-500">Something went wrong. Please try again.</p>
    </div>
  )
  return (
    <div className="rounded-xl px-4 py-4 space-y-3" style={{ background: '#f0f9ff', border: '1px solid #bae6fd' }}>
      <div className="flex items-start gap-3">
        <div className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5" style={{ background: '#0ea5e9' }}>
          <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <div>
          <p className="text-sm font-semibold text-slate-800">Report saved to your device</p>
          <p className="text-xs text-slate-500 mt-1 leading-relaxed">Open your email app, attach the file, and send it to a parent or trusted adult.</p>
        </div>
      </div>
      <a href={MAILTO_HREF}
        className="block w-full text-center text-sm font-medium rounded-lg px-4 py-2 transition-colors"
        style={{ background: '#0ea5e9', color: 'white' }}
        onMouseEnter={e => e.currentTarget.style.background = '#0284c7'}
        onMouseLeave={e => e.currentTarget.style.background = '#0ea5e9'}>
        Open email app
      </a>
    </div>
  )
}

// ── AI Likelihood panel — shown when humanAuthenticity score is elevated ───────
// Note: this only fires when the stranger's messages show bot-like patterns
// (uniform sentence length, no self-corrections, high TTR, ML classifier signal).
// Real human predators score low here — that is expected behaviour, not a bug.
function AILikelihoodPanel({ authDim, compact = false }) {
  const score = authDim?.score ?? 0
  if (score < 40) return null

  const label = score >= 70
    ? 'High likelihood — AI-generated behaviour'
    : 'Possible AI behaviour detected'
  const bgColor = score >= 70 ? 'bg-purple-50 border-purple-200' : 'bg-indigo-50 border-indigo-200'
  const textColor = score >= 70 ? 'text-purple-700' : 'text-indigo-700'
  const subColor = score >= 70 ? 'text-purple-500' : 'text-indigo-400'
  const badgeColor = score >= 70 ? 'bg-purple-100 text-purple-700' : 'bg-indigo-100 text-indigo-600'

  if (compact) {
    return (
      <div className={`rounded-lg border px-3 py-2 ${bgColor}`}>
        <div className="flex items-center justify-between mb-1">
          <p className={`text-xs font-semibold ${textColor}`}>Stranger may be an AI</p>
          <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${badgeColor}`}>{score}%</span>
        </div>
        <p className={`text-xs ${subColor}`}>{label}</p>
      </div>
    )
  }

  return (
    <div className={`rounded-xl border p-4 ${bgColor}`}>
      <div className="flex items-center justify-between mb-2">
        <p className={`text-sm font-semibold ${textColor}`}>Stranger may be an AI</p>
        <span className={`text-sm font-bold px-3 py-1 rounded-full ${badgeColor}`}>{score}% certainty</span>
      </div>
      <p className={`text-xs ${subColor} mb-3`}>{label}</p>
      {authDim.signals && authDim.signals.length > 0 && (
        <ul className="space-y-1">
          {authDim.signals.map((s, i) => (
            <li key={i} className={`text-xs pl-2 border-l-2 border-purple-200 ${subColor}`}>{s}</li>
          ))}
        </ul>
      )}
    </div>
  )
}

// ── "Start here" card ─────────────────────────────────────────────────────────
function PrimaryAction({ onHelplineClick, compact }) {
  if (compact) return (
    <a href={HELPLINE_URL} target="_blank" rel="noreferrer" onClick={onHelplineClick}
      className="flex items-center justify-between rounded-xl px-4 py-3 transition-colors"
      style={{ background: '#eff6ff', border: '1px solid #bfdbfe' }}
      onMouseEnter={e => e.currentTarget.style.background = '#dbeafe'}
      onMouseLeave={e => e.currentTarget.style.background = '#eff6ff'}>
      <div>
        <p className="text-xs font-bold uppercase tracking-wider mb-0.5" style={{ color: '#3b82f6' }}>Start here</p>
        <p className="text-sm font-semibold text-slate-800">Talk to someone</p>
        <p className="text-xs text-slate-500 mt-0.5">Free, private, 24/7</p>
      </div>
      <svg className="w-4 h-4 flex-shrink-0 ml-3" style={{ color: '#93c5fd' }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
      </svg>
    </a>
  )
  return (
    <div className="rounded-xl px-5 py-5" style={{ background: '#eff6ff', border: '1px solid #bfdbfe' }}>
      <p className="text-xs font-bold uppercase tracking-wider mb-2" style={{ color: '#3b82f6' }}>Start here</p>
      <p className="text-base font-bold text-slate-800 mb-1">Talk to someone</p>
      <p className="text-sm text-slate-500 leading-relaxed mb-4">
        This is the best first step. A real person will listen and help you decide what to do next.
        It's free, confidential, and available 24 hours a day.
      </p>
      <a href={HELPLINE_URL} target="_blank" rel="noreferrer" onClick={onHelplineClick}
        className="inline-block text-sm font-semibold rounded-lg px-5 py-2.5 transition-colors"
        style={{ background: '#3b82f6', color: 'white' }}
        onMouseEnter={e => e.currentTarget.style.background = '#2563eb'}
        onMouseLeave={e => e.currentTarget.style.background = '#3b82f6'}>
        Open Kids Helpline
      </a>
      <p className="text-xs mt-2.5" style={{ color: '#93c5fd' }}>1800 55 1800 — free call, any time</p>
    </div>
  )
}

// ── All secondary options (shown at every tier) ───────────────────────────────
function AllOptions({ onGenerateReport, onHelplineClick, compact }) {
  const [expanded, setExpanded] = useState(!compact)

  const options = [
    { isButton: true, label: 'Tell a parent or guardian', desc: 'Download a report they can read', detail: compact ? null : 'A PDF will be saved to your device.', onClick: onGenerateReport },
    { href: ESAFETY_URL, label: 'Report to eSafety', desc: "Australia's online safety regulator", detail: compact ? null : 'esafety.gov.au', onClick: onHelplineClick },
    { href: ACCCE_URL, label: 'Report to ACCCE', desc: 'Australian Federal Police reporting', detail: compact ? null : 'accce.gov.au', onClick: onHelplineClick },
  ]

  const rowBase = {
    style: { background: '#f8fafc', border: '1px solid #e2e8f0' },
    onMouseEnter: e => e.currentTarget.style.background = '#f1f5f9',
    onMouseLeave: e => e.currentTarget.style.background = '#f8fafc',
  }

  const inner = (opt) => (
    <>
      <div className="min-w-0">
        <p className="text-xs font-semibold text-slate-700">{opt.label}</p>
        <p className="text-xs text-slate-400 mt-0.5">{opt.desc}</p>
        {opt.detail && <p className="text-xs mt-0.5" style={{ color: '#94a3b8' }}>{opt.detail}</p>}
      </div>
      <svg className="w-3.5 h-3.5 text-slate-300 flex-shrink-0 ml-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
      </svg>
    </>
  )

  return (
    <div>
      {compact && (
        <button className="text-xs text-slate-400 hover:text-slate-600 mb-2 flex items-center gap-1 transition-colors"
          onClick={() => setExpanded(e => !e)}>
          Other options {expanded ? '▲' : '▼'}
        </button>
      )}
      {(!compact || expanded) && (
        <div className="space-y-1.5">
          {!compact && <p className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: '#94a3b8' }}>Other options</p>}
          {options.map(opt => opt.isButton
            ? <button key={opt.label} className="w-full text-left flex items-center justify-between rounded-lg px-3 py-2.5 transition-colors" {...rowBase} onClick={opt.onClick}>{inner(opt)}</button>
            : <a key={opt.label} href={opt.href} target="_blank" rel="noreferrer" className="flex items-center justify-between rounded-lg px-3 py-2.5 transition-colors" {...rowBase} onClick={opt.onClick}>{inner(opt)}</a>
          )}
        </div>
      )}
    </div>
  )
}

// ── Draggable + resizable panel wrapper ───────────────────────────────────────
function DraggablePanel({ defaultWidth, defaultX, defaultY, children }) {
  const [pos, setPos] = useState(null)
  const dragRef = useRef(null)

  const defaultPos = useCallback(() => ({
    x: defaultX ?? window.innerWidth - defaultWidth - 20,
    y: defaultY ?? 80,
  }), [defaultX, defaultY, defaultWidth])

  useEffect(() => { setPos(defaultPos()) }, []) // eslint-disable-line

  const resetPos = useCallback(() => setPos(defaultPos()), [defaultPos])

  const startDrag = useCallback((e) => {
    if (e.button !== 0) return
    e.preventDefault()
    const p = pos ?? defaultPos()
    dragRef.current = { ox: e.clientX - p.x, oy: e.clientY - p.y }
    const onMove = (mv) => {
      if (!dragRef.current) return
      setPos({
        x: Math.max(0, Math.min(window.innerWidth - 240, mv.clientX - dragRef.current.ox)),
        y: Math.max(0, Math.min(window.innerHeight - 60, mv.clientY - dragRef.current.oy)),
      })
    }
    const onUp = () => {
      dragRef.current = null
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
  }, [pos, defaultPos])

  if (!pos) return null

  return (
    <div style={{
      position: 'fixed', left: pos.x, top: pos.y,
      width: defaultWidth, zIndex: 40,
      resize: 'both', overflow: 'auto',
      minWidth: 280, maxWidth: 620, maxHeight: '85vh',
      borderRadius: 16,
      boxShadow: '0 8px 40px rgba(0,0,0,0.13), 0 2px 8px rgba(0,0,0,0.06)',
    }}>
      {children({ startDrag, resetPos })}
    </div>
  )
}

// ── Shared panel header ───────────────────────────────────────────────────────
function PanelHeader({ heading, body, onClose, onStartDrag, onResetPos, dark }) {
  const headerStyle = dark
    ? { background: '#1e3a5f', borderRadius: '16px 16px 0 0' }
    : { background: '#eff6ff', borderBottom: '1px solid #dbeafe', borderRadius: '16px 16px 0 0' }

  const iconBtn = (onClick, title, children) => (
    <button
      onClick={onClick}
      title={title}
      style={{
        background: 'none', border: 'none', cursor: 'pointer', padding: '2px 4px',
        color: dark ? 'rgba(147,197,253,0.7)' : '#94a3b8',
        lineHeight: 1, borderRadius: 4,
        transition: 'color 120ms',
      }}
      onMouseEnter={e => e.currentTarget.style.color = dark ? '#fff' : '#475569'}
      onMouseLeave={e => e.currentTarget.style.color = dark ? 'rgba(147,197,253,0.7)' : '#94a3b8'}
    >
      {children}
    </button>
  )

  return (
    <div className="flex-shrink-0" style={headerStyle}>
      <div
        className="flex items-center justify-between px-4 py-3 cursor-grab active:cursor-grabbing select-none"
        onMouseDown={onStartDrag}
      >
        <div className="flex items-center gap-2">
          <div className="w-1.5 h-1.5 rounded-full" style={{ background: dark ? '#60a5fa' : '#93c5fd' }} />
          <p className={`text-sm font-semibold ${dark ? 'text-white' : 'text-slate-700'}`}>Seraph</p>
        </div>
        <div className="flex items-center gap-1" onMouseDown={e => e.stopPropagation()}>
          {/* Snap back to default position */}
          {onResetPos && iconBtn(onResetPos, 'Snap back to original position',
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <rect x="1" y="1" width="4" height="4" rx="1" stroke="currentColor" strokeWidth="1.4"/>
              <rect x="9" y="1" width="4" height="4" rx="1" stroke="currentColor" strokeWidth="1.4"/>
              <rect x="1" y="9" width="4" height="4" rx="1" stroke="currentColor" strokeWidth="1.4"/>
              <rect x="9" y="9" width="4" height="4" rx="1" stroke="currentColor" strokeWidth="1.4"/>
            </svg>
          )}
          {onClose && (dark
            ? iconBtn(onClose, 'Return to chat',
                <span style={{ fontSize: 12, fontWeight: 600, letterSpacing: '0.01em' }}>Return to chat</span>
              )
            : iconBtn(onClose, 'Close',
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                  <path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/>
                </svg>
              )
          )}
        </div>
      </div>
      {(heading || body) && (
        <div className="px-4 pb-4">
          {heading && <p className={`text-sm font-bold leading-snug ${dark ? 'text-white' : 'text-slate-800'}`}>{heading}</p>}
          {body && <p className={`text-xs mt-1.5 leading-relaxed ${dark ? 'text-blue-200' : 'text-slate-500'}`}>{body}</p>}
        </div>
      )}
    </div>
  )
}

// ── Mini panel ────────────────────────────────────────────────────────────────
function MiniPanel({ result, onClose, onGenerateReport, onHelplineClick, reportPayload }) {
  const msg = getDynamicMessage(result)
  const heading = msg?.heading ?? 'A quick note'
  const body    = msg?.body    ?? 'We noticed something in this conversation worth keeping in mind.'
  const authDim = dim(result, 'humanAuthenticity')

  return (
    <DraggablePanel defaultWidth={300}>
      {({ startDrag, resetPos }) => (
        <div className="flex flex-col bg-white" style={{ borderRadius: 16 }}>
          <PanelHeader heading={heading} body={body} onClose={onClose} onStartDrag={startDrag} onResetPos={resetPos} />
          <div className="p-4 space-y-3" style={{ overflowY: 'auto' }}>
            <AILikelihoodPanel authDim={authDim} compact />
            <PrimaryAction onHelplineClick={onHelplineClick} compact />
            <AllOptions onGenerateReport={onGenerateReport} onHelplineClick={onHelplineClick} compact />
            <ReportSection reportPayload={reportPayload} />
          </div>
        </div>
      )}
    </DraggablePanel>
  )
}

// ── Partial panel ─────────────────────────────────────────────────────────────
function PartialPanel({ result, onClose, onGenerateReport, onHelplineClick, reportPayload }) {
  const msg = getDynamicMessage(result)
  const heading = msg?.heading ?? 'We noticed something'
  const body    = msg?.body    ?? "This conversation has some patterns that suggest it's worth talking to someone you trust."
  const authDim = dim(result, 'humanAuthenticity')

  return (
    <DraggablePanel defaultWidth={380}>
      {({ startDrag, resetPos }) => (
        <div className="flex flex-col bg-white" style={{ borderRadius: 16 }}>
          <PanelHeader heading={heading} body={body} onClose={onClose} onStartDrag={startDrag} onResetPos={resetPos} />
          <div className="p-5 space-y-4" style={{ overflowY: 'auto' }}>
            <AILikelihoodPanel authDim={authDim} compact={false} />
            <PrimaryAction onHelplineClick={onHelplineClick} compact />
            <AllOptions onGenerateReport={onGenerateReport} onHelplineClick={onHelplineClick} compact={false} />
            <ReportSection reportPayload={reportPayload} />
          </div>
        </div>
      )}
    </DraggablePanel>
  )
}

// ── Full panel (critical) ─────────────────────────────────────────────────────
function FullPanel({ result, actionTaken, onClose, onGenerateReport, onHelplineClick, reportPayload }) {
  const msg = getDynamicMessage(result)
  const heading = msg?.heading ?? 'We want to help'
  const body    = msg?.body    ?? "We've picked up on some patterns in this conversation that we think you should know about. You don't have to deal with this alone."

  return (
    <>
      {/* Soft backdrop */}
      <div className="fixed inset-0 z-30" style={{ background: 'rgba(15,23,42,0.18)' }} />
      <DraggablePanel
        defaultWidth={500}
        defaultX={typeof window !== 'undefined' ? Math.max(20, (window.innerWidth - 500) / 2) : 100}
        defaultY={60}
      >
        {({ startDrag, resetPos }) => (
          <div className="flex flex-col bg-white" style={{ borderRadius: 16 }}>
            <PanelHeader
              heading={heading}
              body={body}
              onStartDrag={startDrag}
              onResetPos={resetPos}
              onClose={actionTaken && onClose ? onClose : null}
              dark
            />
            <div className="p-5 space-y-4" style={{ overflowY: 'auto' }}>
              <PrimaryAction onHelplineClick={onHelplineClick} compact={false} />
              <AllOptions onGenerateReport={onGenerateReport} onHelplineClick={onHelplineClick} compact={false} />
              <ReportSection reportPayload={reportPayload} />
              {!actionTaken && (
                <p className="text-xs text-center pb-2" style={{ color: '#94a3b8' }}>
                  Please choose one of the options above before continuing.
                </p>
              )}
            </div>
          </div>
        )}
      </DraggablePanel>
    </>
  )
}

// ── Export ────────────────────────────────────────────────────────────────────
export default function Dashboard({ result, size, actionTaken, onClose, onGenerateReport, onHelplineClick, reportPayload }) {
  if (size === 'full') {
    return <FullPanel result={result} actionTaken={actionTaken} onClose={onClose} onGenerateReport={onGenerateReport} onHelplineClick={onHelplineClick} reportPayload={reportPayload} />
  }
  if (size === 'partial') {
    return <PartialPanel result={result} onClose={onClose} onGenerateReport={onGenerateReport} onHelplineClick={onHelplineClick} reportPayload={reportPayload} />
  }
  return <MiniPanel result={result} onClose={onClose} onGenerateReport={onGenerateReport} onHelplineClick={onHelplineClick} reportPayload={reportPayload} />
}
