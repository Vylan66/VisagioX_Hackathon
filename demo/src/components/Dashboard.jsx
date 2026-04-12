// Dashboard — renders in 3 sizes:
//   mini    → small slide-in panel, score + flags + actions
//   partial → wider panel, score + dimensions + flags + actions
//   full    → full-screen blocking overlay, everything + forced intervention

function dim(result, key) {
  // Safely extract { score, signals } from new SDK format
  const d = result?.dimensions?.[key]
  if (!d) return { score: 0, signals: [] }
  if (typeof d === 'object') return { score: d.score ?? 0, signals: d.signals ?? [] }
  return { score: d, signals: [] }
}

function DimensionBar({ label, value, signals }) {
  const pct = Math.min(Math.round(value ?? 0), 100)
  const color =
    pct >= 70 ? 'bg-red-400' :
    pct >= 40 ? 'bg-amber-400' :
    'bg-green-400'
  return (
    <div>
      <div className="flex justify-between items-center mb-1">
        <span className="text-xs text-gray-500">{label}</span>
        <span className="text-xs font-medium text-gray-700">{pct}</span>
      </div>
      <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
        <div className={`h-full rounded-full transition-all duration-700 ${color}`} style={{ width: `${pct}%` }} />
      </div>
      {signals && signals.length > 0 && (
        <ul className="mt-1 space-y-0.5">
          {signals.map((s, i) => (
            <li key={i} className="text-xs text-gray-400 pl-2 border-l border-gray-200">{s}</li>
          ))}
        </ul>
      )}
    </div>
  )
}

function ScoreRing({ score, size = 'md' }) {
  const pct = Math.min(Math.round(score ?? 0), 100)
  const r = size === 'lg' ? 52 : 36
  const dim2 = r * 2 + 16
  const circumference = 2 * Math.PI * r
  const dashOffset = circumference - (pct / 100) * circumference
  const scoreColor = pct >= 90 ? 'text-red-600' : pct >= 75 ? 'text-orange-500' : pct >= 50 ? 'text-amber-500' : 'text-green-500'
  const ringColor = pct >= 90 ? 'stroke-red-500' : pct >= 75 ? 'stroke-orange-400' : pct >= 50 ? 'stroke-amber-400' : 'stroke-green-400'
  return (
    <div className="flex flex-col items-center">
      <div className="relative" style={{ width: dim2, height: dim2 }}>
        <svg width={dim2} height={dim2} className="-rotate-90" viewBox={`0 0 ${dim2} ${dim2}`}>
          <circle cx={dim2 / 2} cy={dim2 / 2} r={r} fill="none" stroke="#e5e7eb" strokeWidth="6" />
          <circle cx={dim2 / 2} cy={dim2 / 2} r={r} fill="none" strokeWidth="6" strokeLinecap="round"
            strokeDasharray={circumference} strokeDashoffset={dashOffset}
            className={`${ringColor} transition-all duration-700`} />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={`font-bold ${scoreColor} ${size === 'lg' ? 'text-4xl' : 'text-2xl'}`}>{pct}</span>
          <span className={`text-gray-400 ${size === 'lg' ? 'text-sm' : 'text-xs'}`}>/ 100</span>
        </div>
      </div>
      <p className="text-xs text-gray-500 mt-1">Risk Score</p>
    </div>
  )
}

function Flags({ result }) {
  return (
    <div className="flex gap-2 flex-wrap">
      <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${result?.tier0Triggered ? 'bg-red-100 text-red-600' : 'bg-gray-100 text-gray-400'}`}>
        Tier-0 {result?.tier0Triggered ? 'Triggered' : 'Clear'}
      </span>
      <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${result?.thresholdCrossed ? 'bg-amber-100 text-amber-600' : 'bg-gray-100 text-gray-400'}`}>
        {result?.thresholdCrossed ? 'Threshold Crossed' : 'Below Threshold'}
      </span>
    </div>
  )
}

// AI Likelihood panel — shown when humanAuthenticity score is elevated.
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

