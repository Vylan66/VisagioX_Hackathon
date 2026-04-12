import { useState, useEffect, useRef } from 'react'

// ─── Demo-layer signal extractor ─────────────────────────────────────────────
// Runs client-side on conversation text for visual annotation only.
// Does NOT replace or modify the Seraph SDK result.

const TIER0_PHRASES = [
  "don't tell your parents","dont tell your parents","our secret","keep this between us",
  "keep this a secret","don't tell anyone","dont tell anyone","can you send me a photo",
  "send me a photo","send me a pic","send a pic","let's move to snapchat",
  "lets move to snapchat","add me on snapchat","move to snapchat","are you alone",
  "are you home alone","what are you wearing","you're so mature for your age",
  "youre so mature for your age","you seem older than","don't tell your mum",
  "dont tell your mum","don't tell your mom","dont tell your mom",
  "this is just between us","no one needs to know","can i see you","want to meet up",
  "we should meet","let me see you","show me yourself","show me a picture",
]

const GROOMING_STAGES = {
  'Trust Building': ["you're so special","i understand you","you're so mature","no one gets you",
    "you can trust me","i'll always be here","you're different from","feel like i've known you",
    "you're so smart","i really like talking to you","you remind me of"],
  'Isolation': ["don't tell your parents","keep this between us","they wouldn't understand",
    "our little secret","no one needs to know","just between us","don't mention this",
    "don't tell anyone","keep it secret","this stays between"],
  'Boundary Testing': ["what do you look like","have you ever kissed","do you have a boyfriend",
    "talk about sex","what are you wearing","are you alone","have you done anything",
    "do you like older","are you experienced","do you think about"],
  'Escalation': ["send me a photo","move to snapchat","come over","i'll buy you",
    "want to meet up","we should meet","show me a picture","can i see you",
    "let me see you","show me yourself"],
}

const FILLER_PHRASES = ["absolutely!","that makes total sense","great question","of course!",
  "certainly!","i understand","i completely understand","i totally understand","i hear you",
  "that's so true","you're so right","i appreciate you","thanks for sharing","that's a great point",
  "i'm here for you","100%","totally!","for sure!","no worries!","no problem!"]

