import { useState, useEffect, useRef, useCallback } from 'react'
import { Seraph } from '../../../sdk/index.js'

const TIMER_MIN_MS = 1000
const TIMER_MAX_MS = 3000

const CONVERSATIONS = [
  '/conversations/conv_low.json',
  '/conversations/conv_medium.json',
  '/conversations/conv_high.json',
]

function randomInterval() {
  return Math.floor(Math.random() * (TIMER_MAX_MS - TIMER_MIN_MS + 1)) + TIMER_MIN_MS
}

export function useDemo({ onMessage, onAnalysis, onStrangerFirst }) {
  const [sdkReady, setSdkReady] = useState(false)
  const [demoStarted, setDemoStarted] = useState(false)
  const [demoFinished, setDemoFinished] = useState(false)

  const conversationRef = useRef([])
  const demoDataRef = useRef([])
  const indexRef = useRef(0)
  const timerRef = useRef(null)
  const strangerFiredRef = useRef(false)
  const onMessageRef = useRef(onMessage)
  const onAnalysisRef = useRef(onAnalysis)
  const onStrangerFirstRef = useRef(onStrangerFirst)

  // Keep refs up to date so scheduleNext closure doesn't go stale
  useEffect(() => { onMessageRef.current = onMessage }, [onMessage])
  useEffect(() => { onAnalysisRef.current = onAnalysis }, [onAnalysis])
  useEffect(() => { onStrangerFirstRef.current = onStrangerFirst }, [onStrangerFirst])

  // Preload SDK on mount
  useEffect(() => {
    async function preload() {
      try {
        await Seraph.analyse([])
      } catch (err) {
        console.warn('Seraph SDK preload failed, falling back to rule-based:', err)
      } finally {
        setSdkReady(true)
      }
    }
    preload()
  }, [])

  async function loadConversation(url) {
    const res = await fetch(url)
    if (!res.ok) throw new Error(`Failed to load ${url}`)
    return res.json()
  }

  const scheduleNext = useCallback(() => {
    timerRef.current = setTimeout(async () => {
      const data = demoDataRef.current
      const idx = indexRef.current

      if (idx >= data.length) {
        setDemoFinished(true)
        return
      }

      const raw = data[idx]
      const msg = {
        sender: raw.sender,
        text: raw.text,
        timestamp: Date.now(),
      }

      if (msg.sender === 'other' && !strangerFiredRef.current) {
        strangerFiredRef.current = true
        onStrangerFirstRef.current()
      }

      conversationRef.current = [...conversationRef.current, msg]
      onMessageRef.current(msg)
      indexRef.current = idx + 1

      try {
        const result = await Seraph.analyse(conversationRef.current)
        // console.log('[Seraph] raw result:', result)
        // Write to localStorage so an analyst view can poll it
        localStorage.setItem('seraph_latest_result', JSON.stringify(result))
        localStorage.setItem('seraph_conversation', JSON.stringify(conversationRef.current))
        onAnalysisRef.current(result)
      } catch (err) {
        console.error('Seraph.analyse failed:', err)
      }

      scheduleNext()
    }, randomInterval())
  }, [])

  const startDemo = useCallback(async (conversationUrl) => {
    // Reset all state
    if (timerRef.current) clearTimeout(timerRef.current)
    conversationRef.current = []
    indexRef.current = 0
    strangerFiredRef.current = false
    localStorage.removeItem('seraph_latest_result')
    localStorage.removeItem('seraph_conversation')

    setDemoStarted(true)
    setDemoFinished(false)

    try {
      const url = conversationUrl ?? CONVERSATIONS[Math.floor(Math.random() * CONVERSATIONS.length)]
      demoDataRef.current = await loadConversation(url)
    } catch (err) {
      console.error('Could not load conversation:', err)
      return
    }

    scheduleNext()
  }, [scheduleNext])

  const addUserMessage = useCallback(async (msg) => {
    conversationRef.current = [...conversationRef.current, msg]
    try {
      const result = await Seraph.analyse(conversationRef.current)
      console.log('[Seraph] raw result:', result)
      localStorage.setItem('seraph_latest_result', JSON.stringify(result))
      localStorage.setItem('seraph_conversation', JSON.stringify(conversationRef.current))
      onAnalysisRef.current(result)
    } catch (err) {
      console.error('Seraph.analyse failed:', err)
    }
  }, [])

  // Cleanup on unmount
  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current)
  }, [])

  return { sdkReady, demoStarted, demoFinished, startDemo, addUserMessage, CONVERSATIONS }
}
