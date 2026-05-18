import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import EventCard from '../components/EventCard'
import { getEvents } from '../api/events'
import { useAuth } from '../context/AuthContext'

const TYPES = ['All', 'Hackathon', 'Workshop', 'Tech Talk']

export default function Events() {
  const { isAdmin } = useAuth()
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('All')

  const fetchEvents = () => {
    setLoading(true)
    getEvents()
      .then((data) => setEvents(data.events || data || []))
      .catch(() => setEvents([]))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    fetchEvents()
  }, [])

  const filtered = events.filter((e) => {
    if (filter === 'All') return true
    return (e.type || '').toLowerCase() === filter.toLowerCase()
  })

  return (
    <main className="min-h-[60vh]">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white sm:text-3xl">
          Events
        </h1>
        <p className="mt-2 text-gray-600 dark:text-gray-400">
          Browse hackathons, workshops, and tech talks.
        </p>
        {isAdmin && (
          <div className="mt-4">
            <Link to="/events/new" className="btn-primary inline-flex items-center gap-2 text-sm">
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Create event
            </Link>
          </div>
        )}

        <div className="mt-8 flex flex-wrap gap-2">
          {TYPES.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setFilter(t)}
              className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                filter === t
                  ? 'bg-primary-600 text-white dark:bg-primary-500'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="card animate-pulse overflow-hidden">
                <div className="aspect-[16/9] bg-gray-200 dark:bg-gray-700" />
                <div className="space-y-3 p-5">
                  <div className="h-4 w-20 rounded bg-gray-200 dark:bg-gray-700" />
                  <div className="h-5 w-3/4 rounded bg-gray-200 dark:bg-gray-700" />
                  <div className="h-4 w-full rounded bg-gray-200 dark:bg-gray-700" />
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="mt-10 rounded-xl border border-dashed border-gray-300 bg-gray-50 py-16 text-center dark:border-gray-600 dark:bg-gray-800/50">
            <p className="text-gray-500 dark:text-gray-400">
              No events match your filter.
            </p>
          </div>
        ) : (
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((ev) => (
              <EventCard key={ev.id} event={ev} />
            ))}
          </div>
        )}
      </div>
    </main>
  )
}
