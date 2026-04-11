export default function InterventionOverlay({ onDismiss, onGenerateReport }) {
  return (
    <div className="absolute inset-0 bg-white/95 backdrop-blur-sm flex items-center justify-center z-30 rounded-lg">
      <div className="max-w-sm w-full mx-6 bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-amber-400" />
            <p className="text-sm font-semibold text-gray-800">We noticed something</p>
          </div>
          <button
            onClick={onDismiss}
            className="text-gray-400 hover:text-gray-600 transition-colors"
            aria-label="Dismiss"
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
              <path fillRule="evenodd" d="M5.47 5.47a.75.75 0 011.06 0L12 10.94l5.47-5.47a.75.75 0 111.06 1.06L13.06 12l5.47 5.47a.75.75 0 11-1.06 1.06L12 13.06l-5.47 5.47a.75.75 0 01-1.06-1.06L10.94 12 5.47 6.53a.75.75 0 010-1.06z" clipRule="evenodd" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="px-5 py-4 space-y-4">
          {/* Option A */}
          <div className="bg-blue-50 rounded-xl p-4">
            <p className="text-sm font-medium text-blue-900 mb-1">Talk to someone</p>
            <p className="text-sm text-blue-700 leading-relaxed mb-3">
              You don't have to figure this out alone. A real person is available to talk right now.
            </p>
            <a
              href="https://www.kidshelpline.com.au/get-help/webchat-counselling"
              target="_blank"
              rel="noreferrer"
              className="inline-block bg-blue-500 hover:bg-blue-600 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
            >
              Talk to someone
            </a>
            <p className="text-xs text-blue-500 mt-2">
              Wait times can be 40–50 mins at peak hours. A support assistant is available while you wait.
            </p>
          </div>

          {/* Option B */}
          <div className="bg-gray-50 rounded-xl p-4">
            <p className="text-sm font-medium text-gray-800 mb-1">Something feels wrong</p>
            <p className="text-sm text-gray-600 leading-relaxed mb-3">
              You can create a report about this conversation to share with a trusted adult or authority.
            </p>
            <button
              onClick={onGenerateReport}
              className="bg-gray-800 hover:bg-gray-900 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
            >
              Generate Report
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
