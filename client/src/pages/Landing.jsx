import { Link } from 'react-router-dom'
import { useEffect, useState } from 'react'
import EventCard from '../components/EventCard'
import EventChatbot from '../components/EventChatbot'
import { getEvents } from '../api/events'

export default function Landing() {
  const [featured, setFeatured] = useState([])

  useEffect(() => {
    getEvents()
      .then((data) => setFeatured((data.events || data).slice(0, 3)))
      .catch(() => setFeatured([]))
  }, [])

  return (
    <main>
      <section className="relative overflow-hidden bg-gradient-to-br from-primary-50 via-white to-primary-50/50 dark:from-gray-900 dark:via-gray-900 dark:to-primary-900/20">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiMwZWE1ZTkiIGZpbGwtb3BhY2l0eT0iMC4wNCI+PHBhdGggZD0iTTM2IDM0djItSDI0di0yaDEyem0wLTRWMjhIMjR2MmgxMnoiLz48L2g+PC9nPjwvc3ZnPg==')] opacity-40 dark:opacity-20" />
        <div className="relative mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h1 className="font-mono text-3xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-4xl lg:text-5xl">
              Software Engineering Events
            </h1>
            <p className="mt-4 text-lg text-gray-600 dark:text-gray-300">
              Hackathons, workshops, and tech talks — all in one place. Discover, learn, and build.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <Link to="/events" className="btn-primary">
                View Events
              </Link>
              <Link to="/login" className="btn-secondary">
                Login
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
            Featured events
          </h2>
          <Link
            to="/events"
            className="text-sm font-medium text-primary-600 hover:underline dark:text-primary-400"
          >
            View all →
          </Link>
        </div>
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {featured.length > 0 ? (
            featured.map((ev) => <EventCard key={ev.id} event={ev} />)
          ) : (
            <>
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="card animate-pulse overflow-hidden"
                >
                  <div className="aspect-[16/9] bg-gray-200 dark:bg-gray-700" />
                  <div className="space-y-3 p-5">
                    <div className="h-4 w-20 rounded bg-gray-200 dark:bg-gray-700" />
                    <div className="h-5 w-3/4 rounded bg-gray-200 dark:bg-gray-700" />
                    <div className="h-4 w-full rounded bg-gray-200 dark:bg-gray-700" />
                  </div>
                </div>
              ))}
            </>
          )}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6 lg:px-8">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white text-center sm:text-left">
          Find your next event
        </h2>
        <p className="mt-2 text-sm text-gray-600 dark:text-gray-400 text-center sm:text-left">
          Describe what you want — our Event Finder suggests matches instantly.
        </p>
        <div className="mt-6 max-w-2xl mx-auto sm:mx-0">
          <EventChatbot />
        </div>
      </section>
    </main>
  )
}
