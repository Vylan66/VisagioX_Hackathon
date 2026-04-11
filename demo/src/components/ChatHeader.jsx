import { useState, useEffect, useRef } from 'react'
import seraphLogo from '../assets/seraph-logo.png'

// Notification card that slides in below the logo button
function NotifCard({ heading, body, onOpen, onDismiss }) {
  const [visible, setVisible] = useState(false)

  // Slide in on mount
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
    <div
      style={{
        position: 'absolute',
        top: 'calc(100% + 8px)',
        right: 0,
        width: 280,
        background: '#fff',
        borderRadius: 14,
        boxShadow: '0 8px 32px rgba(30,58,95,0.18), 0 2px 8px rgba(0,0,0,0.06)',
        border: '1px solid #dbeafe',
        overflow: 'hidden',
        zIndex: 50,
        opacity: visible ? 1 : 0,
        transform: visible ? 'translateY(0)' : 'translateY(-8px)',
        transition: 'opacity 220ms ease, transform 220ms ease',
        pointerEvents: visible ? 'auto' : 'none',
      }}
    >
      {/* Header bar */}
      <div style={{
        background: 'linear-gradient(135deg, #1e3a5f 0%, #2563eb 100%)',
        padding: '10px 12px 10px 14px',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <img src={seraphLogo} alt="Seraph" style={{ width: 18, height: 18, objectFit: 'contain', filter: 'brightness(0) invert(1)', opacity: 0.9 }} />
          <span style={{ color: '#fff', fontSize: 12, fontWeight: 700, letterSpacing: '0.02em' }}>Seraph</span>
        </div>
        <button
          onClick={handleDismiss}
          title="Dismiss"
          style={{
            background: 'none', border: 'none', cursor: 'pointer',
            color: 'rgba(255,255,255,0.6)', fontSize: 16, lineHeight: 1, padding: '0 2px',
            transition: 'color 120ms',
          }}
          onMouseEnter={e => e.currentTarget.style.color = '#fff'}
          onMouseLeave={e => e.currentTarget.style.color = 'rgba(255,255,255,0.6)'}
        >
          ×
        </button>
      </div>

      {/* Message */}
      <div style={{ padding: '12px 14px 8px' }}>
        <p style={{ fontSize: 13, fontWeight: 700, color: '#1e293b', lineHeight: 1.35, marginBottom: 5 }}>
          {heading}
        </p>
        <p style={{ fontSize: 12, color: '#64748b', lineHeight: 1.5, marginBottom: 12 }}>
          {body}
        </p>

        {/* CTA */}
        <button
          onClick={handleOpen}
          style={{
            width: '100%', padding: '9px 0',
            background: 'linear-gradient(135deg, #1e3a5f 0%, #2563eb 100%)',
            border: 'none', borderRadius: 8,
            color: '#fff', fontSize: 12, fontWeight: 600, cursor: 'pointer',
            letterSpacing: '0.01em',
            transition: 'opacity 120ms',
          }}
          onMouseEnter={e => e.currentTarget.style.opacity = '0.88'}
          onMouseLeave={e => e.currentTarget.style.opacity = '1'}
        >
          See what we found
        </button>

        <p style={{ fontSize: 11, color: '#94a3b8', textAlign: 'center', marginTop: 8, marginBottom: 4 }}>
          You can always open Seraph from the top right
        </p>
      </div>
    </div>
  )
}

export default function ChatHeader({ riskTier = 'normal', dynamicMessage, onOpenDashboard }) {
  const [notifDismissed, setNotifDismissed] = useState(false)
  const prevTierRef = useRef('normal')
  const TIER_RANK = { normal: 0, warning: 1, elevated: 2, critical: 3 }

  // Re-show notification when tier escalates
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
          <div className="w-10 h-10 rounded-full bg-gray-300 flex items-center justify-center text-gray-600 font-semibold text-sm select-none">
            A
          </div>
          <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-400 border-2 border-white rounded-full" />
        </div>
        <div>
          <p className="text-sm font-semibold text-gray-900 leading-tight">Alex</p>
          <p className="text-xs text-green-500">Online</p>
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
            width: 44, height: 44,
            background: 'none', border: 'none', cursor: 'pointer',
            borderRadius: 10,
            padding: 4,
            transition: 'background 150ms ease',
          }}
          onMouseEnter={e => e.currentTarget.style.background = '#f0f7ff'}
          onMouseLeave={e => e.currentTarget.style.background = 'none'}
        >
          <img
            src={seraphLogo}
            alt="Seraph"
            style={{
              width: 36,
              height: 36,
              objectFit: 'contain',
              opacity: active ? 1 : 0.45,
              transition: 'opacity 300ms ease',
              filter: active ? 'none' : 'grayscale(0.3)',
            }}
          />

          {/* Notification badge dot */}
          {active && (
            <span style={{
              position: 'absolute',
              top: 6, right: 6,
              width: 9, height: 9,
              borderRadius: '50%',
              background: '#3b82f6',
              border: '2px solid #fff',
              boxShadow: '0 0 0 1px rgba(59,130,246,0.4)',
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
