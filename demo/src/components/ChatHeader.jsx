import { useState, useEffect, useRef } from 'react'
import seraphLogo from '../assets/seraph-logo.png'

// Wide horizontal notification card
function NotifCard({ heading, body, onOpen, onDismiss }) {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const t = requestAnimationFrame(() => setVisible(true))
    return () => cancelAnimationFrame(t)
  }, [])

  const handleDismiss = () => {
    setVisible(false)
    setTimeout(onDismiss, 220)
  }

  const handleOpen = () => {
    setVisible(false)
    setTimeout(onOpen, 180)
  }

  return (
    <div style={{
      position: 'absolute',
      top: 'calc(100% + 10px)',
      right: 0,
      width: 420,
      background: '#fff',
      borderRadius: 16,
      boxShadow: '0 12px 40px rgba(30,58,95,0.2), 0 2px 10px rgba(0,0,0,0.07)',
      border: '1px solid #dbeafe',
      overflow: 'hidden',
      zIndex: 50,
      opacity: visible ? 1 : 0,
      transform: visible ? 'translateY(0)' : 'translateY(-10px)',
      transition: 'opacity 240ms ease, transform 240ms ease',
      pointerEvents: visible ? 'auto' : 'none',
      display: 'flex',
      flexDirection: 'row',
    }}>

      {/* Left: glowing logo panel */}
      <div style={{
        width: 88,
        flexShrink: 0,
        background: 'linear-gradient(160deg, #1e3a5f 0%, #1d4ed8 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '18px 12px',
      }}>
        <img
          src={seraphLogo}
          alt="Seraph"
          style={{
            width: 52,
            height: 52,
            objectFit: 'contain',
            filter: [
              'brightness(0) invert(1)',
              'drop-shadow(0 0 8px rgba(147,197,253,0.9))',
              'drop-shadow(0 0 20px rgba(96,165,250,0.6))',
              'drop-shadow(0 0 36px rgba(59,130,246,0.35))',
            ].join(' '),
          }}
        />
      </div>

      {/* Right: content */}
      <div style={{ flex: 1, padding: '14px 14px 12px 16px', display: 'flex', flexDirection: 'column', gap: 0, minWidth: 0 }}>

        {/* Top row: label + dismiss */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 5 }}>
          <span style={{
            fontSize: 10, fontWeight: 700, letterSpacing: '0.08em',
            color: '#3b82f6', textTransform: 'uppercase',
          }}>
            Seraph
          </span>
          <button
            onClick={handleDismiss}
            title="Dismiss"
            style={{
              background: 'none', border: 'none', cursor: 'pointer',
              color: '#94a3b8', fontSize: 16, lineHeight: 1, padding: '0 2px',
              transition: 'color 120ms',
            }}
            onMouseEnter={e => e.currentTarget.style.color = '#475569'}
            onMouseLeave={e => e.currentTarget.style.color = '#94a3b8'}
          >
            ×
          </button>
        </div>

        {/* Heading */}
        <p style={{
          fontSize: 13, fontWeight: 700, color: '#0f172a',
          lineHeight: 1.3, marginBottom: 4,
        }}>
          {heading}
        </p>

        {/* Body — truncated to 2 lines */}
        <p style={{
          fontSize: 11.5, color: '#64748b', lineHeight: 1.5,
          marginBottom: 10,
          display: '-webkit-box',
          WebkitLineClamp: 2,
          WebkitBoxOrient: 'vertical',
          overflow: 'hidden',
        }}>
          {body}
        </p>

        {/* CTA */}
        <button
          onClick={handleOpen}
          style={{
            alignSelf: 'flex-start',
            padding: '7px 16px',
            background: 'linear-gradient(135deg, #1e3a5f 0%, #2563eb 100%)',
            border: 'none', borderRadius: 8,
            color: '#fff', fontSize: 12, fontWeight: 600, cursor: 'pointer',
            letterSpacing: '0.01em',
            transition: 'opacity 120ms',
            whiteSpace: 'nowrap',
          }}
          onMouseEnter={e => e.currentTarget.style.opacity = '0.85'}
          onMouseLeave={e => e.currentTarget.style.opacity = '1'}
        >
          See what we found →
        </button>
      </div>
    </div>
  )
}

export default function ChatHeader({ riskTier = 'normal', dynamicMessage, onOpenDashboard, strangerName }) {
  const [notifDismissed, setNotifDismissed] = useState(false)
  const prevTierRef = useRef('normal')
  const TIER_RANK = { normal: 0, warning: 1, elevated: 2, critical: 3 }

  // Re-show notification card whenever tier escalates
  useEffect(() => {
    const prev = prevTierRef.current
    if (TIER_RANK[riskTier] > TIER_RANK[prev]) {
      setNotifDismissed(false)
    }
    prevTierRef.current = riskTier
  }, [riskTier])

  const active = riskTier !== 'normal'
  const showNotif = active && !notifDismissed && dynamicMessage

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
          <p className="text-sm font-semibold text-gray-900 leading-tight">{strangerName ?? 'Online Stranger'}</p>
          <p className="text-xs text-gray-400">Unknown contact</p>
        </div>
      </div>

      {/* Seraph logo button + notification anchor */}
      <div style={{ position: 'relative' }}>
        <button
          onClick={() => {
            setNotifDismissed(true)
            onOpenDashboard?.()
          }}
          title="Open Seraph safety panel"
          style={{
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            width: 72, height: 72,
            background: 'none', border: 'none', cursor: 'pointer',
            borderRadius: 14,
            padding: 4,
            transition: 'background 150ms ease',
          }}
          onMouseEnter={e => e.currentTarget.style.background = '#eff6ff'}
          onMouseLeave={e => e.currentTarget.style.background = 'none'}
        >
          <img
            src={seraphLogo}
            alt="Seraph"
            style={{
              width: 62,
              height: 62,
              objectFit: 'contain',
              opacity: active ? 1 : 0.4,
              transition: 'opacity 300ms ease, filter 300ms ease',
              filter: active
                ? [
                    'drop-shadow(0 0 6px rgba(96,165,250,0.8))',
                    'drop-shadow(0 0 14px rgba(59,130,246,0.45))',
                  ].join(' ')
                : 'grayscale(0.4)',
            }}
          />

          {/* Notification badge dot */}
          {active && (
            <span style={{
              position: 'absolute',
              top: 9, right: 9,
              width: 10, height: 10,
              borderRadius: '50%',
              background: '#3b82f6',
              border: '2px solid #fff',
              boxShadow: '0 0 0 2px rgba(59,130,246,0.3), 0 0 8px rgba(59,130,246,0.5)',
            }} />
          )}
        </button>

        {/* Notification card */}
        {showNotif && (
          <NotifCard
            heading={dynamicMessage.heading}
            body={dynamicMessage.body}
            onOpen={() => {
              setNotifDismissed(true)
              onOpenDashboard?.()
            }}
            onDismiss={() => setNotifDismissed(true)}
          />
        )}
      </div>
    </div>
  )
}
