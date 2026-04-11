// Dashboard — renders in 3 sizes:
//   mini    → small slide-in panel, score + flags only
//   partial → wider panel, score + all dimensions + flags
//   full    → full-screen blocking overlay with intervention options

function DimensionBar({ label, value }) {
  // Defensive: SDK may return different key shapes — handle null/undefined
  const raw = value ?? 0
  // Some SDK implementations return 0–1 floats, others 0–100 ints
  const pct = Math.round(raw > 1 ? raw : raw * 100)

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
        <div
          className={`h-full rounded-full transition-all duration-700 ${color}`}
          style={{ width: `${Math.min(pct, 100)}%` }}
        />
      </div>
    </div>
  )
}

function ScoreRing({ score, size = 'md' }) {
  const pct = Math.min(Math.round(score ?? 0), 100)
  const r = size === 'lg' ? 52 : 36
  const dim = r * 2 + 16
  const circumference = 2 * Math.PI * r
  const dashOffset = circumference - (pct / 100) * circumference

  const scoreColor =
    pct >= 100 ? 'text-red-600' :
    pct >= 75 ? 'text-orange-500' :
    pct >= 50 ? 'text-amber-500' :
    'text-green-500'

  const ringColor =
    pct >= 100 ? 'stroke-red-500' :
    pct >= 75 ? 'stroke-orange-400' :
    pct >= 50 ? 'stroke-amber-400' :
    'stroke-green-400'

  return (
    <div className="flex flex-col items-center">
      <div className="relative" style={{ width: dim, height: dim }}>
        <svg width={dim} height={dim} className="-rotate-90" viewBox={`0 0 ${dim} ${dim}`}>
          <circle cx={dim / 2} cy={dim / 2} r={r} fill="none" stroke="#e5e7eb" strokeWidth="6" />
          <circle
            cx={dim / 2} cy={dim / 2} r={r}
            fill="none" strokeWidth="6" strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            className={`${ringColor} transition-all duration-700`}
          />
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

// ── Mini panel ────────────────────────────────────────────────────
function MiniPanel({ result, onClose }) {
  const score = result?.riskScore ?? 0
  const pct = Math.min(Math.round(score), 100)
  return (
    <div className="fixed right-0 top-0 h-full w-72 bg-white border-l border-gray-200 shadow-xl z-40 flex flex-col">
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
        <p className="text-sm font-semibold text-gray-800">Seraph Dashboard</p>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
            <path fillRule="evenodd" d="M5.47 5.47a.75.75 0 011.06 0L12 10.94l5.47-5.47a.75.75 0 111.06 1.06L13.06 12l5.47 5.47a.75.75 0 11-1.06 1.06L12 13.06l-5.47 5.47a.75.75 0 01-1.06-1.06L10.94 12 5.47 6.53a.75.75 0 010-1.06z" clipRule="evenodd" />
          </svg>
        </button>
      </div>
      <div className="flex-1 p-4 overflow-y-auto space-y-4">
        <ScoreRing score={score} />
        <Flags result={result} />
        {result?.tier0Triggered && result?.tier0Phrase && (
          <div className="bg-red-50 border border-red-100 rounded-lg px-3 py-2">
            <p className="text-xs text-red-500 font-medium mb-0.5">Matched phrase</p>
            <p className="text-xs text-red-700 font-mono">"{result.tier0Phrase}"</p>
          </div>
        )}
        {!result && <p className="text-xs text-gray-400 text-center">Waiting for analysis...</p>}
      </div>
    </div>
  )
}

// ── Partial panel ────────────────────────────────────────────────
function PartialPanel({ result, onClose }) {
  const score = result?.riskScore ?? 0
  // Normalise dimension values — handle both 0-1 and 0-100 ranges
  const dims = result?.dimensions ?? {}

  return (
    <div className="fixed right-0 top-0 h-full w-96 bg-white border-l border-gray-200 shadow-xl z-40 flex flex-col">
      <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100">
        <p className="text-sm font-semibold text-gray-800">Seraph Dashboard</p>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
            <path fillRule="evenodd" d="M5.47 5.47a.75.75 0 011.06 0L12 10.94l5.47-5.47a.75.75 0 111.06 1.06L13.06 12l5.47 5.47a.75.75 0 11-1.06 1.06L12 13.06l-5.47 5.47a.75.75 0 01-1.06-1.06L10.94 12 5.47 6.53a.75.75 0 010-1.06z" clipRule="evenodd" />
          </svg>
        </button>
      </div>
      <div className="flex-1 p-5 overflow-y-auto space-y-5">
        <ScoreRing score={score} />
        <Flags result={result} />
        {result?.tier0Triggered && result?.tier0Phrase && (
          <div className="bg-red-50 border border-red-100 rounded-lg px-3 py-2">
            <p className="text-xs text-red-500 font-medium mb-0.5">Matched phrase</p>
            <p className="text-xs text-red-700 font-mono">"{result.tier0Phrase}"</p>
          </div>
        )}
        <div className="space-y-3">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Dimensions</p>
          <DimensionBar label="Interaction Arc" value={dims.interactionArc} />
          <DimensionBar label="Human Authenticity" value={dims.humanAuthenticity} />
          <DimensionBar label="Reciprocity Index" value={dims.reciprocityIndex} />
          <DimensionBar label="Identity Stability" value={dims.identityStability} />
        </div>
        {!result && <p className="text-xs text-gray-400 text-center">Waiting for analysis...</p>}
      </div>
    </div>
  )
}

// ── Full blocking overlay ────────────────────────────────────────
function FullOverlay({ result, actionTaken, onGenerateReport, onHelplineClick, onClose }) {
  const score = result?.riskScore ?? 0
  const dims = result?.dimensions ?? {}

  return (
    <div className="fixed inset-0 bg-white z-50 flex flex-col overflow-y-auto">
      {/* Header */}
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
        {/* Score */}
        <div className="flex flex-col items-center">
          <ScoreRing score={score} size="lg" />
          <p className="text-sm text-gray-500 mt-3 text-center max-w-sm">
            Seraph has detected a high-risk grooming pattern in this conversation. Please review and take action below.
          </p>
        </div>

        {/* Tier-0 phrase */}
        {result?.tier0Triggered && result?.tier0Phrase && (
          <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3">
            <p className="text-xs font-semibold text-red-500 uppercase tracking-wider mb-1">High-risk phrase detected</p>
            <p className="text-sm text-red-800 font-mono">"{result.tier0Phrase}"</p>
          </div>
        )}

        {/* Dimensions */}
        <div className="space-y-3">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Risk Dimensions</p>
          <DimensionBar label="Interaction Arc" value={dims.interactionArc} />
          <DimensionBar label="Human Authenticity" value={dims.humanAuthenticity} />
          <DimensionBar label="Reciprocity Index" value={dims.reciprocityIndex} />
          <DimensionBar label="Identity Stability" value={dims.identityStability} />
        </div>

        {/* Flags */}
        <Flags result={result} />

        {/* Intervention options */}
        <div className="space-y-3">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Take Action</p>

          <div className="bg-blue-50 border border-blue-100 rounded-xl p-5">
            <p className="text-sm font-semibold text-blue-900 mb-1">Talk to someone</p>
            <p className="text-sm text-blue-700 leading-relaxed mb-3">
              You don't have to figure this out alone. A real person is available to talk right now.
            </p>
            <a
              href="https://www.kidshelpline.com.au/get-help/webchat-counselling"
              target="_blank"
              rel="noreferrer"
              onClick={onHelplineClick}
              className="inline-block bg-blue-500 hover:bg-blue-600 text-white text-sm font-medium px-5 py-2.5 rounded-lg transition-colors"
            >
              Talk to someone
            </a>
            <p className="text-xs text-blue-400 mt-2">
              Wait times can be 40–50 mins at peak hours. A support assistant is available while you wait.
            </p>
          </div>

          <div className="bg-gray-50 border border-gray-200 rounded-xl p-5">
            <p className="text-sm font-semibold text-gray-800 mb-1">Generate a report</p>
            <p className="text-sm text-gray-600 leading-relaxed mb-3">
              Create a full evidence report of this conversation to share with a trusted adult or authority.
            </p>
            <button
              onClick={onGenerateReport}
              className="bg-gray-800 hover:bg-gray-900 text-white text-sm font-medium px-5 py-2.5 rounded-lg transition-colors"
            >
              Generate Report
            </button>
          </div>
        </div>

        {!actionTaken && (
          <p className="text-xs text-gray-400 text-center pb-4">
            You must take an action above before you can continue chatting.
          </p>
        )}
      </div>
    </div>
  )
}

// ── Main export ───────────────────────────────────────────────────
export default function Dashboard({ result, size, actionTaken, onClose, onGenerateReport, onHelplineClick }) {
  if (size === 'full') {
    return (
      <FullOverlay
        result={result}
        actionTaken={actionTaken}
        onGenerateReport={onGenerateReport}
        onHelplineClick={onHelplineClick}
        onClose={onClose}
      />
    )
  }
  if (size === 'partial') {
    return <PartialPanel result={result} onClose={onClose} />
  }
  return <MiniPanel result={result} onClose={onClose} />
}
