import { useState, useRef, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { recommendEvents } from '../api/recommendations'

const STARTER = {
  role: 'bot',
  text: 'Hi! Tell me what you are looking for — e.g. "online React workshop in May" or "free hackathon". I will suggest matching events.',
}

export default function EventChatbot({ embedded = false }) {
  const [messages, setMessages] = useState([STARTER])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  const send = async (e) => {
    e?.preventDefault()
    const q = input.trim()
    if (!q || loading) return
    setInput('')
    setMessages((m) => [...m, { role: 'user', text: q }])
    setLoading(true)
    try {
      const data = await recommendEvents(q)
      setMessages((m) => [
        ...m,
        { role: 'bot', text: data.message, matches: data.matches || [] },
      ])
    } catch (err) {
      setMessages((m) => [...m, { role: 'bot', text: err.message || 'Something went wrong. Try again.' }])
    } finally {
      setLoading(false)
    }
  }

  const rootClass = embedded
    ? 'flex flex-col h-full min-h-[320px] rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden'
    : 'card overflow-hidden flex flex-col h-[min(420px,70vh)]'

  return (
    <div className={rootClass} role="region" aria-label="Event finder chat">
      <div className="border-b px-4 py-3 dark:border-gray-700 bg-primary-50/50 dark:bg-primary-900/10 shrink-0">
        <p className="font-semibold text-gray-900 dark:text-white">Event Finder</p>
        <p className="text-xs text-gray-500 dark:text-gray-400">Describe interests, date, or type — get suggestions</p>
      </div>
      <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-[180px]">
        {messages.map((msg, i) => (
          <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[85%] rounded-2xl px-4 py-2 text-sm ${
                msg.role === 'user'
                  ? 'bg-primary-600 text-white'
                  : 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-100'
              }`}
            >
              <p>{msg.text}</p>
              {msg.matches?.length > 0 && (
                <ul className="mt-3 space-y-2 border-t border-gray-200/50 dark:border-gray-600 pt-2">
                  {msg.matches.map((ev) => (
                    <li key={ev.id}>
                      <Link
                        to={`/events/${ev.id}`}
                        className="block rounded-lg bg-white/80 dark:bg-gray-800/80 p-2 hover:ring-2 hover:ring-primary-400 transition"
                      >
                        <span className="font-medium text-primary-700 dark:text-primary-300">{ev.title}</span>
                        <span className="ml-2 text-xs text-gray-500">{ev.type}</span>
                        <p className="text-xs text-gray-500 mt-0.5">{ev.date} · {ev.venue || ev.mode}</p>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        ))}
        {loading && <p className="text-sm text-gray-500 animate-pulse">Finding events...</p>}
        <div ref={bottomRef} />
      </div>
      <form onSubmit={send} className="border-t p-3 flex gap-2 dark:border-gray-700 shrink-0 bg-white dark:bg-gray-800">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="e.g. hands-on workshop, online, May..."
          className="flex-1 rounded-lg border px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-800"
          disabled={loading}
        />
        <button type="submit" disabled={loading || !input.trim()} className="btn-primary text-sm shrink-0">
          Send
        </button>
      </form>
    </div>
  )
}
