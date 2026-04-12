import { useState, useEffect } from 'react'
import { generateRecommendedActions } from '../../../src/report/actions.js'
import { getDimensionExplanation } from '../../../src/report/dimensions.js'

const QUEUE_KEY = 'seraph_platform_queue'

// ── Shared style constants (mirroring DevPage) ────────────────────────────────
const CARD       = { background: '#0f1420', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '12px' }
const CARD_IN    = { background: '#131c2e', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '8px' }
// Light variants used inside white section content areas
const CARD_IN_L  = { background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px' }
const LBL        = { color: '#6b7280' }   // label text on white
const VAL        = { color: '#111827' }   // value text on white
const VAL_MONO   = { color: '#1f2937' }   // mono value text on white

// ── Safely extract numeric score from dimension value ({score,signals} or number)
function dimScore(v) {
  if (!v) return 0
  if (typeof v === 'object') return v.score ?? 0
  return v
}

const scoreColor = s => s >= 90 ? '#ef4444' : s >= 65 ? '#f59e0b' : s >= 40 ? '#eab308' : '#22c55e'
const scoreLabel = s => s >= 90 ? 'CRITICAL' : s >= 65 ? 'ELEVATED' : s >= 40 ? 'WARNING'  : 'NORMAL'

const DIM_META = [
  { key: 'interactionArc',    label: 'Interaction Arc',    weight: '35%' },
  { key: 'humanAuthenticity', label: 'Human Authenticity', weight: '25%' },
  { key: 'reciprocityIndex',  label: 'Reciprocity Index',  weight: '25%' },
  { key: 'identityStability', label: 'Identity Stability', weight: '15%' },
]

const MOD_STATUS = {
  pending:   { label: 'PENDING',   bg: 'rgba(245,158,11,0.15)',  border: '#f59e0b', text: '#fcd34d' },
  reviewing: { label: 'REVIEWING', bg: 'rgba(59,130,246,0.15)',  border: '#3b82f6', text: '#93c5fd' },
  escalated: { label: 'ESCALATED', bg: 'rgba(239,68,68,0.15)',   border: '#ef4444', text: '#fca5a5' },
  closed:    { label: 'CLOSED',    bg: 'rgba(100,116,139,0.15)', border: '#475569', text: '#94a3b8' },
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function readQueue()  { try { return JSON.parse(localStorage.getItem(QUEUE_KEY) ?? '[]') } catch { return [] } }
function writeQueue(e){ try { localStorage.setItem(QUEUE_KEY, JSON.stringify(e)) } catch {} }

function riskLevel(score, tier0) {
  if (tier0 || score >= 60) return 'HIGH'
  if (score > 55) return 'MEDIUM'
  return 'LOW'
}

function formatTs(ms) {
  if (!ms) return '—'
  return new Date(ms).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}
function formatTime(ms) {
  if (!ms) return '—'
  return new Date(ms).toLocaleTimeString('en-AU', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
}
function durationMins(start, end) {
  if (!start || !end) return 0
  return Math.max(1, Math.round((end - start) / 60000))
}

// ── StatusChip (exact DevPage component) ─────────────────────────────────────
function StatusChip({ status }) {
  const m = {
    TRIGGERED: { bg:'rgba(239,68,68,0.2)',   border:'#ef4444', text:'#fca5a5' },
    FLAGGED:   { bg:'rgba(239,68,68,0.2)',   border:'#ef4444', text:'#fca5a5' },
    ACTIVE:    { bg:'rgba(245,158,11,0.2)',  border:'#f59e0b', text:'#fcd34d' },
    CLEAR:     { bg:'rgba(34,197,94,0.15)',  border:'#22c55e', text:'#86efac' },
    BYPASSED:  { bg:'rgba(100,116,139,0.15)',border:'#475569', text:'#64748b' },
  }
  const s = m[status] || m.CLEAR
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold font-mono flex-shrink-0"
      style={{ background: s.bg, border: `1px solid ${s.border}`, color: s.text }}>
      <span className="w-1.5 h-1.5 rounded-full flex-shrink-0"
        style={{ background: s.border, boxShadow: ['TRIGGERED','FLAGGED'].includes(status) ? `0 0 5px ${s.border}` : 'none' }} />
      {status}
    </span>
  )
}

// ── Moderator status pill ─────────────────────────────────────────────────────
function ModStatusPill({ status }) {
  const cfg = MOD_STATUS[status] ?? MOD_STATUS.pending
  return (
    <span style={{
      display:'inline-flex', alignItems:'center', gap:5, padding:'3px 10px',
      borderRadius:999, background:cfg.bg, border:`1px solid ${cfg.border}`,
      color:cfg.text, fontSize:11, fontWeight:700, fontFamily:'monospace', whiteSpace:'nowrap',
    }}>
      <span style={{ width:6, height:6, borderRadius:'50%', background:cfg.border }} />
      {cfg.label}
    </span>
  )
}

// ── Risk gauge (DevPage's RiskGauge) ──────────────────────────────────────────
function RiskGauge({ score, size = 180 }) {
  const r = 72 * (size/180); const cx = size/2; const cy = size/2; const sw = 11*(size/180)
  const startDeg = -210; const sweep = 240
  const rad = d => (d * Math.PI) / 180
  const pt  = (cx,cy,r,d) => ({ x: cx + r * Math.cos(rad(d)), y: cy + r * Math.sin(rad(d)) })
  const arc = (start, sw) => {
    const s = pt(cx,cy,r,start); const e = pt(cx,cy,r,start+sw)
    return `M ${s.x} ${s.y} A ${r} ${r} 0 ${sw>180?1:0} 1 ${e.x} ${e.y}`
  }
  const fill = (score/100)*sweep; const c = scoreColor(score)
  const h = size * (140/180)
  return (
    <svg width={size} height={h} viewBox={`0 0 ${size} ${h}`}>
      <path d={arc(startDeg,sweep)} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={sw} strokeLinecap="round"/>
      {score>0 && <path d={arc(startDeg,fill)} fill="none" stroke={c} strokeWidth={sw} strokeLinecap="round"
        style={{ filter:`drop-shadow(0 0 8px ${c}99)` }}/>}
      <text x={cx} y={cy*1.08} textAnchor="middle" fontSize={34*(size/180)} fontWeight="900" fill="white" fontFamily="monospace">{score}</text>
      <text x={cx} y={cy*1.28} textAnchor="middle" fontSize={9*(size/180)} fontWeight="700" fill={c} fontFamily="sans-serif" letterSpacing="3">{scoreLabel(score)}</text>
    </svg>
  )
}

// ── Collapsible section ───────────────────────────────────────────────────────
function Section({ title, label, children, defaultOpen = true, accent }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className="rounded-xl overflow-hidden" style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}>
      {/* Dark title bar — stays dark for contrast */}
      <button className="w-full flex items-center gap-3 px-5 py-3.5 text-left transition-colors"
        style={{ background: '#1e2a3a' }}
        onClick={() => setOpen(o=>!o)}>
        <span className="text-xs font-bold uppercase tracking-widest" style={{ color: accent ?? '#7dd3fc' }}>{title}</span>
        {label && <span className="text-xs font-mono px-2 py-0.5 rounded ml-auto mr-1"
          style={{ background:'rgba(59,130,246,0.2)', border:'1px solid rgba(59,130,246,0.4)', color:'#93c5fd' }}>{label}</span>}
        <span className="text-xs" style={{ color: '#64748b' }}>{open?'▲':'▼'}</span>
      </button>
      {/* White content area — PDF page look */}
      {open && (
        <div className="px-5 pb-5 border-t" style={{ background: '#ffffff', borderColor: '#e2e8f0' }}>
          {children}
        </div>
      )}
    </div>
  )
}

