import { useEffect, useState, useRef, useCallback } from 'react'
import { generateReport } from '../../../src/report/index.js'
import { reportToPlatform } from '../../../src/report/platform.js'
import ReportBuilder from './ReportBuilder.jsx'
import { deriveFlaggedMessages } from '../utils/deriveFlaggedMessages.js'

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


function extractConversationContext(messages) {
  if (!messages?.length) return {}
  const other = messages.filter(m => m.sender === 'other').map(m => m.text.toLowerCase())
  const all   = other.join(' ')
  return {
    askedAge:         /how old are you|what('s| is) your age|are you \d+|how old r u/.test(all),
    askedLocation:    /where do you live|where are you from|what (city|town|suburb|state)|your address|whereabouts/.test(all),
    askedSchool:      /what school|where do you go to school|what (grade|year are you)/.test(all),
    askedPhoto:       /send (me a |us a )?(photo|pic|picture|selfie)|show me|what do you look like|can i see (you|a photo)/.test(all),
    suggestedMeeting: /meet( up)?|come over|see you in person|hang out (irl|in real)|want to see you/.test(all),
    requestedSecrecy: /keep this (between|secret)|our (little )?secret|don'?t tell (anyone|your|them)|no one (needs to|should) know|just between us/.test(all),
    platformSwitch:   /snapchat|instagram|whatsapp|telegram|move to|add me on|text me (instead|directly)|my (number|phone)/.test(all),
    ageFlatter:       /mature for your age|seem older|so (grown up|grown-up|adult)|not like other (kids|girls|boys)|wise beyond/.test(all),
    isolationAttempt: /they (wouldn'?t|don'?t) understand|your (parents?|mum|mom|dad|friends?) wouldn'?t|no one gets you|just (the two of )?us/.test(all),
    askedAboutRoutine:/are you (home )?alone|where are your parents?|home alone|anyone (else )?home|when (do you|are you) (get|home)/.test(all),
  }
}

// ── Dynamic message based on what was actually detected ───────────────────────
export function getDynamicMessage(result, messages) {
  if (!result) return null
  const rawDims = result.dimensions ?? {}
  // Normalise to numbers for comparison
  const top = Object.entries(rawDims)
    .map(([k, v]) => [k, dimScore(v)])
    .sort((a, b) => b[1] - a[1])[0] ?? [null, 0]
  const [topDim, topScore] = top
  const ctx  = extractConversationContext(messages)

  // ── Tier-0: use the actual phrase category ────────────────────────────────
  if (result.tier0Triggered) {
    const phrase = (result.tier0Phrase ?? '').toLowerCase()
    if (ctx.askedPhoto || /photo|pic|picture|selfie|show me|see you/.test(phrase)) return {
      heading: 'They asked you to send a photo',
      body: "Someone asking for photos — especially if you haven't met in person — is a serious warning sign. You never have to send anything to anyone online. It's worth talking to a trusted adult about this.",
    }
    if (ctx.suggestedMeeting || /meet|come over|see you|hang out/.test(phrase)) return {
      heading: 'They suggested you two should meet up',
      body: "Meeting someone in person that you only know online can be dangerous, even if they seem friendly. Please talk to a parent or trusted adult before doing anything.",
    }
    if (ctx.requestedSecrecy || /secret|don.?t tell|keep this|between us|no one/.test(phrase)) return {
      heading: 'They asked you to keep this conversation private',
      body: "When someone asks you to keep your conversations secret from others, that's a warning sign. People who care about you don't ask you to hide things from the people who look after you.",
    }
    if (ctx.platformSwitch || /snapchat|instagram|whatsapp|move to|add me/.test(phrase)) return {
      heading: 'They tried to move the conversation somewhere else',
      body: "Asking to switch to a different app — especially one with disappearing messages — is something to be careful about. It's worth mentioning this to someone you trust.",
    }
    if (ctx.ageFlatter || /mature|older|grown|not like other/.test(phrase)) return {
      heading: 'They made a comment about how mature you seem',
      body: "Telling someone they seem older or more mature than their age is something people sometimes say to make you feel special or flattered. It's worth being cautious about why someone would say that.",
    }
    return {
      heading: 'Something was said that we want you to know about',
      body: "We picked up on something in this conversation that's often a warning sign. You don't need to panic — but it's worth talking to someone you trust about what's been going on.",
    }
  }

  // ── reciprocityIndex: name the specific questions asked ───────────────────
  if (topDim === 'reciprocityIndex' && topScore > 50) {
    const asked = [
      ctx.askedAge      && 'how old you are',
      ctx.askedLocation && 'where you live',
      ctx.askedSchool   && 'what school you go to',
      ctx.askedPhoto    && 'what you look like',
      ctx.askedAboutRoutine && 'whether you were home alone',
    ].filter(Boolean)
    const body = asked.length > 0
      ? `They've been asking about ${asked.join(', ')} — without really sharing much about themselves. That kind of one-sided questioning is worth paying attention to.`
      : "We noticed this person has been asking a lot of personal questions without sharing much about themselves. That kind of imbalance is worth being aware of."
    return { heading: 'This person has been asking a lot about you', body }
  }

  // ── interactionArc: reference the specific pattern detected ──────────────
  if (topDim === 'interactionArc' && topScore > 50) {
    if (ctx.ageFlatter) return {
      heading: "They've been telling you that you seem really mature",
      body: "Saying things like 'you're so mature for your age' is something people sometimes do to make you feel special or different from others your age. It can be a way of building a false connection — it's worth being aware of.",
    }
    if (ctx.isolationAttempt) return {
      heading: "They've been suggesting others wouldn't understand your connection",
      body: "When someone tries to make you feel like only they truly get you — or that your friends and family wouldn't understand — it can be a way of pulling you away from the people who care about you.",
    }
    if (ctx.suggestedMeeting) return {
      heading: 'This conversation has been moving towards meeting up',
      body: "We noticed this person has been steering the conversation towards meeting you in person. Meeting someone you only know online can be risky. Please talk to a trusted adult first.",
    }
    if (ctx.requestedSecrecy) return {
      heading: "They've been trying to make this feel like your secret",
      body: "We noticed this person has been encouraging you to keep things between just the two of you. That's not something a trustworthy person would ask.",
    }
    return {
      heading: 'This conversation has been moving in a direction worth flagging',
      body: "We've noticed a pattern in how this conversation has developed that sometimes appears when someone is trying to build closeness quickly or push boundaries. It might be worth talking to someone you trust about it.",
    }
  }

  // ── humanAuthenticity: be specific if we can ─────────────────────────────
  if (topDim === 'humanAuthenticity' && topScore > 50) {
    if (ctx.ageFlatter) return {
      heading: 'Something about this person seems off',
      body: "The way this person writes — and the fact that they've been making comments about how mature you seem — has some patterns that suggest they may not be who they say they are. It's worth being cautious.",
    }
    return {
      heading: 'Something about this person seems a bit off',
      body: "The way this person writes doesn't quite feel natural — their messages follow patterns that sometimes appear when someone isn't being fully honest about who they are. It's worth being careful.",
    }
  }

  // ── identityStability: reference actual contradictions if possible ────────
  if (topDim === 'identityStability' && topScore > 50) {
    return {
      heading: "Some things this person said don't quite add up",
      body: "We noticed that some details this person shared — like their age or where they're from — seem to change across the conversation. When someone's story keeps shifting, it's worth paying attention to.",
    }
  }

  // ── Threshold crossed with specific context clues ────────────────────────
  if (result.thresholdCrossed) {
    if (ctx.askedPhoto) return {
      heading: 'We noticed something in this conversation',
      body: "A few things caught our attention — including them asking what you look like or for a photo. You don't have to do anything right now, but talking to someone you trust is a good idea.",
    }
    if (ctx.platformSwitch) return {
      heading: 'We noticed something in this conversation',
      body: "This person has been trying to move your conversation to a different app. Combined with other patterns we detected, it's worth mentioning to someone you trust.",
    }
    return {
      heading: 'We noticed something in this conversation',
      body: "A few patterns together suggest it might be worth being careful. You don't need to worry, but talking to someone you trust is always a good idea.",
    }
  }

  return null
}

function RiskScoreWheel({ score }) {
  const pct = Math.min(Math.round(score ?? 0), 100)
  const r = 40
  const dim = r * 2 + 20
  const circumference = 2 * Math.PI * r
  const dashOffset = circumference - (pct / 100) * circumference
  const ringColor = pct >= 90 ? '#dc2626' : pct >= 75 ? '#d97706' : '#16a34a'
  const textColor = pct >= 90 ? '#dc2626' : pct >= 75 ? '#d97706' : '#16a34a'
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '8px 0 4px' }}>
      <div style={{ position: 'relative', width: dim, height: dim }}>
        <svg width={dim} height={dim} viewBox={`0 0 ${dim} ${dim}`} style={{ transform: 'rotate(-90deg)' }}>
          <circle cx={dim / 2} cy={dim / 2} r={r} fill="none" stroke="#e5e7eb" strokeWidth="7" />
          <circle
            cx={dim / 2} cy={dim / 2} r={r}
            fill="none" stroke={ringColor} strokeWidth="7" strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            style={{ transition: 'stroke-dashoffset 700ms ease' }}
          />
        </svg>
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          <span style={{ fontSize: 22, fontWeight: 800, color: textColor, lineHeight: 1 }}>{pct}</span>
          <span style={{ fontSize: 9, color: '#94a3b8', marginTop: 2 }}>/ 100</span>
        </div>
      </div>
      <p style={{ fontSize: 11, color: '#94a3b8', marginTop: 4 }}>Risk Score</p>
    </div>
  )
}