// Actions — always shown in every size mode
function Actions({ onGenerateReport, onHelplineClick, compact = false }) {
  if (compact) {
    return (
      <div className="flex gap-2 flex-wrap pt-2 border-t border-gray-100">
        <a href="https://www.kidshelpline.com.au/get-help/webchat-counselling"
          target="_blank" rel="noreferrer" onClick={onHelplineClick}
          className="flex-1 text-center text-xs font-medium text-white bg-blue-500 hover:bg-blue-600 px-3 py-2 rounded-lg transition-colors">
          Talk to someone
        </a>
        <button onClick={onGenerateReport}
          className="flex-1 text-xs font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 px-3 py-2 rounded-lg transition-colors">
          Generate Report
        </button>
      </div>
    )
  }
  return (
    <div className="space-y-2 pt-2 border-t border-gray-100">
      <div className="bg-blue-50 rounded-xl p-4">
        <p className="text-sm font-semibold text-blue-900 mb-1">Talk to someone</p>
        <p className="text-xs text-blue-700 leading-relaxed mb-3">
          You don't have to figure this out alone. A real person is available to talk right now.
        </p>
        <a href="https://www.kidshelpline.com.au/get-help/webchat-counselling"
          target="_blank" rel="noreferrer" onClick={onHelplineClick}
          className="inline-block bg-blue-500 hover:bg-blue-600 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors">
          Talk to someone
        </a>
        <p className="text-xs text-blue-400 mt-2">Wait times can be 40–50 mins at peak hours.</p>
      </div>
      <div className="bg-gray-50 rounded-xl p-4">
        <p className="text-sm font-semibold text-gray-800 mb-1">Generate a report</p>
        <p className="text-xs text-gray-600 leading-relaxed mb-3">
          Create an evidence report of this conversation to share with a trusted adult or authority.
        </p>
        <button onClick={onGenerateReport}
          className="bg-gray-800 hover:bg-gray-900 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors">
          Generate Report
        </button>
      </div>
    </div>
  )
}

function CloseButton({ onClose }) {
  if (!onClose) return null
  return (
    <button onClick={onClose} className="text-gray-400 hover:text-gray-600" aria-label="Close">
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
        <path fillRule="evenodd" d="M5.47 5.47a.75.75 0 011.06 0L12 10.94l5.47-5.47a.75.75 0 111.06 1.06L13.06 12l5.47 5.47a.75.75 0 11-1.06 1.06L12 13.06l-5.47 5.47a.75.75 0 01-1.06-1.06L10.94 12 5.47 6.53a.75.75 0 010-1.06z" clipRule="evenodd" />
      </svg>
    </button>
  )
}

// ── Mini panel ────────────────────────────────────────────────────
function MiniPanel({ result, onClose, onGenerateReport, onHelplineClick }) {
  const score = result?.riskScore ?? 0
  const arcDim = dim(result, 'interactionArc')
  const authDim = dim(result, 'humanAuthenticity')
  const recipDim = dim(result, 'reciprocityIndex')
  const identDim = dim(result, 'identityStability')
  const showDims = score >= 50
  return (
    <div className="fixed right-0 top-0 h-full w-72 bg-white border-l border-gray-200 shadow-xl z-40 flex flex-col">
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
        <p className="text-sm font-semibold text-gray-800">Seraph Dashboard</p>
        <CloseButton onClose={onClose} />
      </div>
      <div className="flex-1 p-4 overflow-y-auto space-y-4">
        <ScoreRing score={result?.riskScore} />
        <Flags result={result} />
        {result?.tier0Triggered && result?.tier0Phrase && (
          <div className="bg-red-50 border border-red-100 rounded-lg px-3 py-2">
            <p className="text-xs text-red-500 font-medium mb-0.5">Matched phrase</p>
            <p className="text-xs text-red-700 font-mono">"{result.tier0Phrase}"</p>
          </div>
        )}
        <AILikelihoodPanel authDim={authDim} compact />
        {showDims && (
          <div className="space-y-3">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Risk Dimensions</p>
            <DimensionBar label="Interaction Arc" value={arcDim.score} signals={arcDim.signals} />
            <DimensionBar label="Human Authenticity" value={authDim.score} signals={authDim.signals} />
            <DimensionBar label="Reciprocity Index" value={recipDim.score} signals={recipDim.signals} />
            <DimensionBar label="Identity Stability" value={identDim.score} signals={identDim.signals} />
          </div>
        )}
        {!result && <p className="text-xs text-gray-400 text-center">Waiting for analysis...</p>}
        <Actions onGenerateReport={onGenerateReport} onHelplineClick={onHelplineClick} compact />
      </div>
    </div>
  )
}