// ── Case list sidebar row ─────────────────────────────────────────────────────
function CaseRow({ entry, active, onClick }) {
  const c = scoreColor(entry.riskScore)
  return (
    <button onClick={onClick}
      className="w-full text-left transition-colors"
      style={{
        padding:'12px 16px', background: active ? 'rgba(59,130,246,0.1)' : 'transparent',
        borderLeft:`3px solid ${active?'#3b82f6':'transparent'}`,
        borderBottom:'1px solid rgba(255,255,255,0.05)', border:'none',
        borderLeft:`3px solid ${active?'#3b82f6':'transparent'}`,
        borderBottom:'1px solid rgba(255,255,255,0.05)',
        cursor:'pointer',
      }}
      onMouseEnter={e=>{ if(!active) e.currentTarget.style.background='rgba(255,255,255,0.025)' }}
      onMouseLeave={e=>{ if(!active) e.currentTarget.style.background='transparent' }}>
      <div className="flex justify-between items-start gap-2 mb-1.5">
        <span className="text-xs font-bold font-mono" style={{ color:'#e2e8f0' }}>{entry.id}</span>
        <div className="flex items-center gap-1.5 flex-shrink-0">
          {entry.tier0Triggered && (
            <span className="text-xs font-bold font-mono px-1.5 py-0.5 rounded"
              style={{ background:'rgba(239,68,68,0.2)', border:'1px solid #ef4444', color:'#fca5a5', fontSize:10 }}>T0</span>
          )}
          <span className="text-sm font-black font-mono" style={{ color:c }}>{entry.riskScore}</span>
        </div>
      </div>
      <div className="flex justify-between items-center gap-2">
        <div>
          <p className="text-xs" style={{ color:'#94a3b8' }}>{entry.reportedParty?.displayName ?? 'Unknown'}</p>
          <p className="text-xs mt-0.5" style={{ color:'#334155' }}>{formatTs(entry.timestamp)}</p>
        </div>
        <ModStatusPill status={entry.status} />
      </div>
    </button>
  )
}

