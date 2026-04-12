export default function ChatHeader({ riskTier = 'normal' }) {
  const tierDot = {
    normal: null,
    warning: { color: 'bg-amber-400', label: 'Monitoring' },
    elevated: { color: 'bg-orange-500', label: 'Elevated Risk' },
    critical: { color: 'bg-red-500 animate-pulse', label: 'High Risk' },
  }[riskTier]

  return (
    <div className="flex items-center justify-between px-4 py-3 bg-white border-b border-gray-200 shrink-0">
      <div className="flex items-center gap-3">
        <div className="relative">
          <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center text-gray-500 font-semibold text-sm select-none">
            ?
          </div>
          <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-400 border-2 border-white rounded-full" />
        </div>
        <div>
          <p className="text-sm font-semibold text-gray-900 leading-tight">Online Stranger</p>
          <p className="text-xs text-gray-400">Unknown contact</p>
        </div>
      </div>

      {tierDot && (
        <div className="flex items-center gap-1.5">
          <div className={`w-2 h-2 rounded-full ${tierDot.color}`} />
          <span className="text-xs text-gray-500">{tierDot.label}</span>
        </div>
      )}
    </div>
  )
}
