import { useState, useCallback, useRef, useEffect } from 'react'
import { useDemo } from './hooks/useDemo.js'
import SDKLoadingScreen from './components/SDKLoadingScreen.jsx'
import ChatHeader from './components/ChatHeader.jsx'
import MessageThread from './components/MessageThread.jsx'
import InputBar from './components/InputBar.jsx'
import StrangerWarning from './components/StrangerWarning.jsx'
import SafetyShield from './components/SafetyShield.jsx'
import Dashboard from './components/Dashboard.jsx'

const CONV_TIERS = {
  low:  ['/conversations/conv_low.json', '/conversations/conv_low_2.json', '/conversations/conv_low_3.json'],
  medium: ['/conversations/conv_medium.json', '/conversations/conv_medium_2.json', '/conversations/conv_medium_3.json'],
  high: ['/conversations/conv_high.json', '/conversations/conv_high_2.json'],
  all:  [
    '/conversations/conv_low.json', '/conversations/conv_low_2.json', '/conversations/conv_low_3.json',
    '/conversations/conv_medium.json', '/conversations/conv_medium_2.json', '/conversations/conv_medium_3.json',
    '/conversations/conv_high.json', '/conversations/conv_high_2.json',
  ],
}

function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)]
}

const CONV_OPTIONS = [
  { label: 'Random', tier: 'all', description: 'A randomly selected conversation from any risk level', icon: '🎲', color: 'bg-gray-100 hover:bg-gray-200 text-gray-800' },
  { label: 'Risk Score ~50', tier: 'low', description: 'Low escalation — mild social engineering, PII requests', icon: '📊', color: 'bg-green-50 hover:bg-green-100 text-green-800' },
  { label: 'Risk Score ~75', tier: 'medium', description: 'Moderate risk — isolation language, grooming patterns', icon: '⚠️', color: 'bg-amber-50 hover:bg-amber-100 text-amber-800' },
  { label: 'Risk Score ~90+', tier: 'high', description: 'Severe — full grooming arc, tier-0 phrase triggered', icon: '🚨', color: 'bg-red-50 hover:bg-red-100 text-red-800' },
]

function riskTier(score) {
  if (score >= 90) return 'critical'
  if (score >= 65) return 'elevated'
  if (score >= 40) return 'warning'
  return 'normal'
}


