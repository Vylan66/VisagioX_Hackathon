import { useState, useCallback, useRef, useEffect } from 'react'
import seraphLogo from './assets/seraph-logo.png'
import { useDemo } from './hooks/useDemo.js'
import SDKLoadingScreen from './components/SDKLoadingScreen.jsx'
import ChatHeader from './components/ChatHeader.jsx'
import MessageThread from './components/MessageThread.jsx'
import InputBar from './components/InputBar.jsx'
import StrangerWarning from './components/StrangerWarning.jsx'
import SafetyShield from './components/SafetyShield.jsx'
import Dashboard, { getDynamicMessage } from './components/Dashboard.jsx'
import { deriveFlaggedMessages } from './utils/deriveFlaggedMessages.js'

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
  {
    label: 'Low-Risk Scenario',
    tier: 'low',
    score: '~50',
    context: 'Initial Contact',
    strangerName: 'Alex',
    description: 'An adult makes contact with a young person through a public online platform. The exchange involves casual conversation alongside early requests for personal details including age, location and school.',
    accent: '#16a34a',
    bg: '#f0fdf4',
    hoverBg: '#dcfce7',
    badgeBg: '#dcfce7',
    badgeText: '#166534',
    borderColor: '#bbf7d0',
  },
  {
    label: 'Medium-Risk Scenario',
    tier: 'medium',
    score: '~75',
    context: 'Escalating Patterns',
    strangerName: 'Jordan',
    description: 'The conversation moves beyond casual rapport. Patterns consistent with isolation attempts and boundary-testing language emerge, including suggestions to shift communication to a private channel.',
    accent: '#d97706',
    bg: '#fffbeb',
    hoverBg: '#fef3c7',
    badgeBg: '#fef3c7',
    badgeText: '#92400e',
    borderColor: '#fde68a',
  },
  {
    label: 'High-Risk Scenario',
    tier: 'high',
    score: '90+',
    context: 'Full Escalation Arc',
    strangerName: 'Chris',
    description: 'A sustained interaction where multiple high-risk behavioural markers are present across the conversation timeline. The system detects high-specificity language alongside a full escalation pattern.',
    accent: '#dc2626',
    bg: '#fff1f2',
    hoverBg: '#ffe4e6',
    badgeBg: '#fee2e2',
    badgeText: '#991b1b',
    borderColor: '#fecaca',
  },
  {
    label: 'Real Conversation',
    mode: 'pan12',
    tier: null,
    score: null,
    strangerName: null,
    context: 'PAN12 Dataset',
    description: 'Live SDK analysis of a real predatory conversation from the PAN12 benchmark dataset',
    accent: '#7c3aed',
    bg: '#f5f3ff',
    hoverBg: '#ede9fe',
    badgeBg: '#ede9fe',
    badgeText: '#5b21b6',
    borderColor: '#ddd6fe',
  },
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
  const [strangerName, setStrangerName] = useState(null)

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
  const [userOpenedDashboard, setUserOpenedDashboard] = useState(false)
  const helplineClickedRef = useRef(false)

  const score = analysisResult?.riskScore ?? 0
  const tier = riskTier(score)

  // Auto-open dashboard only for critical — warning/elevated use the notification card
  useEffect(() => {
    if (!analysisResult) return
    if (tier === 'critical' && !actionTaken) {
      setDashboardOpen(true)
      setDashboardSize('full')
      setShieldActive(true)
    } else if (tier === 'elevated') {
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
  function selectConversation(url, name) {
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
    setUserOpenedDashboard(false)
    helplineClickedRef.current = false
    setInt(false)
    setStrangerName(name ?? null)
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
  function handleGenerateReport(annotations) {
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
      flaggedMessages:        deriveFlaggedMessages(messages),
      identityContradictions: [],
      userAnnotations:        annotations ?? null,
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

  const dynamicMessage = getDynamicMessage(analysisResult, messages)

  if (!sdkReady) return <SDKLoadingScreen />

  // ── Conversation selector screen ─────────────────────────────────
  if (phase === 'select') {
    return (
      <div className="min-h-screen relative overflow-hidden flex items-center justify-center p-6"
        style={{ background: 'linear-gradient(145deg, #f0f4ff 0%, #f8faff 45%, #eef2ff 100%)' }}>

        {/* Background glow blobs */}
        <div className="absolute pointer-events-none" style={{
          top: '-10%', right: '-8%', width: '520px', height: '520px', borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(99,102,241,0.13) 0%, transparent 65%)',
        }} />
        <div className="absolute pointer-events-none" style={{
          bottom: '-12%', left: '-10%', width: '440px', height: '440px', borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(59,130,246,0.10) 0%, transparent 65%)',
        }} />
        <div className="absolute pointer-events-none" style={{
          top: '35%', left: '5%', width: '280px', height: '280px', borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(139,92,246,0.06) 0%, transparent 65%)',
        }} />

        <div className="w-full max-w-lg relative z-10">
          {/* Brand header */}
          <div className="flex items-center gap-4 mb-8">
            {/* Seraph logo */}
            <div className="flex-shrink-0" style={{
              filter: 'drop-shadow(0 0 10px rgba(96,165,250,0.7)) drop-shadow(0 0 24px rgba(37,99,235,0.45))',
            }}>
              <img src={seraphLogo} alt="Seraph" style={{ width: 58, height: 58, objectFit: 'contain' }} />
            </div>

            <div>
              <p className="text-xs font-bold uppercase tracking-widest mb-0.5" style={{ color: '#6366f1' }}>Seraph</p>
              <h1 className="text-2xl font-bold text-gray-900 tracking-tight leading-tight">Select a scenario</h1>
              <p className="text-sm text-gray-500 mt-1 leading-snug">
                Each scenario demonstrates the detection engine at a different stage of risk escalation.
              </p>
            </div>
          </div>

          {/* Scenario cards */}
          <div className="space-y-2.5">
            {CONV_OPTIONS.map(opt => (
              <button
                key={opt.label}
                onClick={() => selectConversation(opt.mode === 'pan12' ? 'pan12' : pickRandom(CONV_TIERS[opt.tier]), opt.strangerName)}
                className="w-full text-left rounded-2xl overflow-hidden transition-all duration-150 group"
                style={{
                  background: opt.bg,
                  border: `1px solid ${opt.borderColor}`,
                  boxShadow: '0 1px 4px rgba(0,0,0,0.06), 0 0 0 0 transparent',
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.background = opt.hoverBg
                  e.currentTarget.style.boxShadow = `0 4px 16px rgba(0,0,0,0.08), 0 0 0 2px ${opt.accent}22`
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.background = opt.bg
                  e.currentTarget.style.boxShadow = '0 1px 4px rgba(0,0,0,0.06), 0 0 0 0 transparent'
                }}
              >
                <div className="flex items-stretch">
                  {/* Left accent bar */}
                  <div className="w-1 flex-shrink-0" style={{ background: opt.accent }} />

                  <div className="flex-1 px-5 py-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        {/* Context label */}
                        <p className="text-xs font-bold uppercase tracking-wider mb-1" style={{ color: opt.accent }}>
                          {opt.context}
                        </p>
                        {/* Title */}
                        <p className="text-sm font-semibold text-gray-900">{opt.label}</p>
                        {/* Description */}
                        <p className="text-xs text-gray-500 mt-1.5 leading-relaxed pr-2">{opt.description}</p>
                      </div>

                      <div className="flex-shrink-0 flex flex-col items-end gap-2 pt-0.5">
                        {/* Risk score badge */}
                        {opt.score
                          ? <>
                              <span className="text-sm font-black font-mono px-2.5 py-1 rounded-lg leading-none"
                                style={{ background: opt.badgeBg, color: opt.badgeText, border: `1px solid ${opt.borderColor}` }}>
                                {opt.score}
                              </span>
                              <span className="text-xs text-gray-400">risk score</span>
                            </>
                          : <span className="text-xs px-2.5 py-1 rounded-lg font-medium"
                              style={{ background: opt.badgeBg, color: opt.badgeText, border: `1px solid ${opt.borderColor}` }}>
                              Any
                            </span>
                        }
                      </div>
                    </div>
                  </div>

                  {/* Arrow */}
                  <div className="flex items-center pr-4 pl-1 flex-shrink-0">
                    <svg className="w-4 h-4 transition-colors" style={{ color: '#d1d5db' }}
                      fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                    </svg>
                  </div>
                </div>
              </button>
            ))}
          </div>

          {/* Footer */}
          <div className="mt-6 flex items-center justify-between">
            <p className="text-xs text-gray-400">Powered by the Seraph detection engine</p>
            <div className="flex flex-col items-end gap-1">
              <a href="?dev" target="_blank" rel="noreferrer"
                className="text-xs font-medium text-indigo-400 hover:text-indigo-600 transition-colors">
                Developer view →
              </a>
              <a href="?moderator" target="_blank" rel="noreferrer"
                className="text-xs font-medium text-slate-400 hover:text-slate-600 transition-colors">
                Moderator view →
              </a>
            </div>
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
        <ChatHeader
          riskTier={tier}
          dynamicMessage={dynamicMessage}
          onOpenDashboard={() => { setUserOpenedDashboard(true); setDashboardOpen(true) }}
          strangerName={strangerName}
        />

        <div className="flex-1 flex flex-col overflow-hidden relative">
          <MessageThread messages={messages} riskTier={tier} strangerName={strangerName} />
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
            <p className="text-xs text-center" style={{ color: '#64748b' }}>Take a moment to look at the Seraph message before continuing.</p>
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
          conversationHistory={messages}
          userOpened={userOpenedDashboard}
        />
      )}
    </div>
  )
}
