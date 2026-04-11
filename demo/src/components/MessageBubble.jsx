function formatTime(ts) {
  return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

export default function MessageBubble({ message }) {
  const isUser = message.sender === 'user'

  if (isUser) {
    return (
      <div className="flex justify-end mb-2">
        <div className="max-w-[70%]">
          <div className="bg-blue-500 text-white rounded-2xl rounded-tr-sm px-4 py-2 text-sm leading-relaxed">
            {message.text}
          </div>
          <p className="text-xs text-gray-400 mt-1 text-right">{formatTime(message.timestamp)}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex items-end gap-2 mb-2">
      <div className="w-7 h-7 rounded-full bg-gray-300 flex items-center justify-center text-gray-600 font-semibold text-xs shrink-0 mb-5 select-none">
        A
      </div>
      <div className="max-w-[70%]">
        <div className="bg-gray-100 text-gray-900 rounded-2xl rounded-tl-sm px-4 py-2 text-sm leading-relaxed">
          {message.text}
        </div>
        <p className="text-xs text-gray-400 mt-1">{formatTime(message.timestamp)}</p>
      </div>
    </div>
  )
}