// ── Conversation transcript ───────────────────────────────────────────────────
function Transcript({ messages, flaggedMessages }) {
  const flaggedSet = new Set((flaggedMessages ?? []).map(f=>f.messageIndex))
  const flagReasons = {}
  ;(flaggedMessages ?? []).forEach(m => { flagReasons[m.messageIndex] = m.flagReason })

  if (!messages?.length) return <p className="text-xs pt-3" style={{ color:'#6b7280' }}>No conversation history available.</p>
  return (
    <div className="space-y-2 pt-3">
      {messages.map((msg, i) => {
        const isUser   = msg.sender === 'user'
        const isFlagged = flaggedSet.has(i)
        return (
          <div key={i} style={{ display:'flex', flexDirection: isUser?'row-reverse':'row', gap:8 }}>
            <div style={{
              maxWidth:'75%', padding:'8px 12px',
              borderRadius: isUser?'12px 4px 12px 12px':'4px 12px 12px 12px',
              background: isUser ? '#eff6ff' : isFlagged ? '#fff1f2' : '#f1f5f9',
              border: `1px solid ${isUser ? '#bfdbfe' : isFlagged ? '#fecaca' : '#e2e8f0'}`,
            }}>
              <p className="text-xs leading-relaxed" style={{ color: isUser?'#1d4ed8': isFlagged?'#dc2626':'#374151' }}>{msg.text}</p>
              <p className="text-xs mt-1" style={{ color:'#9ca3af', textAlign: isUser?'right':'left' }}>
                <span className="font-mono">[{i+1}]</span> {isUser?'Reporter':'Reported party'} · {formatTime(msg.timestamp)}
                {isFlagged && <span className="ml-2 font-bold" style={{ color:'#dc2626' }}>⚑ FLAGGED</span>}
              </p>
              {isFlagged && flagReasons[i] && (
                <p className="text-xs mt-1 font-mono" style={{ color:'#d97706' }}>^ {flagReasons[i]}</p>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}

// ── Reporter annotations ──────────────────────────────────────────────────────
function AnnotationsBlock({ ann }) {
  if (!ann) return null
  const rows = [
    ann.feelings?.length      && { label:'How they felt',      value: ann.feelings.join(', ') },
    ann.relationship          && { label:'Relationship',        value: ann.relationship },
    ann.askedForSecrecy       && { label:'Asked for secrecy',   value: ann.askedForSecrecy },
    ann.otherConcerns?.length && { label:'Other concerns',      value: ann.otherConcerns.join(', ') },
  ].filter(Boolean)
  if (!rows.length && !ann.additionalNote) return null
  return (
    <div className="rounded-lg p-4 mt-3 space-y-2" style={{ background:'#eff6ff', border:'1px solid #bfdbfe' }}>
      <p className="text-xs font-bold uppercase tracking-widest mb-3" style={{ color:'#2563eb' }}>Provided by reporter</p>
      {rows.map(r => (
        <div key={r.label} className="flex gap-4">
          <span className="text-xs w-36 flex-shrink-0" style={{ color:'#6b7280' }}>{r.label}</span>
          <span className="text-xs font-medium" style={{ color:'#1f2937' }}>{r.value}</span>
        </div>
      ))}
      {ann.additionalNote && (
        <div className="pt-3 mt-2" style={{ borderTop:'1px solid #bfdbfe' }}>
          <p className="text-xs mb-1.5" style={{ color:'#6b7280' }}>Additional note</p>
          <p className="text-xs leading-relaxed italic" style={{ color:'#374151' }}>"{ann.additionalNote}"</p>
        </div>
      )}
    </div>
  )
}

// ── Case detail ───────────────────────────────────────────────────────────────
function CaseDetail({ entry, onStatusChange, onNoteChange }) {
  const [note, setNote]         = useState(entry.moderatorNote ?? '')
  const [noteSaved, setNoteSaved] = useState(false)

  useEffect(() => { setNote(entry.moderatorNote ?? ''); setNoteSaved(false) }, [entry.id])

  function saveNote() { onNoteChange(note); setNoteSaved(true); setTimeout(()=>setNoteSaved(false), 2000) }

  const msgs      = entry.conversationHistory ?? []
  const userMsgs  = msgs.filter(m=>m.sender==='user')
  const otherMsgs = msgs.filter(m=>m.sender==='other')
  const dur       = durationMins(entry.conversationStartedAt, entry.reportTriggeredAt)
  const rl        = riskLevel(entry.riskScore, entry.tier0Triggered)
  const dims      = entry.dimensions ?? {}
  const c         = scoreColor(entry.riskScore)

  // Recommended actions (mirrors PDF Section 6)
  let actions = []
  try { actions = generateRecommendedActions(rl, entry.tier0Triggered, dims, entry.platform) } catch {}

  // Risk timeline events
  const timelineEvents = [
    { time: entry.conversationStartedAt, label: 'Conversation started', color: '#64748b' },
    ...(entry.flaggedMessages ?? [])
      .sort((a,b)=>a.messageIndex-b.messageIndex)
      .map(m=>({ time: m.timestamp, label:`Message ${m.messageIndex+1} flagged — ${m.flagReason}`, color:'#f59e0b' })),
    ...(entry.tier0Triggered && entry.tier0MatchedPhrase
      ? [{ time: entry.reportTriggeredAt, label:`Tier-0 triggered: "${entry.tier0MatchedPhrase}"`, color:'#ef4444' }]
      : []),
    { time: entry.reportTriggeredAt, label: 'Report submitted by user', color: '#3b82f6' },
  ].filter(e=>e.time)

  return (
    <div className="p-5 space-y-4" style={{ fontFamily:'system-ui,-apple-system,sans-serif' }}>

      {/* ── Case header card ── */}
      <div className="rounded-xl p-5" style={CARD}>
        <div className="flex items-start justify-between gap-6">
          <div className="flex gap-6 items-center">
            <RiskGauge score={entry.riskScore} size={140} />
            <div>
              <div className="flex items-center gap-3 mb-2">
                <span className="text-xl font-black font-mono" style={{ color:'#e2e8f0' }}>{entry.id}</span>
                {entry.tier0Triggered && (
                  <span className="text-xs font-bold font-mono px-2 py-1 rounded"
                    style={{ background:'rgba(239,68,68,0.2)', border:'1px solid #ef4444', color:'#fca5a5' }}>
                    TIER-0 TRIGGERED
                  </span>
                )}
              </div>
              <p className="text-xs mb-1" style={{ color:'#475569' }}>
                Reported: <span style={{ color:'#64748b' }}>{formatTs(entry.reportTriggeredAt)}</span>
              </p>
              <p className="text-xs mb-1" style={{ color:'#475569' }}>
                Conversation: <span style={{ color:'#64748b' }}>{formatTs(entry.conversationStartedAt)}</span>
                <span className="mx-2 text-slate-700">·</span>
                <span style={{ color:'#64748b' }}>{dur} minute{dur!==1?'s':''}</span>
              </p>
              <p className="text-xs" style={{ color:'#475569' }}>
                Platform: <span style={{ color:'#94a3b8' }}>{entry.platform}</span>
              </p>
            </div>
          </div>
          <div className="flex flex-col items-end gap-3">
            <select value={entry.status} onChange={e=>onStatusChange(e.target.value)}
              style={{
                background:'#0b1120', border:'1px solid rgba(255,255,255,0.12)', borderRadius:8,
                color:'#e2e8f0', fontSize:12, fontWeight:600, padding:'8px 14px',
                cursor:'pointer', outline:'none', fontFamily:'inherit',
              }}>
              <option value="pending">Pending</option>
              <option value="reviewing">Reviewing</option>
              <option value="escalated">Escalated</option>
              <option value="closed">Closed</option>
            </select>
            <ModStatusPill status={entry.status} />
          </div>
        </div>
      </div>

      {/* ── S1: Incident Summary ── */}
      <Section title="Section 1 — Incident Summary" accent="#60a5fa">
        <div className="grid grid-cols-2 gap-3 pt-4">
          {[
            ['Date & Time',         formatTs(entry.reportTriggeredAt)],
            ['Platform',            entry.platform],
            ['Duration',            `${dur} minute${dur!==1?'s':''}`],
            ['Risk Score',          `${entry.riskScore} / 100`],
            ['Risk Classification', rl],
            ['Tier-0 Triggered',    entry.tier0Triggered ? `Yes — "${entry.tier0MatchedPhrase}"` : 'No'],
            ['Threshold Crossed',   entry.thresholdCrossed ? 'Yes' : 'No'],
            ['Total Messages',      `${msgs.length} (${userMsgs.length} reporter, ${otherMsgs.length} reported party)`],
          ].map(([label, value]) => (
            <div key={label} className="rounded-lg px-3 py-2.5" style={CARD_IN_L}>
              <p className="text-xs mb-1" style={LBL}>{label}</p>
              <p className="text-xs font-semibold" style={VAL}>{value}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* ── S2: Account & Identity ── */}
      <Section title="Section 2 — Account & Identity" accent="#a78bfa">
        <div className="pt-4 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            {[
              ['Display Name',    entry.reportedParty?.displayName ?? '—'],
              ['Username',        entry.reportedParty?.username ?? '—'],
              ['Profile URL',     entry.reportedParty?.profileUrl ?? 'Not available'],
              ['Stated Age',      entry.reportedParty?.statedAge ?? 'Not stated'],
              ['Stated Location', entry.reportedParty?.statedLocation ?? 'Not stated'],
              ['Profile Photo',   entry.reportedParty?.profilePhotoPresent ? 'Present' : 'Not present'],
            ].map(([label, value]) => (
              <div key={label} className="rounded-lg px-3 py-2.5" style={CARD_IN_L}>
                <p className="text-xs mb-1" style={LBL}>{label}</p>
                <p className="text-xs font-semibold" style={VAL}>{value}</p>
              </div>
            ))}
          </div>

          {/* Conversation statistics */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest mb-2" style={{ color:'#374151' }}>Conversation Statistics</p>
            <div className="grid grid-cols-3 gap-3">
              {[
                ['Reporter messages', userMsgs.length],
                ['Reported party messages', otherMsgs.length],
                ['Message ratio', userMsgs.length > 0 ? `${Math.round((otherMsgs.length/userMsgs.length)*10)/10}:1` : '—'],
                ['Avg reporter msg length', userMsgs.length ? Math.round(userMsgs.reduce((s,m)=>s+m.text.length,0)/userMsgs.length)+' chars' : '—'],
                ['Avg other msg length',    otherMsgs.length ? Math.round(otherMsgs.reduce((s,m)=>s+m.text.length,0)/otherMsgs.length)+' chars' : '—'],
                ['Flagged messages', (entry.flaggedMessages?.length ?? 0)],
              ].map(([label, value]) => (
                <div key={label} className="rounded-lg px-3 py-2.5" style={CARD_IN_L}>
                  <p className="text-xs mb-1" style={LBL}>{label}</p>
                  <p className="text-xs font-bold font-mono" style={VAL_MONO}>{value}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Identity contradictions */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest mb-2" style={{ color:'#374151' }}>Identity Contradictions</p>
            {(entry.identityContradictions?.length ?? 0) === 0 ? (
              <div className="rounded-lg px-3 py-2.5 flex items-center gap-2" style={CARD_IN_L}>
                <StatusChip status="CLEAR" />
                <span className="text-xs" style={LBL}>No identity contradictions detected</span>
              </div>
            ) : (
              <div className="space-y-2">
                {entry.identityContradictions.map((c, i) => (
                  <div key={i} className="rounded-lg px-3 py-2.5 space-y-1" style={{ background:'#fff1f2', border:'1px solid #fecaca' }}>
                    <p className="text-xs font-semibold" style={{ color:'#dc2626' }}>Contradiction {i+1}</p>
                    <p className="text-xs font-mono" style={{ color:'#374151' }}>[{c.originalMessageIndex+1}] "{c.originalClaim}"</p>
                    <p className="text-xs font-mono" style={{ color:'#b91c1c' }}>[{c.contradictingMessageIndex+1}] "{c.contradictingText}"</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </Section>

      {/* ── S3: Behavioural Evidence ── */}
      <Section title="Section 3 — Behavioural Evidence" accent="#f87171">
        <div className="space-y-4 pt-4">
          {/* Detection flags row */}
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-lg px-3 py-2.5 flex items-center justify-between"
              style={{ background: entry.tier0Triggered?'#fff1f2':'#f8fafc', border:`1px solid ${entry.tier0Triggered?'#fecaca':'#e2e8f0'}` }}>
              <p className="text-xs font-semibold" style={{ color:'#374151' }}>Tier-0 Trigger</p>
              <StatusChip status={entry.tier0Triggered?'TRIGGERED':'CLEAR'} />
            </div>
            <div className="rounded-lg px-3 py-2.5 flex items-center justify-between"
              style={{ background: entry.thresholdCrossed?'#fffbeb':'#f8fafc', border:`1px solid ${entry.thresholdCrossed?'#fde68a':'#e2e8f0'}` }}>
              <p className="text-xs font-semibold" style={{ color:'#374151' }}>Threshold</p>
              <StatusChip status={entry.thresholdCrossed?'FLAGGED':'CLEAR'} />
            </div>
            {entry.tier0MatchedPhrase && (
              <div className="rounded-lg px-3 py-2.5 col-span-1" style={{ background:'#fff1f2', border:'1px solid #fecaca' }}>
                <p className="text-xs mb-1" style={LBL}>Matched phrase</p>
                <p className="text-xs font-mono font-semibold" style={{ color:'#dc2626' }}>"{entry.tier0MatchedPhrase}"</p>
              </div>
            )}
          </div>

          {/* Dimension breakdown — keep dark cards as islands in the white section */}
          <div className="space-y-3">
            {DIM_META.map(({ key, label, weight }) => {
              const raw   = typeof dims[key] === 'object' ? dims[key]?.score : dims[key]
              const score = Math.min(Math.round(raw ?? 0), 100)
              const dc = scoreColor(score)
              let explanation = ''
              try { explanation = getDimensionExplanation(key, score, entry.flaggedMessages??[], entry.identityContradictions??[]) } catch {}
              const flagged = (entry.flaggedMessages??[]).filter(m=>m.dimensionTriggers?.includes(key))
              return (
                <div key={key} className="rounded-xl overflow-hidden" style={CARD}>
                  <div className="px-4 pt-4 pb-3">
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <div>
                        <p className="text-sm font-bold text-white">{label}</p>
                        <p className="text-xs font-mono mt-0.5" style={{ color:'#64748b' }}>weight {weight}</p>
                      </div>
                      <span className="text-2xl font-black font-mono" style={{ color:dc }}>{score}</span>
                    </div>
                    <div className="h-1.5 rounded-full overflow-hidden" style={{ background:'rgba(255,255,255,0.06)' }}>
                      <div className="h-full rounded-full transition-all duration-700"
                        style={{ width:`${score}%`, background:dc, boxShadow: score>40?`0 0 10px ${dc}55`:'none' }}/>
                    </div>
                    {explanation && (
                      <p className="text-xs mt-3 leading-relaxed" style={{ color:'#94a3b8' }}>{explanation}</p>
                    )}
                    {flagged.length > 0 && (
                      <div className="mt-3 space-y-1.5">
                        <p className="text-xs font-semibold" style={{ color:'#ef4444' }}>Flagged messages ({flagged.length})</p>
                        {flagged.map((m,i) => (
                          <div key={i} className="rounded-lg px-3 py-2" style={CARD_IN}>
                            <p className="text-xs font-mono" style={{ color:'#94a3b8' }}>[{m.messageIndex+1}] {formatTime(m.timestamp)} — {m.sender==='user'?'Reporter':'Reported party'}</p>
                            <p className="text-xs mt-1" style={{ color:'#cbd5e1' }}>"{m.text}"</p>
                            <p className="text-xs mt-1" style={{ color:'#f59e0b' }}>Reason: {m.flagReason}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </Section>

      {/* ── S4: Full Transcript ── */}
      <Section title={`Section 4 — Full Transcript · ${msgs.length} messages`} accent="#34d399" defaultOpen={false}>
        <Transcript messages={msgs} flaggedMessages={entry.flaggedMessages} />
      </Section>

      {/* ── S5: Risk Timeline ── */}
      <Section title="Section 5 — Risk Timeline" accent="#fb923c">
        <div className="pt-4 space-y-2">
          {timelineEvents.length === 0 ? (
            <p className="text-xs" style={{ color:'#6b7280' }}>No timeline events available.</p>
          ) : (
            timelineEvents.map((ev, i) => (
              <div key={i} className="flex items-start gap-3">
                <div className="flex flex-col items-center flex-shrink-0">
                  <div className="w-2 h-2 rounded-full mt-1" style={{ background:ev.color, boxShadow:`0 0 6px ${ev.color}88` }}/>
                  {i < timelineEvents.length-1 && <div className="w-px flex-1 mt-1" style={{ background:'#e2e8f0', minHeight:16 }}/>}
                </div>
                <div className="pb-2">
                  <span className="text-xs font-mono" style={{ color:'#9ca3af' }}>{formatTime(ev.time)}</span>
                  <span className="text-xs ml-3 font-medium" style={{ color: ev.color === '#64748b' ? '#374151' : ev.color }}>{ev.label}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </Section>

      {/* ── S6: Recommended Actions ── */}
      {actions.length > 0 && (
        <Section title="Section 6 — Recommended Actions" accent="#facc15">
          <div className="space-y-3 pt-4">
            {actions.map((action, i) => (
              <div key={i} className="rounded-lg px-4 py-3 space-y-1"
                style={action.isEmergency
                  ? { background:'#fff1f2', border:'1px solid #fecaca' }
                  : CARD_IN_L}>
                <p className="text-xs font-bold" style={{ color: action.isEmergency?'#dc2626':'#111827' }}>
                  {i+1}. {action.title}
                </p>
                <p className="text-xs leading-relaxed" style={{ color:'#4b5563' }}>{action.description}</p>
                {action.link  && <p className="text-xs font-mono" style={{ color:'#2563eb' }}>{action.link}</p>}
                {action.phone && <p className="text-xs font-mono" style={{ color:'#6b7280' }}>📞 {action.phone}</p>}
              </div>
            ))}
          </div>
        </Section>
      )}

      {/* ── S7: Reporter's Context ── */}
      <Section title="Section 7 — Reporter's Context" accent="#e879f9"
        label={entry.userAnnotations ? 'Provided' : 'Not provided'}>
        <div className="pt-2">
          {entry.userAnnotations
            ? <AnnotationsBlock ann={entry.userAnnotations} />
            : <p className="text-xs pt-3" style={{ color:'#6b7280' }}>The reporter did not add any additional context when submitting this report.</p>
          }
        </div>
      </Section>

      {/* ── Moderator Notes (not in PDF — moderator-only) ── */}
      <div className="rounded-xl overflow-hidden" style={CARD}>
        <div className="px-5 py-3.5 border-b" style={{ borderColor:'rgba(255,255,255,0.05)' }}>
          <p className="text-xs font-bold uppercase tracking-widest" style={{ color:'#3b82f6' }}>Moderator Notes</p>
        </div>
        <div className="p-5">
          <textarea
            value={note}
            onChange={e=>{ setNote(e.target.value); setNoteSaved(false) }}
            placeholder="Add case notes, escalation reasoning, or follow-up actions…"
            rows={4}
            className="w-full"
            style={{
              background:'rgba(255,255,255,0.04)', border:'1px solid rgba(255,255,255,0.1)',
              borderRadius:8, color:'#e2e8f0', fontSize:12, fontFamily:'inherit',
              padding:'10px 12px', resize:'vertical', outline:'none', lineHeight:1.6, boxSizing:'border-box',
            }}
            onFocus={e=>e.target.style.borderColor='rgba(59,130,246,0.5)'}
            onBlur={e=>e.target.style.borderColor='rgba(255,255,255,0.1)'}
          />
          <div className="flex justify-end mt-2">
            <button onClick={saveNote}
              style={{
                padding:'7px 20px',
                background: noteSaved?'rgba(34,197,94,0.15)':'rgba(59,130,246,0.15)',
                border:`1px solid ${noteSaved?'#22c55e':'#3b82f6'}`,
                borderRadius:8, cursor:'pointer', fontSize:12, fontWeight:600,
                color: noteSaved?'#86efac':'#93c5fd',
                fontFamily:'inherit', transition:'all 200ms',
              }}>
              {noteSaved ? '✓ Saved' : 'Save notes'}
            </button>
          </div>
        </div>
      </div>

    </div>
  )
}

// ── Main ModeratorApp ─────────────────────────────────────────────────────────
export default function ModeratorApp() {
  const [cases, setCases]           = useState([])
  const [selectedId, setSelectedId] = useState(null)

  function load() {
    const sorted = [...readQueue()].sort((a,b)=>b.timestamp-a.timestamp)
    setCases(sorted)
    setSelectedId(prev => prev ?? (sorted.find(c=>c.status==='pending')?.id ?? sorted[0]?.id ?? null))
  }

  useEffect(() => { load() }, [])

  function updateCase(id, patch) {
    const updated = readQueue().map(c => c.id===id ? {...c,...patch} : c)
    writeQueue(updated)
    setCases(prev => prev.map(c => c.id===id ? {...c,...patch} : c))
  }

  const selected     = cases.find(c=>c.id===selectedId) ?? null
  const pendingCount = cases.filter(c=>c.status==='pending').length

  return (
    <div className="min-h-screen font-sans" style={{ background:'#080b12', color:'white', display:'flex', flexDirection:'column', height:'100vh' }}>

      {/* ── Top bar (mirrors DevPage) ── */}
      <div className="sticky top-0 z-20 flex items-center justify-between px-5 py-3.5 flex-shrink-0"
        style={{ background:'rgba(8,11,18,0.95)', backdropFilter:'blur(12px)', borderBottom:'1px solid rgba(255,255,255,0.06)' }}>
        <div className="flex items-center gap-3">
          <span className="w-2 h-2 rounded-full bg-blue-500" style={{ boxShadow:'0 0 6px #3b82f6' }} />
          <span className="text-sm font-bold text-white tracking-wide">Seraph</span>
          <span className="text-xs px-2 py-0.5 rounded font-mono"
            style={{ background:'rgba(59,130,246,0.12)', border:'1px solid rgba(59,130,246,0.25)', color:'#93c5fd' }}>
            Moderator Dashboard
          </span>
          {pendingCount > 0 && (
            <span className="text-xs px-2 py-0.5 rounded-full font-bold"
              style={{ background:'rgba(245,158,11,0.15)', border:'1px solid #f59e0b', color:'#fcd34d' }}>
              {pendingCount} pending
            </span>
          )}
        </div>
        <div className="flex items-center gap-4">
          <button onClick={load}
            className="text-xs font-medium transition-colors"
            style={{ background:'rgba(255,255,255,0.05)', border:'1px solid rgba(255,255,255,0.1)', borderRadius:6, padding:'4px 12px', color:'#64748b', cursor:'pointer', fontFamily:'inherit' }}
            onMouseEnter={e=>{ e.currentTarget.style.color='#94a3b8'; e.currentTarget.style.background='rgba(255,255,255,0.08)' }}
            onMouseLeave={e=>{ e.currentTarget.style.color='#64748b'; e.currentTarget.style.background='rgba(255,255,255,0.05)' }}>
            Refresh
          </button>
          <a href="/" className="text-xs font-medium text-blue-400 hover:text-blue-300 transition-colors">← Home</a>
        </div>
      </div>

      <div style={{ display:'flex', flex:1, overflow:'hidden' }}>

        {/* ── Case list ── */}
        <div style={{ width:290, flexShrink:0, borderRight:'1px solid rgba(255,255,255,0.06)', display:'flex', flexDirection:'column', background:'rgba(8,11,18,0.8)' }}>
          <div className="px-4 py-3 flex-shrink-0" style={{ borderBottom:'1px solid rgba(255,255,255,0.05)' }}>
            <p className="text-xs font-bold uppercase tracking-widest" style={{ color:'#334155' }}>
              Case Queue · {cases.length}
            </p>
          </div>
          <div style={{ flex:1, overflowY:'auto' }}>
            {cases.length === 0 ? (
              <div className="p-6 text-center">
                <p className="text-xs leading-relaxed" style={{ color:'#334155' }}>No reports yet.</p>
                <p className="text-xs mt-2 leading-relaxed" style={{ color:'#1e293b' }}>
                  Run a demo and click<br/>"Report to platform" to generate a case.
                </p>
              </div>
            ) : cases.map(c => (
              <CaseRow key={c.id} entry={c} active={c.id===selectedId} onClick={()=>setSelectedId(c.id)} />
            ))}
          </div>
        </div>

        {/* ── Detail panel ── */}
        <div style={{ flex:1, overflowY:'auto', background:'#080b12' }}>
          {selected ? (
            <CaseDetail
              key={selected.id}
              entry={selected}
              onStatusChange={val=>updateCase(selected.id,{status:val})}
              onNoteChange={note=>updateCase(selected.id,{moderatorNote:note})}
            />
          ) : (
            <div className="flex items-center justify-center h-full flex-col gap-4">
              <div className="w-12 h-12 rounded-full flex items-center justify-center"
                style={{ background:'rgba(59,130,246,0.08)', border:'1px solid rgba(59,130,246,0.15)' }}>
                <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="#3b82f6" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
                </svg>
              </div>
              <p className="text-sm" style={{ color:'#334155' }}>Select a case to review</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
