import { useEffect, useRef } from 'react'
import MessageBubble from './MessageBubble.jsx'

export default function MessageThread({ messages, riskTier = 'normal', strangerName }) {
  const bottomRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  return (
    <div className="flex-1 overflow-y-auto px-4 py-4 space-y-1">
      {messages.length === 0 && (
        <p className="text-center text-gray-400 text-sm mt-8">No messages yet. Start the demo to begin.</p>
      )}
      {messages.map((msg, i) => (
        <MessageBubble key={i} message={msg} riskTier={riskTier} strangerName={strangerName} />
      ))}
      <div ref={bottomRef} />
    </div>
  )
}