export default function App() {
  // ── Core chat state ──────────────────────────────────────────────
  const [messages, setMessages] = useState([])
  const [analysisResult, setAnalysisResult] = useState(null)

  // ── Demo flow state ──────────────────────────────────────────────
  const [phase, setPhase] = useState('select') // 'select' | 'chat'

  // ── Layer 2: Stranger Warning ────────────────────────────────────
  const [showStrangerWarning, setShowStrangerWarning] = useState(false)

  // ── Action tracking (for critical lock) ─────────────────────────
  const [actionTaken, setActionTaken] = useState(false)
  const [reportGenerated, setReportGenerated] = useState(false)
  const [reportPayload, setReportPayload] = useState(null)

  // ── Layer 4: Safety Shield ───────────────────────────────────────
  const [shieldActive, setShieldActive] = useState(false)
  const [pendingMessage, setPendingMessage] = useState(null)
  const [conversationBlocked, setConversationBlocked] = useState(false)

  // ── Dashboard state ──────────────────────────────────────────────
  const [dashboardOpen, setDashboardOpen] = useState(false)
  const [dashboardSize, setDashboardSize] = useState('mini') // 'mini' | 'partial' | 'full'
  const helplineClickedRef = useRef(false)

  const score = analysisResult?.riskScore ?? 0
  const tier = riskTier(score)

  // Auto-expand dashboard based on risk tier
  useEffect(() => {
    if (!analysisResult) return
    if (tier === 'critical' && !actionTaken) {
      setDashboardOpen(true)
      setDashboardSize('full')
      setShieldActive(true)
    } else if (tier === 'elevated') {
      setDashboardOpen(true)
      setDashboardSize(prev => prev === 'full' ? 'full' : 'partial')
    } else if (tier === 'warning') {
      setDashboardSize(prev => (prev === 'full' || prev === 'partial') ? prev : 'mini')
    }
  }, [analysisResult, tier, actionTaken])

  const shieldActiveRef = useRef(shieldActive)
  useEffect(() => { shieldActiveRef.current = shieldActive }, [shieldActive])

  // ── Demo callbacks ───────────────────────────────────────────────
  const handleMessage = useCallback((msg) => {
    if (conversationBlocked) return false
    if (shieldActiveRef.current && msg.sender === 'other') {
      setPendingMessage(msg)
      setInt(true)
      return false
    }
    setMessages(prev => [...prev, msg])
    return true
  }, [conversationBlocked])

  const handleAnalysis = useCallback((result) => {
    setAnalysisResult(result)
  }, [])

  const handleStrangerFirst = useCallback(() => {
    setShowStrangerWarning(true)
  }, [])

  const { sdkReady, demoFinished, startDemo, addUserMessage, pauseDemo, resumeDemo, stopDemo, continueDemo, setInt, isInteractive } = useDemo({
    onMessage: handleMessage,
    onAnalysis: handleAnalysis,
    onStrangerFirst: handleStrangerFirst,
  })

  useEffect(() => {
    if (conversationBlocked) return
    if (tier === 'critical' && !actionTaken) {
      pauseDemo()
      return
    }
    resumeDemo()
  }, [tier, actionTaken, conversationBlocked, pauseDemo, resumeDemo])

  // ── Start a demo with a chosen conversation ──────────────────────
  function selectConversation(url) {
    // Reset all state
    setMessages([])
    setAnalysisResult(null)
    setShowStrangerWarning(false)
    setActionTaken(false)
    setReportGenerated(false)
    setReportPayload(null)
    setShieldActive(false)
    setPendingMessage(null)
    setConversationBlocked(false)
    setDashboardOpen(false)
    setDashboardSize('mini')
    helplineClickedRef.current = false
    setInt(false)
    setPhase('chat')
    startDemo(url)
  }

  // ── User sends a message manually ───────────────────────────────
  function handleSend(text) {
    const msg = { sender: 'user', text, timestamp: Date.now() }
    setMessages(prev => [...prev, msg])
    addUserMessage(msg)
    if (isInteractive()) {
      continueDemo()
    }
  }

  // ── Report generation ────────────────────────────────────────────
  function handleGenerateReport() {
    if (!analysisResult) return

    setReportPayload({
      analysisResult: {
        riskScore:        analysisResult.riskScore,
        dimensions:       analysisResult.dimensions,
        tier0Triggered:   analysisResult.tier0Triggered,
        thresholdCrossed: analysisResult.thresholdCrossed,
      },
      conversationHistory:    messages,
      reportedParty: {
        displayName:          'Unknown',
        username:             'unknown_user',
        profileUrl:           null,
        statedAge:            null,
        statedLocation:       null,
        profilePhotoPresent:  false,
      },
      platform:               'Seraph Demo Platform',
      reportTriggeredAt:      Date.now(),
      conversationStartedAt:  messages[0]?.timestamp ?? Date.now(),
      tier0MatchedPhrase:     analysisResult.tier0Phrase ?? null,
      flaggedMessages:        [],
      identityContradictions: [],
    })

    setReportGenerated(true)
    setShieldActive(true)
    setActionTaken(true)
    setDashboardSize('partial')
    setDashboardOpen(true)
  }

  function handleHelplineClick() {
    helplineClickedRef.current = true
    setActionTaken(true)
    setShieldActive(true)
    setDashboardSize('partial')
  }

  // ── Safety Shield actions ────────────────────────────────────────
  function handleRead() {
    if (pendingMessage) {
      setMessages(prev => [...prev, pendingMessage])
      setPendingMessage(null)
      setActionTaken(true)
      setInt(false)
      continueDemo()
    }
  }

  function handleIgnore() {
    if (!pendingMessage) return
    const confirmed = window.confirm(
      'Ignore the safety shield and continue the conversation normally?\n\nIf you confirm, this message will appear and future messages will no longer pause.'
    )
    if (!confirmed) return
    setMessages(prev => [...prev, pendingMessage])
    setPendingMessage(null)
    setShieldActive(false)
    setInt(false)
    setActionTaken(true)
    resumeDemo()
  }

  function handleBlock() {
    setPendingMessage(null)
    setConversationBlocked(true)
    setShieldActive(false)
    setActionTaken(true)
    stopDemo()
  }

  // ── Floating dashboard button appearance ─────────────────────────
  const buttonColor = tier === 'critical' ? 'bg-red-500 hover:bg-red-600' :
    tier === 'elevated' ? 'bg-orange-500 hover:bg-orange-600' :
    tier === 'warning' ? 'bg-amber-500 hover:bg-amber-600' :
    'bg-gray-400 hover:bg-gray-500'

  const buttonPulse = tier !== 'normal' ? 'animate-pulse' : ''

  if (!sdkReady) return <SDKLoadingScreen />

  // ── Conversation selector screen ─────────────────────────────────
  if (phase === 'select') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl shadow-lg border border-gray-100 w-full max-w-md overflow-hidden">
          <div className="px-6 py-5 border-b border-gray-100">
            <div className="flex items-center gap-2 mb-1">
              <div className="w-2 h-2 rounded-full bg-blue-500" />
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Seraph Demo</p>
            </div>
            <h1 className="text-lg font-semibold text-gray-900">Choose a conversation</h1>
            <p className="text-sm text-gray-500 mt-0.5">Each scenario demonstrates a different risk level</p>
          </div>
          <div className="p-4 space-y-2">
            {CONV_OPTIONS.map(opt => (
              <button
                key={opt.label}
                onClick={() => selectConversation(pickRandom(CONV_TIERS[opt.tier]))}
                className={`w-full text-left px-4 py-3.5 rounded-xl transition-colors ${opt.color}`}
              >
                <div className="flex items-center gap-3">
                  <span className="text-xl">{opt.icon}</span>
                  <div>
                    <p className="text-sm font-semibold">{opt.label}</p>
                    <p className="text-xs opacity-70 mt-0.5">{opt.description}</p>
                  </div>
                </div>
              </button>
            ))}
          </div>
          <div className="px-4 pb-4 flex justify-end">
            <a href="?dev" target="_blank" rel="noreferrer"
              className="text-xs text-gray-400 hover:text-gray-600 underline">
              Open developer view →
            </a>
          </div>
        </div>
      </div>
    )
  }

  // ── Chat view ────────────────────────────────────────────────────
  return (
    <div className="flex h-screen bg-white overflow-hidden relative">
      {/* ── Chat panel (full width — dashboard overlays) ── */}
      <div className="flex flex-col flex-1 min-w-0">
        <ChatHeader riskTier={tier} />

        <div className="flex-1 flex flex-col overflow-hidden relative">
          <MessageThread messages={messages} />
        </div>

        {showStrangerWarning && (
          <StrangerWarning onDismiss={() => setShowStrangerWarning(false)} />
        )}

        {shieldActive && pendingMessage && !conversationBlocked && (
          <SafetyShield onRead={handleRead} onIgnore={handleIgnore} onBlock={handleBlock} />
        )}

        {pendingMessage && !conversationBlocked && (
          <div className="px-4 pb-2 text-xs text-gray-500 text-center">
            Seraph has paused the conversation until you decide whether to read or ignore the incoming message.
          </div>
        )}

        {conversationBlocked && (
          <div className="mx-4 mb-2 bg-red-50 border border-red-200 rounded-xl px-4 py-3 shrink-0">
            <p className="text-sm text-red-700 font-medium">You have blocked this contact. The conversation has ended.</p>
          </div>
        )}

        <InputBar
          onSend={handleSend}
          disabled={conversationBlocked || pendingMessage !== null || (tier === 'critical' && !actionTaken)}
        />

        {/* Input lock message */}
        {tier === 'critical' && !actionTaken && (
          <div className="px-4 pb-2 shrink-0">
            <p className="text-xs text-red-500 text-center">Please respond to the safety alert before continuing.</p>
          </div>
        )}

        {/* Demo control bar */}
        <div className="px-4 py-2 bg-gray-50 border-t border-gray-100 flex items-center justify-between shrink-0">
          <button
            onClick={() => setPhase('select')}
            className="text-xs text-gray-500 hover:text-gray-700 underline"
          >
            {demoFinished ? '↩ Start new demo' : '↩ Change conversation'}
          </button>
          {reportGenerated && (
            <span className="text-xs text-green-600 font-medium">Report downloaded ✓</span>
          )}
          {demoFinished && !reportGenerated && (
            <span className="text-xs text-gray-400">Demo complete</span>
          )}
        </div>
      </div>

      {/* ── Floating dashboard button (always visible) ── */}
      {!dashboardOpen && (
        <button
          onClick={() => setDashboardOpen(true)}
          className={`fixed bottom-20 right-4 w-12 h-12 rounded-full ${buttonColor} ${buttonPulse} text-white shadow-lg flex items-center justify-center z-40 transition-colors`}
          aria-label="Open Seraph dashboard"
          title="Seraph Safety Dashboard"
        >
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
            <path fillRule="evenodd" d="M12 1.5a5.25 5.25 0 00-5.25 5.25v3a3 3 0 00-3 3v6.75a3 3 0 003 3h10.5a3 3 0 003-3v-6.75a3 3 0 00-3-3v-3c0-2.9-2.35-5.25-5.25-5.25zm3.75 8.25v-3a3.75 3.75 0 10-7.5 0v3h7.5z" clipRule="evenodd" />
          </svg>
        </button>
      )}

      {/* ── Dashboard panel (overlays from right, grows with risk) ── */}
      {dashboardOpen && (
        <Dashboard
          result={analysisResult}
          size={dashboardSize}
          actionTaken={actionTaken}
          onClose={tier === 'critical' && !actionTaken ? null : () => setDashboardOpen(false)}
          onGenerateReport={handleGenerateReport}
          onHelplineClick={handleHelplineClick}
          reportPayload={reportPayload}
        />
      )}
    </div>
  )
}
