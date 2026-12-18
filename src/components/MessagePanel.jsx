const TONES = {
  info: 'bg-white border-slate-200 text-slate-800',
  good: 'bg-emerald-50 border-emerald-300 text-emerald-900',
  warn: 'bg-amber-50 border-amber-300 text-amber-900',
}

// messages: { tone: 'info' | 'good' | 'warn', text }[]
export function MessagePanel({ messages }) {
  return (
    <div className="flex flex-col gap-2" aria-live="polite">
      {messages.filter((m) => m.text).map((m, i) => (
        <p key={i} className={`border rounded-xl px-4 py-3 leading-relaxed ${TONES[m.tone]}`}>
          {m.text}
        </p>
      ))}
    </div>
  )
}