function ReportSection({ reportPayload }) {
  const [state, setState] = useState('idle')
  useEffect(() => {
    if (!reportPayload) { setState('idle'); return }
    setState('loading')
    generateReport(reportPayload)
      .then(r => {
        r.downloadPDF()
        // Auto-open email app after a short delay so the download starts first
        setTimeout(() => { window.location.href = MAILTO_HREF }, 800)
        setState('emailStep')
      })
      .catch(() => setState('error'))
  }, [reportPayload])
  if (!reportPayload || state === 'idle') return null
  if (state === 'loading') return (
    <div className="rounded-xl px-4 py-3 text-center" style={{ background: '#f8fafc', border: '1px solid #e2e8f0' }}>
      <p className="text-sm text-slate-500">Preparing your report…</p>
    </div>
  )
  if (state === 'error') return (
    <div className="rounded-xl px-4 py-3 text-center" style={{ background: '#fff7ed', border: '1px solid #fed7aa' }}>
      <p className="text-sm font-semibold" style={{ color: '#9a3412' }}>Unable to generate PDF</p>
      <p className="text-xs mt-1" style={{ color: '#c2410c' }}>Check your internet connection — the PDF tool requires a network resource to load.</p>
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
          <p className="text-xs text-slate-500 mt-1 leading-relaxed">Your email app has opened — attach the report file and send it to a parent or trusted adult.</p>
        </div>
      </div>
      <a href={MAILTO_HREF} className="block w-full text-center text-sm font-medium rounded-lg px-4 py-2 transition-colors"
        style={{ background: '#0ea5e9', color: 'white' }}
        onMouseEnter={e => e.currentTarget.style.background = '#0284c7'}
        onMouseLeave={e => e.currentTarget.style.background = '#0ea5e9'}>
        Open email app again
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

function HelplineCard({ onHelplineClick, compact }) {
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

function PlatformCard({ onOpenPlatform }) {
  return (
    <div className="rounded-xl px-5 py-4" style={{ background: '#f0fdf4', border: '1px solid #bbf7d0' }}>
      <p className="text-xs font-bold uppercase tracking-wider mb-2" style={{ color: '#16a34a' }}>Report</p>
      <p className="text-sm font-bold text-slate-800 mb-1">Report to platform</p>
      <p className="text-sm text-slate-500 leading-relaxed mb-3">
        This sends a report directly to the platform's safety team. A moderator will review it and take action.
        You won't need to do anything else.
      </p>
      <button onClick={onOpenPlatform}
        style={{
          background: '#16a34a', border: 'none', borderRadius: 8, cursor: 'pointer',
          padding: '8px 20px', fontSize: 13, fontWeight: 600, color: '#fff',
          fontFamily: 'inherit', transition: 'opacity 140ms',
        }}
        onMouseEnter={e => e.currentTarget.style.opacity = '0.85'}
        onMouseLeave={e => e.currentTarget.style.opacity = '1'}
      >Send to moderators</button>
    </div>
  )
}

function CustomiseReportCard({ annotations, onOpen, compact }) {
  const hasAnnotations = annotations && Object.keys(annotations).length > 0
  if (compact) {
    return (
      <button
        onClick={onOpen}
        className="w-full text-left flex items-center justify-between rounded-lg px-3 py-2.5 transition-colors"
        style={{ background: hasAnnotations ? '#f0fdf4' : '#f8fafc', border: `1px solid ${hasAnnotations ? '#bbf7d0' : '#e2e8f0'}` }}
        onMouseEnter={e => e.currentTarget.style.background = hasAnnotations ? '#dcfce7' : '#f1f5f9'}
        onMouseLeave={e => e.currentTarget.style.background = hasAnnotations ? '#f0fdf4' : '#f8fafc'}
      >
        <div className="min-w-0">
          <p className="text-xs font-semibold" style={{ color: hasAnnotations ? '#15803d' : '#475569' }}>
            {hasAnnotations ? '✓ Report details added' : 'Customise your report'}
          </p>
          <p className="text-xs text-slate-400 mt-0.5">{hasAnnotations ? 'Tap to edit your answers' : 'Add your own details before downloading'}</p>
        </div>
        <svg className="w-3.5 h-3.5 flex-shrink-0 ml-2" style={{ color: hasAnnotations ? '#86efac' : '#cbd5e1' }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
        </svg>
      </button>
    )
  }
  return (
    <div className="rounded-xl px-4 py-4" style={{ background: hasAnnotations ? '#f0fdf4' : '#f8fafc', border: `1.5px solid ${hasAnnotations ? '#bbf7d0' : '#e2e8f0'}` }}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider mb-1" style={{ color: hasAnnotations ? '#16a34a' : '#94a3b8' }}>
            {hasAnnotations ? '✓ Details added' : 'Optional'}
          </p>
          <p className="text-sm font-semibold text-slate-800 mb-1">Customise your report</p>
          <p className="text-xs text-slate-500 leading-relaxed">
            {hasAnnotations
              ? 'Your answers will be included in any report you download or send.'
              : 'Answer a few quick questions to add context to your report before downloading or sending it.'}
          </p>
        </div>
      </div>
      <button
        onClick={onOpen}
        style={{
          marginTop: 12, background: hasAnnotations ? '#16a34a' : '#1e3a5f', border: 'none',
          borderRadius: 8, cursor: 'pointer', padding: '7px 16px',
          fontSize: 12, fontWeight: 600, color: '#fff', fontFamily: 'inherit', transition: 'opacity 140ms',
        }}
        onMouseEnter={e => e.currentTarget.style.opacity = '0.85'}
        onMouseLeave={e => e.currentTarget.style.opacity = '1'}
      >
        {hasAnnotations ? 'Edit details' : 'Add details'}
      </button>
    </div>
  )
}

function OtherOptions({ onTellParent, onHelplineClick, showPlatform, onOpenPlatform, compact }) {
  const [expanded, setExpanded] = useState(!compact)
  const options = [
    { isButton: true, label: 'Tell a parent or guardian', desc: 'Download a report to share with a trusted adult', onClick: onTellParent },
    ...(showPlatform ? [{ isButton: true, label: 'Report to platform', desc: 'Sends to a safety moderator', onClick: onOpenPlatform }] : []),
    { href: ESAFETY_URL, label: 'Report to eSafety', desc: "Australia's online safety regulator", onClick: onHelplineClick },
    { href: ACCCE_URL,   label: 'Report to ACCCE',   desc: 'Australian Federal Police reporting', onClick: onHelplineClick },
  ]
  const rs = { background: '#f8fafc', border: '1px solid #e2e8f0' }
  const rh = e => e.currentTarget.style.background = '#f1f5f9'
  const rl = e => e.currentTarget.style.background = '#f8fafc'
  const inner = (opt) => (<>
    <div className="min-w-0">
      <p className="text-xs font-semibold text-slate-700">{opt.label}</p>
      <p className="text-xs text-slate-400 mt-0.5">{opt.desc}</p>
    </div>
    <svg className="w-3.5 h-3.5 text-slate-300 flex-shrink-0 ml-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
    </svg>
  </>)
  return (
    <div>
      {compact && (
        <button className="text-xs text-slate-400 hover:text-slate-600 mb-2 flex items-center gap-1 transition-colors"
          onClick={() => setExpanded(e => !e)}>Other options {expanded ? '▲' : '▼'}</button>
      )}
      {(!compact || expanded) && (
        <div className="space-y-1.5">
          {!compact && <p className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: '#94a3b8' }}>Other options</p>}
          {options.map(opt => opt.isButton
            ? <button key={opt.label} className="w-full text-left flex items-center justify-between rounded-lg px-3 py-2.5 transition-colors" style={rs} onMouseEnter={rh} onMouseLeave={rl} onClick={opt.onClick}>{inner(opt)}</button>
            : <a key={opt.label} href={opt.href} target="_blank" rel="noreferrer" className="flex items-center justify-between rounded-lg px-3 py-2.5 transition-colors" style={rs} onMouseEnter={rh} onMouseLeave={rl} onClick={opt.onClick}>{inner(opt)}</a>
          )}
        </div>
      )}
    </div>
  )
}

function PlatformConfirm({ onSend, onCancel }) {
  return (
    <div style={{ padding: '20px 16px', display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ width: 44, height: 44, borderRadius: '50%', background: '#f0fdf4', border: '2px solid #bbf7d0', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px' }}>
          <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="#16a34a" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
          </svg>
        </div>
        <p style={{ fontSize: 14, fontWeight: 700, color: '#1e293b', marginBottom: 8 }}>Report to platform moderators?</p>
        <p style={{ fontSize: 12, color: '#64748b', lineHeight: 1.6 }}>
          This sends a full report — including the conversation and any answers you've added — to the platform's safety team. A moderator will review it. <strong>You won't need to do anything else.</strong>
        </p>
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        <button onClick={onCancel} style={{ flex: 1, padding: '9px 0', background: '#f8fafc', border: '1.5px solid #e2e8f0', borderRadius: 8, cursor: 'pointer', fontSize: 12, color: '#64748b', fontFamily: 'inherit' }} onMouseEnter={e => e.currentTarget.style.background = '#f1f5f9'} onMouseLeave={e => e.currentTarget.style.background = '#f8fafc'}>Cancel</button>
        <button onClick={onSend} style={{ flex: 2, padding: '9px 0', background: '#16a34a', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: 12, fontWeight: 600, color: '#fff', fontFamily: 'inherit', transition: 'opacity 140ms' }} onMouseEnter={e => e.currentTarget.style.opacity = '0.88'} onMouseLeave={e => e.currentTarget.style.opacity = '1'}>Yes, send report</button>
      </div>
    </div>
  )
}

function PlatformSuccess({ refId, onDone }) {
  return (
    <div style={{ padding: '24px 16px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, textAlign: 'center' }}>
      <div style={{ width: 52, height: 52, borderRadius: '50%', background: '#f0fdf4', border: '2px solid #86efac', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <svg width="24" height="24" fill="none" viewBox="0 0 24 24" stroke="#16a34a" strokeWidth={2.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
        </svg>
      </div>
      <div>
        <p style={{ fontSize: 14, fontWeight: 700, color: '#15803d', marginBottom: 4 }}>Report sent</p>
        <p style={{ fontSize: 11, color: '#64748b', marginBottom: 2 }}>Reference number</p>
        <p style={{ fontSize: 13, fontWeight: 700, color: '#1e293b', letterSpacing: '0.05em' }}>{refId}</p>
      </div>
      <p style={{ fontSize: 12, color: '#64748b', lineHeight: 1.6, maxWidth: 260 }}>
        A moderator will review your report and take action. You've done the right thing.
      </p>
      <button onClick={onDone} style={{ padding: '9px 24px', background: 'linear-gradient(135deg, #1e3a5f 0%, #2563eb 100%)', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: 12, fontWeight: 600, color: '#fff', fontFamily: 'inherit' }}>Back to options</button>
    </div>
  )
}

function DraggablePanel({ defaultWidth, defaultX, defaultY, defaultHeight, children }) {
  const [pos, setPos] = useState(null)
  const [size, setSize] = useState({ w: defaultWidth, h: null })
  const dragRef = useRef(null)
  const resizeRef = useRef(null)
  const defaultPos = useCallback(() => ({
    x: defaultX ?? window.innerWidth - defaultWidth - 20,
    y: defaultY ?? 80,
  }), [defaultX, defaultY, defaultWidth])
  useEffect(() => { setPos(defaultPos()) }, []) // eslint-disable-line
  // Pin: snap back to default position AND reset size
  const resetPos = useCallback(() => {
    setPos(defaultPos())
    setSize({ w: defaultWidth, h: null })
  }, [defaultPos, defaultWidth])
  const startDrag = useCallback((e) => {
    if (e.button !== 0) return
    e.preventDefault()
    const p = pos ?? defaultPos()
    dragRef.current = { ox: e.clientX - p.x, oy: e.clientY - p.y }
    const onMove = (mv) => {
      if (!dragRef.current) return
      setPos({ x: Math.max(0, Math.min(window.innerWidth - 240, mv.clientX - dragRef.current.ox)), y: Math.max(0, Math.min(window.innerHeight - 60, mv.clientY - dragRef.current.oy)) })
    }
    const onUp = () => { dragRef.current = null; window.removeEventListener('mousemove', onMove); window.removeEventListener('mouseup', onUp) }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
  }, [pos, defaultPos])
  const startResize = useCallback((e) => {
    if (e.button !== 0) return
    e.preventDefault()
    e.stopPropagation()
    const startX = e.clientX
    const startY = e.clientY
    const startW = size.w
    const startPosX = pos?.x ?? defaultPos().x
    const el = e.currentTarget.closest('[data-panel]')
    const startH = el ? el.offsetHeight : (size.h ?? 500)
    resizeRef.current = true
    const onMove = (mv) => {
      if (!resizeRef.current) return
      // Dragging left → wider panel, left edge moves left (right edge stays fixed)
      const rawW = startW + (startX - mv.clientX)
      const newW = Math.max(280, Math.min(660, rawW))
      const newX = Math.max(0, startPosX - (newW - startW))
      const newH = Math.max(200, Math.min(window.innerHeight - 80, startH + (mv.clientY - startY)))
      setSize({ w: newW, h: newH })
      setPos(p => ({ ...p, x: newX }))
    }
    const onUp = () => { resizeRef.current = false; window.removeEventListener('mousemove', onMove); window.removeEventListener('mouseup', onUp) }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
  }, [size, pos, defaultPos])
  if (!pos) return null
  return (
    <div data-panel style={{ position: 'fixed', left: pos.x, top: pos.y, width: size.w, height: size.h ?? defaultHeight, zIndex: 40, overflow: 'hidden', minWidth: 280, maxWidth: 660, maxHeight: '88vh', borderRadius: 16, boxShadow: '0 8px 40px rgba(0,0,0,0.13), 0 2px 8px rgba(0,0,0,0.06)' }}>
      {children({ startDrag, resetPos })}
      {/* Bottom-left resize handle */}
      <div
        onMouseDown={startResize}
        title="Resize"
        style={{
          position: 'absolute', bottom: 0, left: 0,
          width: 20, height: 20,
          cursor: 'sw-resize',
          zIndex: 10,
          display: 'flex', alignItems: 'flex-end', justifyContent: 'flex-start',
          padding: '0 0 3px 3px',
        }}
      >
        <svg width="10" height="10" viewBox="0 0 10 10" style={{ opacity: 0.35 }}>
          <line x1="0" y1="10" x2="10" y2="0" stroke="#64748b" strokeWidth="1.5" strokeLinecap="round"/>
          <line x1="0" y1="6"  x2="6"  y2="0" stroke="#64748b" strokeWidth="1.5" strokeLinecap="round"/>
        </svg>
      </div>
    </div>
  )
}

function PanelHeader({ heading, body, onClose, onStartDrag, onResetPos, onBack, dark }) {
  const headerStyle = dark
    ? { background: '#1e3a5f', borderRadius: '16px 16px 0 0' }
    : { background: '#eff6ff', borderBottom: '1px solid #dbeafe', borderRadius: '16px 16px 0 0' }
  const iconBtn = (onClick, title, content) => (
    <button onClick={onClick} title={title} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '2px 4px', color: dark ? 'rgba(147,197,253,0.7)' : '#94a3b8', lineHeight: 1, borderRadius: 4, transition: 'color 120ms' }} onMouseEnter={e => e.currentTarget.style.color = dark ? '#fff' : '#475569'} onMouseLeave={e => e.currentTarget.style.color = dark ? 'rgba(147,197,253,0.7)' : '#94a3b8'}>{content}</button>
  )
  return (
    <div className="flex-shrink-0" style={headerStyle}>
      <div className="flex items-center justify-between px-4 py-3 cursor-grab active:cursor-grabbing select-none" onMouseDown={onStartDrag}>
        <div className="flex items-center gap-2">
          {onBack && <button onClick={onBack} onMouseDown={e => e.stopPropagation()} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '0 6px 0 0', color: dark ? '#93c5fd' : '#64748b', fontSize: 16, lineHeight: 1 }}>←</button>}
          <div className="w-1.5 h-1.5 rounded-full" style={{ background: dark ? '#60a5fa' : '#93c5fd' }} />
          <p className={`text-sm font-semibold ${dark ? 'text-white' : 'text-slate-700'}`}>Seraph</p>
        </div>
        <div className="flex items-center gap-1" onMouseDown={e => e.stopPropagation()}>
          {onResetPos && iconBtn(onResetPos, 'Snap back to original position',
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><rect x="1" y="1" width="4" height="4" rx="1" stroke="currentColor" strokeWidth="1.4"/><rect x="9" y="1" width="4" height="4" rx="1" stroke="currentColor" strokeWidth="1.4"/><rect x="1" y="9" width="4" height="4" rx="1" stroke="currentColor" strokeWidth="1.4"/><rect x="9" y="9" width="4" height="4" rx="1" stroke="currentColor" strokeWidth="1.4"/></svg>
          )}
          {onClose && (dark
            ? iconBtn(onClose, 'Return to chat', <span style={{ fontSize: 12, fontWeight: 600 }}>Return to chat</span>)
            : iconBtn(onClose, 'Close', <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></svg>)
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

export default function Dashboard({ result, size, actionTaken, onClose, onGenerateReport, onHelplineClick, reportPayload, conversationHistory, userOpened }) {
  const [panelView, setPanelView] = useState('actions')
  const [annotations, setAnnotations] = useState(null)
  const [platformId, setPlatformId] = useState(null)

  const msg = getDynamicMessage(result)
  const headings = {
    mini:    msg?.heading ?? 'A quick note',
    partial: msg?.heading ?? 'We noticed something',
    full:    msg?.heading ?? 'We want to help',
  }
  const bodies = {
    mini:    msg?.body ?? 'We noticed something in this conversation worth keeping in mind.',
    partial: msg?.body ?? "This conversation has some patterns that suggest it's worth talking to someone you trust.",
    full:    msg?.body ?? "We've picked up on some patterns in this conversation that we think you should know about. You don't have to deal with this alone.",
  }

  const compact  = size === 'mini'
  const dark     = size === 'full'
  const promoted = size === 'full' || size === 'partial'
  const defaultWidth  = size === 'full' ? 500 : size === 'partial' ? 400 : 310
  const defaultHeight = size === 'full' ? 580 : size === 'partial' ? 520 : 420
  const defaultX = size === 'full' ? (typeof window !== 'undefined' ? Math.max(20, (window.innerWidth - 500) / 2) : 100) : undefined
  const defaultY = size === 'full' ? 60 : undefined

  const score = result?.riskScore ?? 0
  const showWheel = userOpened && score >= 75
  const viewLabels = { reportBuilder: 'Add to your report', platformConfirm: 'Report to platform', platformSuccess: 'Report sent' }
  const authDim = dim(result, 'humanAuthenticity')

  function handleReportBuilderComplete(ann) {
    setAnnotations(ann)
    setPanelView('actions')
  }

  function handlePlatformSend() {
    if (!result) return
    const history = conversationHistory ?? []
    const payload = {
      analysisResult: result,
      conversationHistory: history,
      reportedParty: { displayName: 'Unknown', username: 'unknown', profileUrl: null, statedAge: null, statedLocation: null, profilePhotoPresent: false },
      platform: 'Seraph Demo Platform',
      reportTriggeredAt: Date.now(),
      conversationStartedAt: history[0]?.timestamp ?? Date.now(),
      tier0MatchedPhrase: result.tier0Phrase ?? null,
      flaggedMessages: deriveFlaggedMessages(history),
      identityContradictions: [],
      userAnnotations: annotations,
    }
    const { id } = reportToPlatform(payload)
    setPlatformId(id)
    onHelplineClick?.()
    setPanelView('platformSuccess')
  }

  return (
    <>
      {size === 'full' && <div className="fixed inset-0 z-30" style={{ background: 'rgba(15,23,42,0.18)' }} />}
      <DraggablePanel defaultWidth={defaultWidth} defaultX={defaultX} defaultY={defaultY} defaultHeight={defaultHeight}>
        {({ startDrag, resetPos }) => (
          <div className="flex flex-col bg-white" style={{ borderRadius: 16, height: '100%' }}>
            <PanelHeader
              heading={panelView === 'actions' ? headings[size] : viewLabels[panelView]}
              body={panelView === 'actions' ? bodies[size] : undefined}
              onStartDrag={startDrag}
              onResetPos={resetPos}
              onBack={panelView !== 'actions' ? () => setPanelView('actions') : null}
              onClose={dark ? (actionTaken && onClose ? onClose : null) : onClose}
              dark={dark}
            />
            {panelView === 'actions' && (
              <div style={{ flex: 1, overflowY: 'auto', padding: '16px', display: 'flex', flexDirection: 'column', gap: 12, minHeight: 0 }}>
                {showWheel && <RiskScoreWheel score={score} />}
                <AILikelihoodPanel authDim={authDim} compact={compact} />
                <HelplineCard onHelplineClick={onHelplineClick} compact={compact} />
                {promoted && <PlatformCard onOpenPlatform={() => setPanelView('platformConfirm')} />}
                <CustomiseReportCard
                  annotations={annotations}
                  onOpen={() => setPanelView('reportBuilder')}
                  compact={compact}
                />
                <OtherOptions
                  onTellParent={() => onGenerateReport(annotations)}
                  onHelplineClick={onHelplineClick}
                  showPlatform={!promoted}
                  onOpenPlatform={() => setPanelView('platformConfirm')}
                  compact={compact}
                />
                <ReportSection reportPayload={reportPayload} />
                {dark && !actionTaken && (
                  <p className="text-xs text-center pb-1" style={{ color: '#94a3b8' }}>Please choose one of the options above before continuing.</p>
                )}
              </div>
            )}
            {panelView === 'reportBuilder' && (
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', minHeight: 0 }}>
                <ReportBuilder onComplete={handleReportBuilderComplete} onSkip={() => setPanelView('actions')} />
              </div>
            )}
            {panelView === 'platformConfirm' && (
              <PlatformConfirm onSend={handlePlatformSend} onCancel={() => setPanelView('actions')} />
            )}
            {panelView === 'platformSuccess' && (
              <PlatformSuccess refId={platformId} onDone={() => setPanelView('actions')} />
            )}
          </div>
        )}
      </DraggablePanel>
    </>
  )
}
