export default function ChatHeader({ riskTier = 'normal', onOpenDashboard }) {
  // Calm, non-alarming labels at every tier — no reds, no "Risk" language
  const tierState = {
    normal:   { dot: '#cbd5e1', label: null },
    warning:  { dot: '#93c5fd', label: 'Keeping watch' },
    elevated: { dot: '#60a5fa', label: 'Something to check' },
    critical: { dot: '#3b82f6', label: 'Here to help' },
  }[riskTier] ?? { dot: '#cbd5e1', label: null }

  const active = riskTier !== 'normal'

  return (
    <div className="flex items-center justify-between px-4 py-3 bg-white border-b border-gray-200 shrink-0">
      {/* Contact info */}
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

      {/* Seraph pill button — replaces the alarming badge */}
      <button
        onClick={onOpenDashboard}
        title="Open Seraph safety panel"
        style={{
          display: 'flex', alignItems: 'center', gap: '7px',
          padding: active ? '7px 14px 7px 11px' : '6px 13px 6px 10px',
          background: active
            ? 'linear-gradient(135deg, #1e3a5f 0%, #2563eb 100%)'
            : 'transparent',
          border: active ? 'none' : '1.5px solid #e2e8f0',
          borderRadius: '999px',
          cursor: 'pointer',
          boxShadow: active ? '0 2px 10px rgba(37,99,235,0.28)' : 'none',
          color: active ? '#fff' : '#64748b',
          fontFamily: 'inherit',
          transition: 'all 150ms ease',
        }}
        onMouseEnter={e => {
          if (active) {
            e.currentTarget.style.boxShadow = '0 4px 16px rgba(37,99,235,0.4)'
            e.currentTarget.style.transform = 'translateY(-1px)'
          } else {
            e.currentTarget.style.background = '#f8fafc'
            e.currentTarget.style.borderColor = '#bfdbfe'
            e.currentTarget.style.color = '#1e3a5f'
          }
        }}
        onMouseLeave={e => {
          if (active) {
            e.currentTarget.style.boxShadow = '0 2px 10px rgba(37,99,235,0.28)'
            e.currentTarget.style.transform = 'translateY(0)'
          } else {
            e.currentTarget.style.background = 'transparent'
            e.currentTarget.style.borderColor = '#e2e8f0'
            e.currentTarget.style.color = '#64748b'
          }
        }}
      >
        {/* Shield icon */}
        <svg width="15" height="17" viewBox="0 0 15 17" fill="none" style={{ flexShrink: 0 }}>
          <path
            d="M7.5 1L1 3.8v5C1 12.3 3.8 15.5 7.5 16.5c3.7-1 6.5-4.2 6.5-7.7v-5L7.5 1z"
            fill={active ? 'rgba(255,255,255,0.18)' : 'rgba(30,58,95,0.08)'}
            stroke={active ? 'rgba(255,255,255,0.65)' : 'rgba(30,58,95,0.3)'}
            strokeWidth="1.1"
            strokeLinejoin="round"
          />
          <circle cx="7.5" cy="9" r="1.7" fill={tierState.dot} />
        </svg>

        <span style={{ fontSize: '12px', fontWeight: 600, letterSpacing: '0.01em', lineHeight: 1, whiteSpace: 'nowrap' }}>
          {tierState.label ?? 'Seraph'}
        </span>
      </button>
    </div>
  )
}
