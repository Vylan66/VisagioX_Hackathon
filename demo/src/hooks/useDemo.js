import { useState, useEffect, useRef, useCallback } from 'react'
import { Seraph } from '../../../sdk/index.js'

const TIMER_MIN_MS = 3000
const TIMER_MAX_MS = 5000

function randomInterval() {
  return Math.floor(Math.random() * (TIMER_MAX_MS - TIMER_MIN_MS + 1)) + TIMER_MIN_MS
}

export function useDemo({ onMessage, onAnalysis, onStrangerFirst }) {
  const [sdkReady, setSdkReady] = useState(false)
  const [sdkError, setSdkError] = useState(false)
  const [demoStarted, setDemoStarted] = useState(false)
  const [demoFinished, setDemoFinished] = useState(false)

  const conversationRef = useRef([])
  const demoDataRef = useRef([])
  const indexRef = useRef(0)
  const timerRef = useRef(null)
  const strangerFiredRef = useRef(false)

  // Preload SDK on mount
  useEffect(() => {
    async function preload() {
      try {
        // Warm up the SDK with an empty call so the ML model loads
        await Seraph.analyse([])
        setSdkReady(true)
      } catch (err) {
        console.warn('Seraph SDK preload failed, falling back to rule-based:', err)
        // SDK falls back internally — still mark ready
        setSdkReady(true)
        setSdkError(true)
      }
    }
    preload()
  }, [])

  // Load demo conversation data
  useEffect(() => {
    fetch('/demo_conversation.json')
      .then(r => r.json())
      .then(data => { demoDataRef.current = data })
      .catch(() => console.error('Could not load demo_conversation.json'))
  }, [])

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

      // Fire stranger warning before very first 'other' message
      if (msg.sender === 'other' && !strangerFiredRef.current) {
        strangerFiredRef.current = true
        onStrangerFirst()
      }

      // Append to accumulated history
      conversationRef.current = [...conversationRef.current, msg]
      onMessage(msg)
      indexRef.current = idx + 1

      // Analyse full history
      try {
        const result = await Seraph.analyse(conversationRef.current)
        onAnalysis(result)
      } catch (err) {
        console.error('Seraph.analyse failed:', err)
      }

      scheduleNext()
    }, randomInterval())
  }, [onMessage, onAnalysis, onStrangerFirst])

  const startDemo = useCallback(() => {
    if (demoStarted) return
    setDemoStarted(true)
    scheduleNext()
  }, [demoStarted, scheduleNext])

  const stopDemo = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current)
  }, [])

  // Expose a function to add a user-typed message to the accumulated history
  // and run analysis (used when user manually sends a message)
  const addUserMessage = useCallback(async (msg) => {
    conversationRef.current = [...conversationRef.current, msg]
    try {
      const result = await Seraph.analyse(conversationRef.current)
      onAnalysis(result)
    } catch (err) {
      console.error('Seraph.analyse failed:', err)
    }
  }, [onAnalysis])

  useEffect(() => () => stopDemo(), [stopDemo])

  return { sdkReady, sdkError, demoStarted, demoFinished, startDemo, addUserMessage }
}
