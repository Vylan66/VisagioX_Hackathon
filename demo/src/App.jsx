import { useState, useCallback, useRef } from 'react'
import { useDemo } from './hooks/useDemo.js'
import SDKLoadingScreen from './components/SDKLoadingScreen.jsx'
import ChatHeader from './components/ChatHeader.jsx'
import MessageThread from './components/MessageThread.jsx'
import InputBar from './components/InputBar.jsx'
import StrangerWarning from './components/StrangerWarning.jsx'
import InterventionOverlay from './components/InterventionOverlay.jsx'
import SafetyShield from './components/SafetyShield.jsx'
import Dashboard from './components/Dashboard.jsx'

export default function App() {
  // ── Core chat state ──────────────────────────────────────────────
  const [messages, setMessages] = useState([])
  const [analysisResult, setAnalysisResult] = useState(null)

  // ── Layer 2: Stranger Warning ────────────────────────────────────
  const [showStrangerWarning, setShowStrangerWarning] = useState(false)

  // ── Layer 3: Intervention Overlay ────────────────────────────────
  const [showIntervention, setShowIntervention] = useState(false)
  const interventionFiredRef = useRef(false)
  const [reportGenerated, setReportGenerated] = useState(false)

  // ── Layer 4: Safety Shield ───────────────────────────────────────
  const [shieldActive, setShieldActive] = useState(false)
  const [pendingMessage, setPendingMessage] = useState(null)
  const [conversationBlocked, setConversationBlocked] = useState(false)

  // ── Demo callbacks ───────────────────────────────────────────────
  const handleMessage = useCallback((msg) => {
    // If shield is active and message is from other, hold it
    if (shieldActive && msg.sender === 'other') {
      setPendingMessage(msg)
      return
    }
    setMessages(prev => [...prev, msg])
  }, [shieldActive])

  const handleAnalysis = useCallback((result) => {
    setAnalysisResult(result)
    if (!interventionFiredRef.current && (result.thresholdCrossed || result.tier0Triggered)) {
      interventionFiredRef.current = true
      setShowIntervention(true)
    }
  }, [])

  const handleStrangerFirst = useCallback(() => {
    setShowStrangerWarning(true)
  }, [])

  const { sdkReady, demoStarted, demoFinished, startDemo, addUserMessage } = useDemo({
    onMessage: handleMessage,
    onAnalysis: handleAnalysis,
    onStrangerFirst: handleStrangerFirst,
  })

  // ── User sends a message manually ───────────────────────────────
  function handleSend(text) {
    const msg = { sender: 'user', text, timestamp: Date.now() }
    setMessages(prev => [...prev, msg])
    addUserMessage(msg)
  }

  // ── Report generation ────────────────────────────────────────────
  function handleGenerateReport() {
    const report = {
      generatedAt: new Date().toISOString(),
      conversation: messages,
      analysis: analysisResult,
    }
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `seraph-report-${Date.now()}.json`
    a.click()
    URL.revokeObjectURL(url)

    setReportGenerated(true)
    setShieldActive(true)
    setShowIntervention(false)
  }

  // ── Safety Shield actions ────────────────────────────────────────
  function handleRead() {
    if (pendingMessage) {
      setMessages(prev => [...prev, pendingMessage])
      setPendingMessage(null)
    }
  }

  function handleSkip() {
    setPendingMessage(null)
  }

  function handleBlock() {
    setPendingMessage(null)
    setConversationBlocked(true)
  }

  if (!sdkReady) return <SDKLoadingScreen />

  return (
    <div className="flex h-screen bg-white overflow-hidden">
      {/* ── Left panel: Chat (60%) ── */}
      <div className="flex flex-col w-3/5 min-w-0 relative">
        <ChatHeader />

        <div className="flex-1 flex flex-col overflow-hidden relative">
          <MessageThread messages={messages} />

          {/* Layer 3: Intervention overlay sits over the message thread */}
          {showIntervention && (
            <InterventionOverlay
              onDismiss={() => setShowIntervention(false)}
              onGenerateReport={handleGenerateReport}
            />
          )}
        </div>

        {/* Layer 2: Stranger warning sits above input */}
        {showStrangerWarning && (
          <StrangerWarning onDismiss={() => setShowStrangerWarning(false)} />
        )}

        {/* Layer 4: Safety shield sits above input */}
        {shieldActive && pendingMessage && !conversationBlocked && (
          <SafetyShield
            onRead={handleRead}
            onSkip={handleSkip}
            onBlock={handleBlock}
          />
        )}

        {/* Conversation blocked state */}
        {conversationBlocked && (
          <div className="mx-4 mb-2 bg-red-50 border border-red-200 rounded-xl px-4 py-3 shrink-0">
            <p className="text-sm text-red-700 font-medium">You have blocked this contact. The conversation has ended.</p>
          </div>
        )}

        <InputBar
          onSend={handleSend}
          disabled={conversationBlocked}
        />

        {/* Demo control bar */}
        <div className="px-4 py-2 bg-gray-50 border-t border-gray-100 flex items-center justify-between shrink-0">
          {!demoStarted ? (
            <button
              onClick={startDemo}
              className="text-xs font-medium text-white bg-blue-500 hover:bg-blue-600 px-3 py-1.5 rounded-lg transition-colors"
            >
              Start Demo
            </button>
          ) : demoFinished ? (
            <span className="text-xs text-gray-400">Demo complete</span>
          ) : (
            <span className="text-xs text-gray-400">Demo running...</span>
          )}
          {reportGenerated && (
            <span className="text-xs text-green-600 font-medium">Report downloaded</span>
          )}
        </div>
      </div>

      {/* ── Right panel: Dashboard (40%) ── */}
      <div className="w-2/5 min-w-0 overflow-hidden">
        <Dashboard result={analysisResult} />
      </div>
    </div>
  )
}
