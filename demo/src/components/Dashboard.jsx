function DimensionBar({ label, value }) {
  const pct = Math.round(value ?? 0)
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
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}

export default function Dashboard({ result }) {
  const score = result?.riskScore ?? 0
  const pct = Math.round(score)

  const scoreColor =
    pct >= 70 ? 'text-red-500' :
    pct >= 40 ? 'text-amber-500' :
    'text-green-500'

  const ringColor =
    pct >= 70 ? 'stroke-red-400' :
    pct >= 40 ? 'stroke-amber-400' :
    'stroke-green-400'

  const circumference = 2 * Math.PI * 36
  const dashOffset = circumference - (pct / 100) * circumference

  return (
    <div className="flex flex-col h-full bg-gray-50 border-l border-gray-200 p-5 overflow-y-auto">
      {/* Header */}
      <div className="mb-5">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-0.5">Seraph</p>
        <p className="text-sm font-semibold text-gray-800">Risk Dashboard</p>
      </div>

      {/* Risk score ring */}
      <div className="flex flex-col items-center mb-6">
        <div className="relative w-24 h-24">
          <svg className="w-24 h-24 -rotate-90" viewBox="0 0 80 80">
            <circle cx="40" cy="40" r="36" fill="none" stroke="#e5e7eb" strokeWidth="6" />
            <circle
              cx="40" cy="40" r="36"
              fill="none"
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              className={`${ringColor} transition-all duration-700`}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className={`text-2xl font-bold ${scoreColor}`}>{pct}</span>
            <span className="text-xs text-gray-400">/ 100</span>
          </div>
        </div>
        <p className="text-xs text-gray-500 mt-2">Aggregate Risk Score</p>
      </div>

      {/* Flags */}
      <div className="flex gap-2 mb-5 flex-wrap">
        <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${result?.tier0Triggered ? 'bg-red-100 text-red-600' : 'bg-gray-100 text-gray-400'}`}>
          Tier-0 {result?.tier0Triggered ? 'Triggered' : 'Clear'}
        </span>
        <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${result?.thresholdCrossed ? 'bg-amber-100 text-amber-600' : 'bg-gray-100 text-gray-400'}`}>
          {result?.thresholdCrossed ? 'Threshold Crossed' : 'Below Threshold'}
        </span>
      </div>

      {/* Tier-0 phrase */}
      {result?.tier0Triggered && result?.tier0Phrase && (
        <div className="mb-5 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
          <p className="text-xs text-red-500 font-medium mb-0.5">Matched phrase</p>
          <p className="text-xs text-red-700 font-mono">"{result.tier0Phrase}"</p>
        </div>
      )}

      {/* Dimensions */}
      <div className="space-y-3">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Dimensions</p>
        <DimensionBar label="Interaction Arc" value={result?.dimensions?.interactionArc} />
        <DimensionBar label="Human Authenticity" value={result?.dimensions?.humanAuthenticity} />
        <DimensionBar label="Reciprocity Index" value={result?.dimensions?.reciprocityIndex} />
        <DimensionBar label="Identity Stability" value={result?.dimensions?.identityStability} />
      </div>

      {!result && (
        <p className="text-xs text-gray-400 text-center mt-auto pt-4">
          Start the demo to see live analysis
        </p>
      )}
    </div>
  )
}
