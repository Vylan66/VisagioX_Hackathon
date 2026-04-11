import { useState, useEffect, useRef, useCallback } from 'react'
import { Seraph } from '../../../sdk/index.js'
import {
  loadPAN12Data,
  selectRandomConversation,
  transformConversation,
} from '../utils/pan12Loader.js'

const TIMER_MIN_MS = 1000
const TIMER_MAX_MS = 3000

// Fallback: synthetic conversations if PAN12 fails
const SYNTHETIC_CONVERSATIONS = [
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
  const pausedRef = useRef(false)
  const stoppedRef = useRef(false)
  const isInteractiveRef = useRef(false)
  const onMessageRef = useRef(onMessage)
  const onAnalysisRef = useRef(onAnalysis)
  const onStrangerFirstRef = useRef(onStrangerFirst)

  // Define the functions
  const setIsInteractive = useCallback((val) => { isInteractiveRef.current = val }, [])
  const getIsInteractive = useCallback(() => isInteractiveRef.current, [])

  // Keep refs up to date so scheduleNext closure doesn't go stale
  useEffect(() => { onMessageRef.current = onMessage }, [onMessage])
  useEffect(() => { onAnalysisRef.current = onAnalysis }, [onAnalysis])
  useEffect(() => { onStrangerFirstRef.current = onStrangerFirst }, [onStrangerFirst])

  // Preload SDK on mount
  useEffect(() => {
    setSdkReady(true)
    async function preload() {
      try {
        await Seraph.analyse([])
      } catch (err) {
        console.warn('Seraph SDK preload failed, falling back to rule-based:', err)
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
    if (pausedRef.current || stoppedRef.current) return

    timerRef.current = setTimeout(async () => {
      if (pausedRef.current || stoppedRef.current) return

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

      if (isInteractiveRef.current && msg.sender === 'user') {
        indexRef.current = idx + 1
        if (idx + 1 < data.length) {
          scheduleNext()
        }
        return
      }

      if (msg.sender === 'other' && !strangerFiredRef.current) {
        strangerFiredRef.current = true
        onStrangerFirstRef.current()
      }

      conversationRef.current = [...conversationRef.current, msg]
      const continueProcessing = onMessageRef.current(msg)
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

      if (continueProcessing !== false && !pausedRef.current && !stoppedRef.current) {
        scheduleNext()
      }
    }, randomInterval())
  }, [])

  const startDemo = useCallback(async (conversationUrl) => {
    // Reset all state
    if (timerRef.current) clearTimeout(timerRef.current)
    conversationRef.current = []
    indexRef.current = 0
    strangerFiredRef.current = false
    pausedRef.current = false
    stoppedRef.current = false
    isInteractiveRef.current = false
    localStorage.removeItem('seraph_latest_result')
    localStorage.removeItem('seraph_conversation')

    setDemoStarted(true)
    setDemoFinished(false)

    try {
      // Try to load PAN12 data first (real predatory conversations)
      if (!conversationUrl) {
        try {
          console.log('[Demo] Loading PAN12 predatory conversation data...')
          const pan12Conversations = await loadPAN12Data()
          const selected = selectRandomConversation(pan12Conversations)
          demoDataRef.current = transformConversation(selected)
          console.log(`[Demo] Loaded PAN12 conversation: ${selected.id}`)
        } catch (pan12Err) {
          console.warn('[Demo] PAN12 load failed, falling back to synthetic conversations:', pan12Err)
          // Fallback: load synthetic conversation from local JSON
          const syntheticUrl = SYNTHETIC_CONVERSATIONS[
            Math.floor(Math.random() * SYNTHETIC_CONVERSATIONS.length)
          ]
          demoDataRef.current = await loadConversation(syntheticUrl)
          console.log('[Demo] Using synthetic conversation:', syntheticUrl)
        }
      } else {
        // Use provided conversation URL
        demoDataRef.current = await loadConversation(conversationUrl)
      }
    } catch (err) {
      console.error('[Demo] Could not load conversation:', err)
      return
    }

    scheduleNext()
  }, [scheduleNext])

  const pauseDemo = useCallback(() => {
    pausedRef.current = true
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }, [])

  const resumeDemo = useCallback(() => {
    if (pausedRef.current) {
      pausedRef.current = false
    }
    if (stoppedRef.current) return
    // Clear any pending timeout before scheduling the next one
    if (timerRef.current) {
      clearTimeout(timerRef.current)
    }
    timerRef.current = null
    const data = demoDataRef.current
    if (indexRef.current >= data.length) return
    scheduleNext()
  }, [scheduleNext])

  const stopDemo = useCallback(() => {
    stoppedRef.current = true
    pausedRef.current = false
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }, [])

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

  const continueDemo = useCallback(() => {
    if (!stoppedRef.current && !pausedRef.current) {
      scheduleNext()
    }
  }, [scheduleNext])

  // Cleanup on unmount
  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current)
  }, [])

  return { 
    sdkReady, 
    demoStarted, 
    demoFinished, 
    startDemo, 
    addUserMessage, 
    pauseDemo, 
    resumeDemo, 
    stopDemo, 
    continueDemo,
    setInt: setIsInteractive,
    isInteractive: getIsInteractive,
    CONVERSATIONS: SYNTHETIC_CONVERSATIONS 
  }
}
