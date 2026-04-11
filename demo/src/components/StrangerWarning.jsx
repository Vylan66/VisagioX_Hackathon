export default function StrangerWarning({ onDismiss }) {
  return (
    <div className="mx-4 mb-2 bg-amber-50 border border-amber-200 rounded-xl p-4 shrink-0">
      <div className="flex items-start gap-3">
        <div className="text-amber-500 mt-0.5 shrink-0">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
            <path fillRule="evenodd" d="M2.25 12c0-5.385 4.365-9.75 9.75-9.75s9.75 4.365 9.75 9.75-4.365 9.75-9.75 9.75S2.25 17.385 2.25 12zm8.706-1.442c1.146-.573 2.437.463 2.126 1.706l-.709 2.836.042-.02a.75.75 0 01.67 1.34l-.04.022c-1.147.573-2.438-.463-2.127-1.706l.71-2.836-.042.02a.75.75 0 11-.671-1.34l.041-.022zM12 9a.75.75 0 100-1.5.75.75 0 000 1.5z" clipRule="evenodd" />
          </svg>
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-amber-800 mb-1">You don't know this person</p>
          <p className="text-sm text-amber-700 leading-relaxed">
            This person isn't in your contacts and has no mutual connections. Here's what to know about talking to people you don't know online.
          </p>
          <a
            href="https://www.esafety.gov.au/young-people/online-friends-and-strangers"
            target="_blank"
            rel="noreferrer"
            className="inline-block mt-2 text-xs text-amber-600 underline hover:text-amber-800"
          >
            Learn more about online safety
          </a>
        </div>
        <button
          onClick={onDismiss}
          className="text-amber-400 hover:text-amber-600 shrink-0 mt-0.5 transition-colors"
          aria-label="Dismiss"
        >
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
            <path fillRule="evenodd" d="M5.47 5.47a.75.75 0 011.06 0L12 10.94l5.47-5.47a.75.75 0 111.06 1.06L13.06 12l5.47 5.47a.75.75 0 11-1.06 1.06L12 13.06l-5.47 5.47a.75.75 0 01-1.06-1.06L10.94 12 5.47 6.53a.75.75 0 010-1.06z" clipRule="evenodd" />
          </svg>
        </button>
      </div>
    </div>
  )
}
