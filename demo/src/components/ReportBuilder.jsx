import { useState } from 'react'

const FEELINGS = ['Uncomfortable', 'Confused', 'Pressured', 'Scared', 'Unsafe', 'Unsure']
const RELATIONSHIPS = ['Met online only', 'Friend of a friend', 'Know them in person', "I'm not sure"]
const SECRECY = ['Yes', 'No', 'Not sure']
const CONCERNS = [
  'They know where I live',
  'They have my phone number',
  "They've sent me images",
  "They've asked me to meet up",
]

function PillGroup({ options, selected, multi, onToggle }) {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
      {options.map(opt => {
        const active = multi ? selected.includes(opt) : selected === opt
        return (
          <button
            key={opt}
            onClick={() => onToggle(opt)}
            style={{
              padding: '6px 13px',
              borderRadius: 999,
              border: active ? 'none' : '1.5px solid #e2e8f0',
              background: active
                ? 'linear-gradient(135deg, #1e3a5f 0%, #2563eb 100%)'
                : '#f8fafc',
              color: active ? '#fff' : '#475569',
              fontSize: 12,
              fontWeight: active ? 600 : 400,
              cursor: 'pointer',
              transition: 'all 140ms ease',
              fontFamily: 'inherit',
            }}
            onMouseEnter={e => { if (!active) e.currentTarget.style.borderColor = '#bfdbfe' }}
            onMouseLeave={e => { if (!active) e.currentTarget.style.borderColor = '#e2e8f0' }}
          >
            {opt}
          </button>
        )
      })}
    </div>
  )
}

function Question({ number, label, children }) {
  return (
    <div style={{ paddingBottom: 16, borderBottom: '1px solid #f1f5f9' }}>
      <p style={{ fontSize: 11, fontWeight: 700, color: '#3b82f6', letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: 5 }}>
        Question {number} <span style={{ color: '#cbd5e1', fontWeight: 400 }}>— optional</span>
      </p>
      <p style={{ fontSize: 13, fontWeight: 600, color: '#1e293b', marginBottom: 10, lineHeight: 1.35 }}>
        {label}
      </p>
      {children}
    </div>
  )
}

export default function ReportBuilder({ onComplete, onSkip }) {
  const [feelings, setFeelings]     = useState([])
  const [relationship, setRel]      = useState('')
  const [secrecy, setSecrecy]       = useState('')
  const [concerns, setConcerns]     = useState([])
  const [note, setNote]             = useState('')

  function toggleMulti(set, val) {
    return set.includes(val) ? set.filter(v => v !== val) : [...set, val]
  }

  function buildAnnotations() {
    const ann = {}
    if (feelings.length > 0)   ann.feelings        = feelings
    if (relationship)          ann.relationship     = relationship
    if (secrecy)               ann.askedForSecrecy  = secrecy
    if (concerns.length > 0)   ann.otherConcerns    = concerns
    if (note.trim())           ann.additionalNote   = note.trim()
    return Object.keys(ann).length > 0 ? ann : null
  }

  const hasAnyAnswer = feelings.length > 0 || relationship || secrecy || concerns.length > 0 || note.trim()

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Intro */}
      <div style={{ padding: '14px 16px 12px', background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
        <p style={{ fontSize: 13, fontWeight: 700, color: '#1e293b', marginBottom: 4 }}>
          Add to your report
        </p>
        <p style={{ fontSize: 12, color: '#64748b', lineHeight: 1.5 }}>
          These questions help the people reading your report understand what happened.
          You don't have to answer any of them.
        </p>
      </div>

      {/* Scrollable questions */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 16 }}>

        <Question number={1} label="How did this conversation make you feel?">
          <PillGroup
            options={FEELINGS}
            selected={feelings}
            multi
            onToggle={val => setFeelings(toggleMulti(feelings, val))}
          />
        </Question>

        <Question number={2} label="How do you know this person?">
          <PillGroup
            options={RELATIONSHIPS}
            selected={relationship}
            multi={false}
            onToggle={val => setRel(r => r === val ? '' : val)}
          />
        </Question>

        <Question number={3} label="Did they ask you to keep your conversations private?">
          <PillGroup
            options={SECRECY}
            selected={secrecy}
            multi={false}
            onToggle={val => setSecrecy(s => s === val ? '' : val)}
          />
        </Question>

        <Question number={4} label="Are there any other concerns?">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {CONCERNS.map(concern => {
              const checked = concerns.includes(concern)
              return (
                <label
                  key={concern}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 10,
                    cursor: 'pointer', padding: '7px 10px',
                    borderRadius: 8,
                    background: checked ? '#eff6ff' : 'transparent',
                    border: `1.5px solid ${checked ? '#bfdbfe' : '#f1f5f9'}`,
                    transition: 'all 140ms ease',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => setConcerns(toggleMulti(concerns, concern))}
                    style={{ accentColor: '#2563eb', width: 15, height: 15, flexShrink: 0 }}
                  />
                  <span style={{ fontSize: 12, color: checked ? '#1e3a5f' : '#475569', fontWeight: checked ? 600 : 400 }}>
                    {concern}
                  </span>
                </label>
              )
            })}
          </div>
        </Question>

        <Question number={5} label="Anything else you'd like to add?">
          <textarea
            value={note}
            onChange={e => setNote(e.target.value)}
            placeholder="Write anything you want the reader to know…"
            rows={3}
            style={{
              width: '100%', boxSizing: 'border-box',
              padding: '9px 11px',
              borderRadius: 8, border: '1.5px solid #e2e8f0',
              fontSize: 12, color: '#1e293b',
              fontFamily: 'inherit', lineHeight: 1.5,
              resize: 'vertical', outline: 'none',
              transition: 'border-color 140ms',
            }}
            onFocus={e => e.target.style.borderColor = '#93c5fd'}
            onBlur={e => e.target.style.borderColor = '#e2e8f0'}
          />
        </Question>
      </div>

      {/* Footer actions */}
      <div style={{
        padding: '12px 16px',
        borderTop: '1px solid #e2e8f0',
        display: 'flex', gap: 8, flexShrink: 0,
      }}>
        <button
          onClick={onSkip}
          style={{
            flex: 1, padding: '9px 0',
            background: '#f8fafc', border: '1.5px solid #e2e8f0',
            borderRadius: 8, cursor: 'pointer',
            fontSize: 12, color: '#64748b', fontWeight: 500,
            fontFamily: 'inherit', transition: 'all 140ms',
          }}
          onMouseEnter={e => { e.currentTarget.style.borderColor = '#cbd5e1'; e.currentTarget.style.color = '#475569' }}
          onMouseLeave={e => { e.currentTarget.style.borderColor = '#e2e8f0'; e.currentTarget.style.color = '#64748b' }}
        >
          Skip — just download
        </button>
        <button
          onClick={() => onComplete(buildAnnotations())}
          style={{
            flex: 2, padding: '9px 0',
            background: hasAnyAnswer
              ? 'linear-gradient(135deg, #1e3a5f 0%, #2563eb 100%)'
              : '#e2e8f0',
            border: 'none', borderRadius: 8, cursor: 'pointer',
            fontSize: 12, color: hasAnyAnswer ? '#fff' : '#94a3b8',
            fontWeight: 600, fontFamily: 'inherit',
            transition: 'all 140ms',
          }}
        >
          {hasAnyAnswer ? 'Add to report & download' : 'Download report'}
        </button>
      </div>
    </div>
  )
}
