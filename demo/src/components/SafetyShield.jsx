export default function SafetyShield({ onRead, onIgnore, onBlock }) {
  return (
    <div className="mx-4 mb-2 bg-gray-50 border border-gray-200 rounded-xl p-4 shrink-0">
      <div className="flex items-start gap-3">
        <div className="text-gray-500 mt-0.5 shrink-0">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
            <path fillRule="evenodd" d="M12 1.5a5.25 5.25 0 00-5.25 5.25v3a3 3 0 00-3 3v6.75a3 3 0 003 3h10.5a3 3 0 003-3v-6.75a3 3 0 00-3-3v-3c0-2.9-2.35-5.25-5.25-5.25zm3.75 8.25v-3a3.75 3.75 0 10-7.5 0v3h7.5z" clipRule="evenodd" />
          </svg>
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-gray-800 mb-1">New message from this contact</p>
          <p className="text-sm text-gray-500 mb-3">This message has been intercepted for your safety. Read it, ignore the shield, or block the sender.</p>
          <div className="flex gap-2 flex-wrap">
            <button
              onClick={onRead}
              className="text-sm font-medium text-white bg-blue-500 hover:bg-blue-600 px-3 py-1.5 rounded-lg transition-colors"
            >
              Read
            </button>
            <button
              onClick={onIgnore}
              className="text-sm font-medium text-gray-600 bg-gray-200 hover:bg-gray-300 px-3 py-1.5 rounded-lg transition-colors"
            >
              Ignore
            </button>
            <button
              onClick={onBlock}
              className="text-sm font-medium text-red-600 bg-red-50 hover:bg-red-100 px-3 py-1.5 rounded-lg transition-colors"
            >
              Block
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
