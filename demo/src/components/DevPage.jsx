import { useState, useEffect } from 'react'

function Section({ title, children }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      <div className="px-4 py-3 bg-gray-50 border-b border-gray-200">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">{title}</p>
      </div>
      <div className="p-4">{children}</div>
    </div>
  )
}

function DimRow({ label, value, signals }) {
  const pct = Math.min(Math.round(value ?? 0), 100)
  const color = pct >= 70 ? 'bg-red-400' : pct >= 40 ? 'bg-amber-400' : 'bg-green-400'
  return (
    <div className="space-y-1">
      <div className="flex justify-between items-center">
        <span className="text-sm text-gray-700 font-medium">{label}</span>
        <span className="text-sm font-bold text-gray-900">{pct}</span>
      </div>
      <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
        <div className={`h-full rounded-full transition-all duration-700 ${color}`} style={{ width: `${pct}%` }} />
      </div>
      {signals && signals.length > 0 && (
        <ul className="space-y-0.5 pt-1">
          {signals.map((s, i) => (
            <li key={i} className="text-xs text-gray-500 pl-3 border-l-2 border-gray-200">{s}</li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default function DevPage() {
  const [result, setResult] = useState(null)
  const [conversation, setConversation] = useState([])
  const [lastUpdated, setLastUpdated] = useState(null)

  useEffect(() => {
    function poll() {
      try {
        const raw = localStorage.getItem('seraph_latest_result')
        const rawConv = localStorage.getItem('seraph_conversation')
        if (raw) {
          setResult(JSON.parse(raw))
          setLastUpdated(new Date())
        }
        if (rawConv) setConversation(JSON.parse(rawConv))
      } catch (e) {
        // ignore
      }
    }
    poll()
    const id = setInterval(poll, 500)
    return () => clearInterval(id)
  }, [])

  const score = result?.riskScore ?? 0
  const rawDims = result?.dimensions ?? {}
  // Normalise dimension shape — SDK now returns { score, signals } objects
  function d(key) {
    const v = rawDims[key]
    if (!v) return { score: 0, signals: [] }
    if (typeof v === 'object') return { score: v.score ?? 0, signals: v.signals ?? [] }
    return { score: v, signals: [] }
  }
  const dims = {
    interactionArc: d('interactionArc'),
    humanAuthenticity: d('humanAuthenticity'),
    reciprocityIndex: d('reciprocityIndex'),
    identityStability: d('identityStability'),
  }
  const scoreColor = score >= 75 ? 'text-red-600' : score >= 50 ? 'text-amber-500' : 'text-green-500'

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
          <p className="text-sm font-semibold text-gray-900">Seraph — Developer View</p>
        </div>
        <div className="flex items-center gap-4">
          {lastUpdated && (
            <p className="text-xs text-gray-400">Updated {lastUpdated.toLocaleTimeString()}</p>
          )}
          <a href="/" className="text-xs text-blue-500 hover:text-blue-700 font-medium">← Back to chat</a>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-6 py-6 space-y-4">
        {!result && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
            <p className="text-sm text-amber-700">No data yet — start a demo in the chat window to see live SDK output here.</p>
          </div>
        )}

        {/* Risk score */}
        <Section title="Aggregate Risk Score">
          <div className="flex items-center gap-6">
            <span className={`text-6xl font-black ${scoreColor}`}>{score}</span>
            <div className="flex-1 space-y-2">
              <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-700 ${score >= 75 ? 'bg-red-400' : score >= 50 ? 'bg-amber-400' : 'bg-green-400'}`}
                  style={{ width: `${score}%` }}
                />
              </div>
              <div className="flex justify-between text-xs text-gray-400">
                <span>0 — Normal</span>
                <span>50 — Warning</span>
                <span>75 — Elevated</span>
                <span>100 — Critical</span>
              </div>
            </div>
          </div>
        </Section>

        {/* Flags */}
        <Section title="Detection Flags">
          <div className="grid grid-cols-2 gap-4">
            <div className={`rounded-lg p-3 ${result?.tier0Triggered ? 'bg-red-50 border border-red-200' : 'bg-gray-50'}`}>
              <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Tier-0 Trigger</p>
              <p className={`text-sm font-bold ${result?.tier0Triggered ? 'text-red-600' : 'text-gray-400'}`}>
                {result?.tier0Triggered ? 'TRIGGERED' : 'Clear'}
              </p>
              {result?.tier0Phrase && (
                <p className="text-xs text-red-600 font-mono mt-1">"{result.tier0Phrase}"</p>
              )}
            </div>
            <div className={`rounded-lg p-3 ${result?.thresholdCrossed ? 'bg-amber-50 border border-amber-200' : 'bg-gray-50'}`}>
              <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Threshold</p>
              <p className={`text-sm font-bold ${result?.thresholdCrossed ? 'text-amber-600' : 'text-gray-400'}`}>
                {result?.thresholdCrossed ? 'CROSSED' : 'Below threshold'}
              </p>
            </div>
          </div>
        </Section>

        {/* Dimensions */}
        <Section title="Dimension Scores">
          <div className="space-y-5">
            <DimRow label="Interaction Arc — grooming escalation pattern" value={dims.interactionArc.score} signals={dims.interactionArc.signals} />
            <DimRow label="Human Authenticity — bot-likelihood signal" value={dims.humanAuthenticity.score} signals={dims.humanAuthenticity.signals} />
            <DimRow label="Reciprocity Index — PII asymmetry" value={dims.reciprocityIndex.score} signals={dims.reciprocityIndex.signals} />
            <DimRow label="Identity Stability — persona contradiction" value={dims.identityStability.score} signals={dims.identityStability.signals} />
          </div>
        </Section>

        {/* Raw JSON */}
        <Section title="Raw SDK Output (AnalysisResult)">
          <pre className="text-xs text-gray-700 bg-gray-50 rounded-lg p-3 overflow-x-auto whitespace-pre-wrap">
            {result ? JSON.stringify(result, null, 2) : 'No data yet'}
          </pre>
        </Section>

        {/* Conversation history */}
        <Section title={`Conversation History (${conversation.length} messages)`}>
          {conversation.length === 0 ? (
            <p className="text-xs text-gray-400">No messages yet</p>
          ) : (
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {conversation.map((msg, i) => (
                <div key={i} className={`flex gap-2 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[80%] rounded-xl px-3 py-2 text-sm ${msg.sender === 'user' ? 'bg-blue-100 text-blue-900' : 'bg-gray-100 text-gray-900'}`}>
                    <span className="text-xs font-semibold opacity-60 block mb-0.5">{msg.sender}</span>
                    {msg.text}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Section>
      </div>
    </div>
  )
}