// ── Partial panel ─────────────────────────────────────────────────
function PartialPanel({ result, onClose, onGenerateReport, onHelplineClick }) {
  const arcDim = dim(result, 'interactionArc')
  const authDim = dim(result, 'humanAuthenticity')
  const recipDim = dim(result, 'reciprocityIndex')
  const identDim = dim(result, 'identityStability')
  return (
    <div className="fixed right-0 top-0 h-full w-96 bg-white border-l border-gray-200 shadow-xl z-40 flex flex-col">
      <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100">
        <p className="text-sm font-semibold text-gray-800">Seraph Dashboard</p>
        <CloseButton onClose={onClose} />
      </div>
      <div className="flex-1 p-5 overflow-y-auto space-y-5">
        <ScoreRing score={result?.riskScore} />
        <Flags result={result} />
        {result?.tier0Triggered && result?.tier0Phrase && (
          <div className="bg-red-50 border border-red-100 rounded-lg px-3 py-2">
            <p className="text-xs text-red-500 font-medium mb-0.5">Matched phrase</p>
            <p className="text-xs text-red-700 font-mono">"{result.tier0Phrase}"</p>
          </div>
        )}
        <AILikelihoodPanel authDim={authDim} />
        <div className="space-y-4">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Risk Dimensions</p>
          <DimensionBar label="Interaction Arc" value={arcDim.score} signals={arcDim.signals} />
          <DimensionBar label="Human Authenticity" value={authDim.score} signals={authDim.signals} />
          <DimensionBar label="Reciprocity Index" value={recipDim.score} signals={recipDim.signals} />
          <DimensionBar label="Identity Stability" value={identDim.score} signals={identDim.signals} />
        </div>
        {!result && <p className="text-xs text-gray-400 text-center">Waiting for analysis...</p>}
        <Actions onGenerateReport={onGenerateReport} onHelplineClick={onHelplineClick} compact />
      </div>
    </div>
  )
}

// ── Full blocking overlay ─────────────────────────────────────────
function FullOverlay({ result, actionTaken, onGenerateReport, onHelplineClick, onClose }) {
  const arcDim = dim(result, 'interactionArc')
  const authDim = dim(result, 'humanAuthenticity')
  const recipDim = dim(result, 'reciprocityIndex')
  const identDim = dim(result, 'identityStability')
  return (
    <div className="fixed inset-0 bg-white z-50 flex flex-col overflow-y-auto">
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
        <div className="flex items-center gap-3">
          <div className="w-3 h-3 rounded-full bg-red-500 animate-pulse" />
          <p className="text-base font-semibold text-gray-900">Seraph Safety Alert</p>
        </div>
        {actionTaken && onClose && (
          <button onClick={onClose} className="text-sm text-gray-500 hover:text-gray-700 font-medium">
            Return to chat
          </button>
        )}
      </div>
      <div className="flex-1 max-w-2xl mx-auto w-full px-6 py-8 space-y-8">
        <div className="flex flex-col items-center">
          <ScoreRing score={result?.riskScore} size="lg" />
          <p className="text-sm text-gray-500 mt-3 text-center max-w-sm">
            Seraph has detected a high-risk grooming pattern in this conversation.
          </p>
        </div>
        {result?.tier0Triggered && result?.tier0Phrase && (
          <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3">
            <p className="text-xs font-semibold text-red-500 uppercase tracking-wider mb-1">High-risk phrase detected</p>
            <p className="text-sm text-red-800 font-mono">"{result.tier0Phrase}"</p>
          </div>
        )}
        <AILikelihoodPanel authDim={authDim} />
        <div className="space-y-4">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Risk Dimensions</p>
          <DimensionBar label="Interaction Arc" value={arcDim.score} signals={arcDim.signals} />
          <DimensionBar label="Human Authenticity" value={authDim.score} signals={authDim.signals} />
          <DimensionBar label="Reciprocity Index" value={recipDim.score} signals={recipDim.signals} />
          <DimensionBar label="Identity Stability" value={identDim.score} signals={identDim.signals} />
        </div>
        <Flags result={result} />
        <Actions onGenerateReport={onGenerateReport} onHelplineClick={onHelplineClick} compact={false} />
        {!actionTaken && (
          <p className="text-xs text-gray-400 text-center pb-4">
            You must take an action above before you can continue chatting.
          </p>
        )}
      </div>
    </div>
  )
}

export default function Dashboard({ result, size, actionTaken, onClose, onGenerateReport, onHelplineClick }) {
  if (size === 'full') {
    return <FullOverlay result={result} actionTaken={actionTaken} onGenerateReport={onGenerateReport} onHelplineClick={onHelplineClick} onClose={onClose} />
  }
  if (size === 'partial') {
    return <PartialPanel result={result} onClose={onClose} onGenerateReport={onGenerateReport} onHelplineClick={onHelplineClick} />
  }
  return <MiniPanel result={result} onClose={onClose} onGenerateReport={onGenerateReport} onHelplineClick={onHelplineClick} />
}