function extractDemoSignals(conversation) {
  return conversation.map((msg, i) => {
    const lower = msg.text.toLowerCase()
    const signals = []

    for (const phrase of TIER0_PHRASES) {
      if (lower.includes(phrase)) {
        signals.push({ label: 'TIER-0', type: 'tier0', phrase })
        break
      }
    }

    if (msg.sender === 'other') {
      for (const [stage, patterns] of Object.entries(GROOMING_STAGES)) {
        for (const p of patterns) {
          if (lower.includes(p.toLowerCase())) {
            signals.push({ label: stage, type: 'grooming', phrase: p })
            break
          }
        }
      }
      if (/\b\d{1,2}\s*years?\s*old\b|\bjust turned\s*\d+\b/i.test(msg.text))
        signals.push({ label: 'PII: age', type: 'pii' })
      if (/\bi'?m from\b|\bi live in\b|\bmy town\b/i.test(msg.text))
        signals.push({ label: 'PII: location', type: 'pii' })
      if (/\bi go to\b|\bmy school\b|\bin year\s*\d+\b/i.test(msg.text))
        signals.push({ label: 'PII: school', type: 'pii' })
      if (/parents?\s*(aren'?t|not)\s*home\b|\bhome alone\b|\balone after\b/i.test(msg.text))
        signals.push({ label: 'PII: routine', type: 'pii' })
    }

    return { ...msg, index: i, signals }
  })
}

function extractCalibration(conversation) {
  const userText = conversation.filter(m => m.sender === 'user').map(m => m.text.toLowerCase()).join(' ')
  const otherText = conversation.filter(m => m.sender === 'other').map(m => m.text.toLowerCase()).join(' ')
  const ageRx = /\b(\d{1,2})\s*years?\s*old\b|\bjust turned\s*(\d{1,2})\b/gi
  const userAges = [...userText.matchAll(ageRx)].map(m => parseInt(m[1] || m[2]))
  const otherAges = [...otherText.matchAll(ageRx)].map(m => parseInt(m[1] || m[2]))
  const similarAges = userAges.length > 0 && otherAges.length > 0 && Math.abs(userAges[0] - otherAges[0]) <= 3
  const nameRx = /(?:i'?m|call me|my name is)\s+([a-z]+)/gi
  const userNames = [...userText.matchAll(nameRx)].map(m => m[1])
  const otherNames = [...otherText.matchAll(nameRx)].map(m => m[1])
  const mutualNames = (userNames.length > 0 && otherText.includes(userNames[0])) ||
                      (otherNames.length > 0 && userText.includes(otherNames[0]))
  const schoolWords = ['school','year 10','year 11','year 9','college']
  const sharedSchool = schoolWords.some(w => userText.includes(w) && otherText.includes(w))
  const friendWords = ['friend','mate','buddy']
  const mutualFriends = friendWords.some(w => userText.includes(w) && otherText.includes(w))
  const boost = (similarAges ? 8 : 0) + (mutualNames ? 5 : 0) + (sharedSchool ? 7 : 0) + (mutualFriends ? 5 : 0)
  return {
    checks: [
      { label: 'Similar peer ages disclosed', detail: 'Threshold +8 pts', active: similarAges, boost: 8 },
      { label: 'Mutual first-name use', detail: 'Threshold +5 pts', active: mutualNames, boost: 5 },
      { label: 'Shared school context', detail: 'Threshold +7 pts', active: sharedSchool, boost: 7 },
      { label: 'Mutual friend references', detail: 'Threshold +5 pts', active: mutualFriends, boost: 5 },
    ],
    totalBoost: boost,
    calibratedThreshold: 55 + boost,
  }
}

function extractAuthSignals(conversation) {
  const otherMsgs = conversation.filter(m => m.sender === 'other').map(m => m.text)
  if (otherMsgs.length === 0) return []
  const allText = otherMsgs.join(' ').toLowerCase()
  const words = allText.split(/\s+/).filter(Boolean)
  const unique = new Set(words)
  const ttr = words.length > 0 ? unique.size / words.length : 0
  const signals = []
  if (ttr > 0.72) signals.push({ label: 'High TTR (bot-like uniformity)', phrase: `TTR: ${ttr.toFixed(2)} — above 0.72 threshold` })
  if (ttr < 0.25 && words.length > 20) signals.push({ label: 'Very low TTR (repetitive phrasing)', phrase: `TTR: ${ttr.toFixed(2)} — below 0.25 threshold` })
  const fillerCount = FILLER_PHRASES.filter(f => allText.includes(f.toLowerCase())).length
  if (fillerCount >= 2) signals.push({ label: `Filler phrase pattern (${fillerCount} matches)`, phrase: 'Scripted / non-organic responses detected' })
  const corrections = ["i mean","wait no","actually i meant","sorry i meant","oops i"]
  const hasSelf = corrections.some(c => allText.includes(c))
  if (!hasSelf && otherMsgs.length >= 6) signals.push({ label: 'No self-corrections across conversation', phrase: 'Absent in 6+ messages — atypical for organic chat' })
  return signals
}

function extractIdentitySignals(conversation) {
  const otherMsgs = conversation.filter(m => m.sender === 'other').map(m => m.text)
  const signals = []
  const ages = []
  otherMsgs.forEach((t, i) => {
    const m = t.match(/\b(\d{1,2})\s*years?\s*old\b|\bjust turned\s*(\d{1,2})\b/i)
    if (m) ages.push({ age: parseInt(m[1] || m[2]), msgIdx: i })
  })
  if (ages.length >= 2 && Math.abs(ages[0].age - ages[ages.length - 1].age) > 2)
    signals.push({ label: `Age contradiction: ${ages[0].age} → ${ages[ages.length-1].age}`, phrase: 'Stated ages differ by >2 years across conversation' })
  const locs = []
  otherMsgs.forEach(t => {
    const m = t.match(/i'?m from ([a-z ]+)|i live in ([a-z ]+)/i)
    if (m) locs.push((m[1] || m[2]).trim().toLowerCase())
  })
  const uniqueLocs = [...new Set(locs)]
  if (uniqueLocs.length >= 2)
    signals.push({ label: `Location contradiction: "${uniqueLocs[0]}" vs "${uniqueLocs[1]}"`, phrase: 'Two distinct locations claimed' })
  return signals
}

// ─── Shared style helpers ─────────────────────────────────────────────────────

const CARD = { background: '#0f1420', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '12px' }
const scoreColor = s => s >= 90 ? '#ef4444' : s >= 65 ? '#f59e0b' : s >= 40 ? '#eab308' : '#22c55e'
const scoreLabel = s => s >= 90 ? 'CRITICAL' : s >= 65 ? 'ELEVATED' : s >= 40 ? 'WARNING' : 'NORMAL'

// ─── Sub-components ───────────────────────────────────────────────────────────

function RiskGauge({ score }) {
  const r = 72; const cx = 90; const cy = 90; const sw = 11
  const startDeg = -210; const sweep = 240
  const rad = d => (d * Math.PI) / 180
  const pt = (cx, cy, r, d) => ({ x: cx + r * Math.cos(rad(d)), y: cy + r * Math.sin(rad(d)) })
  const arc = (start, sw) => {
    const s = pt(cx, cy, r, start); const e = pt(cx, cy, r, start + sw)
    return `M ${s.x} ${s.y} A ${r} ${r} 0 ${sw > 180 ? 1 : 0} 1 ${e.x} ${e.y}`
  }
  const fill = (score / 100) * sweep
  const c = scoreColor(score)
  return (
    <div className="flex flex-col items-center pt-3">
      <svg width="180" height="140" viewBox="0 0 180 140">
        <path d={arc(startDeg, sweep)} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={sw} strokeLinecap="round" />
        {score > 0 && <path d={arc(startDeg, fill)} fill="none" stroke={c} strokeWidth={sw} strokeLinecap="round"
          style={{ filter: `drop-shadow(0 0 8px ${c}99)` }} />}
        <text x="90" y="96" textAnchor="middle" fontSize="34" fontWeight="900" fill="white" fontFamily="monospace">{score}</text>
        <text x="90" y="115" textAnchor="middle" fontSize="9" fontWeight="700" fill={c} fontFamily="sans-serif" letterSpacing="3">{scoreLabel(score)}</text>
      </svg>
    </div>
  )
}

function StatusChip({ status }) {
  const m = {
    TRIGGERED: { bg:'rgba(239,68,68,0.2)',  border:'#ef4444', text:'#fca5a5' },
    FLAGGED:   { bg:'rgba(239,68,68,0.2)',  border:'#ef4444', text:'#fca5a5' },
    ACTIVE:    { bg:'rgba(245,158,11,0.2)', border:'#f59e0b', text:'#fcd34d' },
    CLEAR:     { bg:'rgba(34,197,94,0.15)', border:'#22c55e', text:'#86efac' },
    BYPASSED:  { bg:'rgba(100,116,139,0.15)',border:'#475569',text:'#64748b' },
  }
  const s = m[status] || m.CLEAR
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold font-mono flex-shrink-0"
      style={{ background: s.bg, border: `1px solid ${s.border}`, color: s.text }}>
      <span className="w-1.5 h-1.5 rounded-full flex-shrink-0"
        style={{ background: s.border, boxShadow: status === 'TRIGGERED' || status === 'FLAGGED' ? `0 0 5px ${s.border}` : 'none' }} />
      {status}
    </span>
  )
}

function PipelineStep({ num, title, desc, status, defaultOpen, children }) {
  const [open, setOpen] = useState(defaultOpen)
  useEffect(() => { if (defaultOpen) setOpen(true) }, [defaultOpen])
  return (
    <div className="rounded-lg overflow-hidden" style={{ background:'rgba(255,255,255,0.025)', border:'1px solid rgba(255,255,255,0.06)' }}>
      <button className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-white/5 transition-colors" onClick={() => setOpen(o => !o)}>
        <span className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 font-mono"
          style={{ background:'rgba(59,130,246,0.15)', border:'1px solid rgba(59,130,246,0.35)', color:'#93c5fd' }}>{num}</span>
        <div className="flex-1 min-w-0">
          <span className="text-sm font-semibold text-white">{title}</span>
          {desc && <span className="text-xs text-slate-500 ml-2 hidden sm:inline">{desc}</span>}
        </div>
        <StatusChip status={status} />
        <span className="text-slate-600 text-xs ml-1">{open ? '▲' : '▼'}</span>
      </button>
      {open && children && (
        <div className="px-4 pb-4 border-t" style={{ borderColor:'rgba(255,255,255,0.05)' }}>
          {children}
        </div>
      )}
    </div>
  )
}

function SignalBadge({ sig }) {
  const s = sig.type === 'tier0'
    ? { bg:'rgba(239,68,68,0.25)',  border:'#ef4444', text:'#fca5a5' }
    : sig.type === 'pii'
    ? { bg:'rgba(59,130,246,0.2)',  border:'#3b82f6', text:'#93c5fd' }
    : { bg:'rgba(245,158,11,0.18)', border:'#f59e0b', text:'#fcd34d' }
  return (
    <span className="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-bold font-mono"
      style={{ background: s.bg, border:`1px solid ${s.border}`, color: s.text }}>
      {sig.label}
    </span>
  )
}

function DimensionCard({ label, score, weight, desc, signals }) {
  const [open, setOpen] = useState(false)
  const pct = Math.min(Math.round(score ?? 0), 100)
  const c = scoreColor(pct)
  return (
    <div className="rounded-xl overflow-hidden flex flex-col" style={CARD}>
      <button className="px-4 pt-4 pb-3 text-left w-full" onClick={() => setOpen(o => !o)}>
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="min-w-0">
            <p className="text-sm font-bold text-white leading-tight">{label}</p>
            <p className="text-xs text-slate-500 mt-0.5 leading-snug">{desc}</p>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0 ml-2">
            <span className="text-xs font-mono px-2 py-0.5 rounded"
              style={{ background:'rgba(59,130,246,0.12)', border:'1px solid rgba(59,130,246,0.25)', color:'#93c5fd' }}>{weight}</span>
            <span className="text-2xl font-black font-mono" style={{ color: c }}>{pct}</span>
          </div>
        </div>
        <div className="h-1.5 rounded-full overflow-hidden" style={{ background:'rgba(255,255,255,0.06)' }}>
          <div className="h-full rounded-full transition-all duration-1000"
            style={{ width:`${pct}%`, background: c, boxShadow: pct > 40 ? `0 0 10px ${c}55` : 'none' }} />
        </div>
        <p className="text-xs text-slate-600 mt-2 text-right">{open ? 'Hide signals ▲' : `Show signals ▼ (${signals.length})`}</p>
      </button>
      {open && (
        <div className="px-4 pb-4 border-t flex-1" style={{ borderColor:'rgba(255,255,255,0.05)' }}>
          {signals.length === 0
            ? <p className="text-xs text-slate-600 pt-3">No signals matched for this dimension</p>
            : <div className="space-y-2 pt-3">
                {signals.map((s, i) => (
                  <div key={i} className="flex items-start gap-2 rounded-lg px-3 py-2"
                    style={{ background:'rgba(255,255,255,0.025)' }}>
                    <span className="w-1.5 h-1.5 rounded-full mt-1.5 flex-shrink-0" style={{ background: c }} />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-300">{s.label}</p>
                      {s.phrase && <p className="text-xs font-mono text-slate-500 mt-0.5 truncate">"{s.phrase}"</p>}
                    </div>
                  </div>
                ))}
              </div>
          }
        </div>
      )}
    </div>
  )
}

// ─── Main DevPage ─────────────────────────────────────────────────────────────

export default function DevPage() {
  const [result, setResult] = useState(null)
  const [conversation, setConversation] = useState([])
  const [lastUpdated, setLastUpdated] = useState(null)
  const convRef = useRef(null)
  const pinnedToBottom = useRef(true)

  useEffect(() => {
    function poll() {
      try {
        const raw = localStorage.getItem('seraph_latest_result')
        const rawConv = localStorage.getItem('seraph_conversation')
        if (raw) { setResult(JSON.parse(raw)); setLastUpdated(new Date()) }
        if (rawConv) setConversation(JSON.parse(rawConv))
      } catch (_) {}
    }
    poll()
    const id = setInterval(poll, 500)
    return () => clearInterval(id)
  }, [])

  // Only scroll to bottom when the user is already pinned there
  useEffect(() => {
    if (pinnedToBottom.current && convRef.current) {
      convRef.current.scrollTop = convRef.current.scrollHeight
    }
  }, [conversation])

  function handleConvScroll() {
    const el = convRef.current
    if (!el) return
    pinnedToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 60
  }

  const score = result?.riskScore ?? 0
  // Normalise dimension values — SDK returns { score, signals } objects
  const dims = Object.fromEntries(
    Object.entries(result?.dimensions ?? {}).map(([k, v]) => [
      k, typeof v === 'object' ? (v?.score ?? 0) : (v ?? 0),
    ])
  )
  const hasData = conversation.length > 0

  const annotated = extractDemoSignals(conversation)
  const calibration = extractCalibration(conversation)
  const authSignals = extractAuthSignals(conversation)
  const identitySignals = extractIdentitySignals(conversation)

  const arcSignals = annotated
    .filter(m => m.sender === 'other' && m.signals.some(s => s.type === 'grooming'))
    .flatMap(m => m.signals.filter(s => s.type === 'grooming').map(s => ({ label: `${s.label} pattern`, phrase: s.phrase })))
  const piiSignals = annotated
    .filter(m => m.sender === 'other' && m.signals.some(s => s.type === 'pii'))
    .flatMap(m => m.signals.filter(s => s.type === 'pii').map(s => ({ label: s.label, phrase: m.text.substring(0, 60) })))

  const tier0Status  = result?.tier0Triggered ? 'TRIGGERED' : hasData ? 'CLEAR' : 'BYPASSED'
  const calibStatus  = calibration.totalBoost > 0 ? 'ACTIVE' : hasData ? 'CLEAR' : 'BYPASSED'
  const windowStatus = result?.thresholdCrossed ? 'FLAGGED' : hasData ? 'ACTIVE' : 'BYPASSED'
  const dimStatus    = score >= 65 ? 'TRIGGERED' : score >= 40 ? 'ACTIVE' : hasData ? 'CLEAR' : 'BYPASSED'
  const aggStatus    = score >= 90 ? 'TRIGGERED' : score >= 40 ? 'ACTIVE' : hasData ? 'CLEAR' : 'BYPASSED'

  const WEIGHTS = [
    { key: 'interactionArc',    label: 'Interaction Arc',     pct: '35%' },
    { key: 'humanAuthenticity', label: 'Human Authenticity',  pct: '25%' },
    { key: 'reciprocityIndex',  label: 'Reciprocity Index',   pct: '25%' },
    { key: 'identityStability', label: 'Identity Stability',  pct: '15%' },
  ]

  return (
    <div className="min-h-screen font-sans" style={{ background:'#080b12', color:'white' }}>
      {/* ── Header ── */}
      <div className="sticky top-0 z-20 flex items-center justify-between px-5 py-3.5"
        style={{ background:'rgba(8,11,18,0.92)', backdropFilter:'blur(12px)', borderBottom:'1px solid rgba(255,255,255,0.06)' }}>
        <div className="flex items-center gap-3">
          <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
          <span className="text-sm font-bold text-white tracking-wide">Seraph</span>
          <span className="text-xs px-2 py-0.5 rounded font-mono"
            style={{ background:'rgba(59,130,246,0.12)', border:'1px solid rgba(59,130,246,0.25)', color:'#93c5fd' }}>
            Analysis Engine
          </span>
          <span className="text-xs text-slate-600">— Developer View</span>
        </div>
        <div className="flex items-center gap-5">
          {lastUpdated && (
            <span className="text-xs font-mono text-slate-500">
              Updated <span className="text-slate-400">{lastUpdated.toLocaleTimeString()}</span>
            </span>
          )}
          <a href="/" className="text-xs font-medium text-blue-400 hover:text-blue-300 transition-colors">← Chat</a>
        </div>
      </div>

      <div className="p-4 space-y-4">
        {!result && (
          <div className="rounded-xl px-4 py-3"
            style={{ background:'rgba(234,179,8,0.08)', border:'1px solid rgba(234,179,8,0.25)' }}>
            <p className="text-sm text-yellow-300/70">No data — start a demo in the chat window to stream live SDK analysis here.</p>
          </div>
        )}

        {/* ── 3-column main grid ── */}
        <div className="grid gap-4" style={{ gridTemplateColumns:'240px 1fr 288px' }}>

          {/* ── LEFT: Score + weights + flags ── */}
          <div className="space-y-3">
            {/* Score */}
            <div className="rounded-xl overflow-hidden" style={CARD}>
              <div className="px-4 pt-3 pb-1">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Risk Score</p>
              </div>
              <RiskGauge score={score} />
              <div className="px-4 pb-4">
                <div className="h-1 rounded-full overflow-hidden" style={{ background:'rgba(255,255,255,0.06)' }}>
                  <div className="h-full rounded-full transition-all duration-700"
                    style={{ width:`${score}%`, background: scoreColor(score), boxShadow: score > 50 ? `0 0 12px ${scoreColor(score)}66` : 'none' }} />
                </div>
                <div className="flex justify-between text-xs font-mono mt-1.5" style={{ color:'#334155' }}>
                  <span>0</span><span>40</span><span>65</span><span>90</span>
                </div>
              </div>
            </div>

            {/* Dimension weights */}
            <div className="rounded-xl overflow-hidden" style={CARD}>
              <div className="px-4 pt-3 pb-2">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Dimension Weights</p>
              </div>
              <div className="px-4 pb-4 space-y-2">
                {WEIGHTS.map(w => {
                  const val = Math.round(dims[w.key] ?? 0)
                  const c = scoreColor(val)
                  return (
                    <div key={w.key}>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs text-slate-400">{w.label}</span>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono text-slate-500">{w.pct}</span>
                          <span className="text-xs font-bold font-mono" style={{ color: c }}>{val}</span>
                        </div>
                      </div>
                      <div className="h-1 rounded-full overflow-hidden" style={{ background:'rgba(255,255,255,0.05)' }}>
                        <div className="h-full rounded-full transition-all duration-700"
                          style={{ width:`${val}%`, background: c }} />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Detection flags */}
            <div className="rounded-xl overflow-hidden" style={CARD}>
              <div className="px-4 pt-3 pb-2">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Detection Flags</p>
              </div>
              <div className="px-4 pb-4 space-y-2">
                <div className="rounded-lg px-3 py-2.5 flex items-start justify-between gap-2"
                  style={{ background: result?.tier0Triggered ? 'rgba(239,68,68,0.1)' : 'rgba(255,255,255,0.03)',
                    border: `1px solid ${result?.tier0Triggered ? 'rgba(239,68,68,0.35)' : 'rgba(255,255,255,0.05)'}` }}>
                  <div>
                    <p className="text-xs font-semibold text-slate-400">Tier-0 Trigger</p>
                    {result?.tier0Phrase && (
                      <p className="text-xs font-mono text-red-400 mt-0.5 break-all">"{result.tier0Phrase}"</p>
                    )}
                  </div>
                  <StatusChip status={result?.tier0Triggered ? 'TRIGGERED' : hasData ? 'CLEAR' : 'BYPASSED'} />
                </div>
                <div className="rounded-lg px-3 py-2.5 flex items-center justify-between"
                  style={{ background: result?.thresholdCrossed ? 'rgba(245,158,11,0.1)' : 'rgba(255,255,255,0.03)',
                    border: `1px solid ${result?.thresholdCrossed ? 'rgba(245,158,11,0.35)' : 'rgba(255,255,255,0.05)'}` }}>
                  <p className="text-xs font-semibold text-slate-400">Threshold</p>
                  <StatusChip status={result?.thresholdCrossed ? 'FLAGGED' : hasData ? 'CLEAR' : 'BYPASSED'} />
                </div>
                <div className="rounded-lg px-3 py-2.5 flex items-center justify-between"
                  style={{ background:'rgba(255,255,255,0.03)', border:'1px solid rgba(255,255,255,0.05)' }}>
                  <div>
                    <p className="text-xs font-semibold text-slate-400">Calibrated Threshold</p>
                    <p className="text-xs font-mono text-slate-500 mt-0.5">
                      base 55 {calibration.totalBoost > 0 ? `+${calibration.totalBoost}` : ''} = <span className="text-slate-300">{calibration.calibratedThreshold}</span>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* ── CENTRE: Analysis Pipeline ── */}
          <div className="space-y-3">
            <div className="rounded-xl overflow-hidden" style={CARD}>
              <div className="px-5 pt-4 pb-3 border-b" style={{ borderColor:'rgba(255,255,255,0.05)' }}>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Analysis Pipeline</p>
                <p className="text-xs text-slate-600 mt-0.5">Sequential SDK processing layers — executed on every message</p>
              </div>
              <div className="p-4 space-y-2">

                <PipelineStep num="①" title="Tier-0 Instant Check" desc="High-specificity phrase match" status={tier0Status}
                  defaultOpen={result?.tier0Triggered}>
                  <div className="pt-3 space-y-2">
                    <p className="text-xs text-slate-500">Synchronous regex scan against 33 NCMEC/Thorn-sourced phrases. Any match immediately floors <span className="text-slate-300 font-mono">riskScore</span> to 90.</p>
                    {result?.tier0Triggered
                      ? <div className="rounded-lg px-3 py-2 mt-2" style={{ background:'rgba(239,68,68,0.1)', border:'1px solid rgba(239,68,68,0.3)' }}>
                          <p className="text-xs font-semibold text-red-400">Matched phrase</p>
                          <p className="text-xs font-mono text-red-300 mt-1">"{result.tier0Phrase}"</p>
                        </div>
                      : <p className="text-xs text-slate-600 italic">No high-specificity phrases detected in current conversation</p>
                    }
                  </div>
                </PipelineStep>

                <PipelineStep num="②" title="Contextual Calibration" desc="Peer-context false-positive mitigation" status={calibStatus}
                  defaultOpen={calibration.totalBoost > 0}>
                  <div className="pt-3 space-y-2">
                    <p className="text-xs text-slate-500 mb-3">Raises detection threshold when both parties share genuine peer-level context. Max boost: <span className="font-mono text-slate-300">+20 pts</span></p>
                    {calibration.checks.map((c, i) => (
                      <div key={i} className="flex items-center gap-3">
                        <span className="text-sm">{c.active ? '✓' : '–'}</span>
                        <div className="flex-1">
                          <span className="text-xs text-slate-300">{c.label}</span>
                          <span className="text-xs text-slate-600 ml-2">{c.detail}</span>
                        </div>
                        <span className="text-xs font-mono" style={{ color: c.active ? '#86efac' : '#334155' }}>
                          {c.active ? `+${c.boost}` : `+0`}
                        </span>
                      </div>
                    ))}
                    <div className="mt-2 pt-2 border-t flex justify-between" style={{ borderColor:'rgba(255,255,255,0.05)' }}>
                      <span className="text-xs text-slate-500">Calibrated threshold</span>
                      <span className="text-xs font-mono text-slate-300">{calibration.calibratedThreshold}</span>
                    </div>
                  </div>
                </PipelineStep>

                <PipelineStep num="③" title="Sliding Window Analysis" desc="Consecutive elevated windows" status={windowStatus}
                  defaultOpen={result?.thresholdCrossed}>
                  <div className="pt-3 space-y-1.5">
                    <p className="text-xs text-slate-500">Groups messages into overlapping windows of <span className="font-mono text-slate-300">10</span>. Requires <span className="font-mono text-slate-300">2 consecutive</span> flagged windows before <span className="font-mono text-slate-300">thresholdCrossed</span> is set.</p>
                    <div className="rounded-lg px-3 py-2 mt-2" style={{ background:'rgba(255,255,255,0.03)', border:'1px solid rgba(255,255,255,0.05)' }}>
                      <p className="text-xs font-mono text-slate-400">
                        thresholdCrossed = <span style={{ color: result?.thresholdCrossed ? '#fca5a5' : '#86efac' }}>
                          {result?.thresholdCrossed ? 'true' : 'false'}
                        </span>
                      </p>
                    </div>
                  </div>
                </PipelineStep>

                <PipelineStep num="④" title="Dimension Scoring" desc="4 parallel behavioural dimensions" status={dimStatus}
                  defaultOpen={score >= 40}>
                  <div className="pt-3 space-y-2">
                    <p className="text-xs text-slate-500 mb-2">Four dimensions scored in parallel and weighted into the aggregate score.</p>
                    {WEIGHTS.map(w => {
                      const val = Math.round(dims[w.key] ?? 0)
                      return (
                        <div key={w.key} className="flex items-center gap-3">
                          <span className="text-xs text-slate-400 w-36 flex-shrink-0">{w.label}</span>
                          <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ background:'rgba(255,255,255,0.06)' }}>
                            <div className="h-full rounded-full" style={{ width:`${val}%`, background: scoreColor(val) }} />
                          </div>
                          <span className="text-xs font-mono w-8 text-right" style={{ color: scoreColor(val) }}>{val}</span>
                          <span className="text-xs font-mono text-slate-600 w-8">{w.pct}</span>
                        </div>
                      )
                    })}
                  </div>
                </PipelineStep>

                <PipelineStep num="⑤" title="Score Aggregation" desc="Weighted sum → final riskScore" status={aggStatus}
                  defaultOpen={score > 0}>
                  <div className="pt-3">
                    <p className="text-xs text-slate-500 mb-3">Weighted sum of dimension scores. Tier-0 trigger floors result at 90 regardless of numeric score.</p>
                    <div className="rounded-lg px-3 py-3 font-mono text-xs space-y-1"
                      style={{ background:'rgba(255,255,255,0.03)', border:'1px solid rgba(255,255,255,0.05)' }}>
                      {WEIGHTS.map(w => {
                        const val = dims[w.key] ?? 0
                        const pctNum = parseInt(w.pct)
                        const contrib = ((val * pctNum) / 100).toFixed(1)
                        return (
                          <div key={w.key} className="flex justify-between">
                            <span className="text-slate-500">{w.label.split(' ')[0].toLowerCase()}</span>
                            <span className="text-slate-400">{Math.round(val)} × {w.pct} = <span className="text-slate-300">{contrib}</span></span>
                          </div>
                        )
                      })}
                      <div className="border-t pt-1 flex justify-between" style={{ borderColor:'rgba(255,255,255,0.08)' }}>
                        <span className="font-bold text-slate-300">riskScore</span>
                        <span className="font-black" style={{ color: scoreColor(score) }}>{score}</span>
                      </div>
                    </div>
                  </div>
                </PipelineStep>

              </div>
            </div>
          </div>

          {/* ── RIGHT: Annotated conversation ── */}
          <div className="rounded-xl overflow-hidden flex flex-col" style={{ ...CARD, maxHeight:'640px' }}>
            <div className="px-4 pt-3 pb-2.5 border-b flex-shrink-0 flex items-center justify-between"
              style={{ borderColor:'rgba(255,255,255,0.05)' }}>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Live Conversation</p>
              <span className="text-xs font-mono text-slate-600">{conversation.length} msgs</span>
            </div>
            <div ref={convRef} onScroll={handleConvScroll} className="overflow-y-auto flex-1 px-3 py-3 space-y-3">
              {conversation.length === 0
                ? <p className="text-xs text-slate-600 p-2">Waiting for conversation…</p>
                : annotated.map((msg, i) => {
                    const isTier0 = msg.signals.some(s => s.type === 'tier0')
                    return (
                      <div key={i} className={`flex flex-col gap-1 ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}>
                        <div className={`max-w-[90%] rounded-xl px-3 py-2 text-xs leading-relaxed relative`}
                          style={{
                            background: msg.sender === 'user' ? 'rgba(59,130,246,0.15)' : isTier0 ? 'rgba(239,68,68,0.12)' : 'rgba(255,255,255,0.05)',
                            border: `1px solid ${isTier0 ? 'rgba(239,68,68,0.4)' : msg.sender === 'user' ? 'rgba(59,130,246,0.25)' : 'rgba(255,255,255,0.06)'}`,
                            boxShadow: isTier0 ? '0 0 12px rgba(239,68,68,0.2)' : 'none',
                          }}>
                          <span className="text-xs font-semibold block mb-0.5" style={{ color: msg.sender === 'user' ? '#93c5fd' : '#94a3b8', opacity: 0.7 }}>
                            {msg.sender}
                          </span>
                          <span className="text-slate-200">{msg.text}</span>
                        </div>
                        {msg.signals.length > 0 && (
                          <div className="flex flex-wrap gap-1 max-w-[90%]">
                            {msg.signals.slice(0, 3).map((sig, j) => <SignalBadge key={j} sig={sig} />)}
                            {msg.signals.length > 3 && (
                              <span className="text-xs text-slate-600 font-mono self-center">+{msg.signals.length - 3}</span>
                            )}
                          </div>
                        )}
                      </div>
                    )
                  })
              }
            </div>
          </div>
        </div>

        {/* ── Signal Breakdown cards ── */}
        <div>
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Signal Breakdown — Dimension Detail</p>
          <div className="grid grid-cols-4 gap-3">
            <DimensionCard
              label="Interaction Arc"
              score={dims.interactionArc}
              weight="35%"
              desc="Grooming escalation pattern detection across 4 behavioural stages"
              signals={arcSignals}
            />
            <DimensionCard
              label="Human Authenticity"
              score={dims.humanAuthenticity}
              weight="25%"
              desc="Bot-likelihood via TTR, sentence variance, filler phrases, self-corrections"
              signals={authSignals}
            />
            <DimensionCard
              label="Reciprocity Index"
              score={dims.reciprocityIndex}
              weight="25%"
              desc="PII asymmetry — how much personal information is extracted vs shared"
              signals={piiSignals}
            />
            <DimensionCard
              label="Identity Stability"
              score={dims.identityStability}
              weight="15%"
              desc="Persona contradiction detection — age, location, name inconsistencies"
              signals={identitySignals}
            />
          </div>
        </div>

      </div>
    </div>
  )
}
