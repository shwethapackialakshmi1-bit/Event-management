import { Link } from 'react-router-dom'
import { formatInr } from '../utils/razorpay'

const typeColors = {
  hackathon: 'bg-accent-violet/10 text-accent-violet dark:bg-accent-violet/20',
  workshop: 'bg-accent-emerald/10 text-accent-emerald dark:bg-accent-emerald/20',
  'tech talk': 'bg-accent-amber/10 text-accent-amber dark:bg-accent-amber/20',
}

export default function EventCard({ event }) {
  const type = (event.type || 'tech talk').toLowerCase()
  const typeStyle = typeColors[type] || typeColors['tech talk']

  return (
    <Link
      to={`/events/${event.id}`}
      className="card group block overflow-hidden hover:shadow-card-hover dark:hover:shadow-card-hover"
    >
      <div className="aspect-[16/9] overflow-hidden bg-gray-100 dark:bg-gray-700">
        <img
          src={event.banner || `https://placehold.co/600x340/0ea5e9/fff?text=${encodeURIComponent(event.title || 'Event')}`}
          alt={event.title}
          className="h-full w-full object-cover transition group-hover:scale-105"
        />
      </div>
      <div className="p-5">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${typeStyle}`}
          >
            {event.type || 'Tech Talk'}
          </span>
          {event.requiresPayment && Number(event.amount) > 0 ? (
            <span className="inline-block rounded-full bg-primary-100 px-2.5 py-0.5 text-xs font-medium text-primary-700 dark:bg-primary-900/40 dark:text-primary-300">
              {formatInr(event.amount)}
            </span>
          ) : (
            <span className="inline-block rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
              Free
            </span>
          )}
        </div>
        <h3 className="mt-2 line-clamp-2 font-semibold text-gray-900 dark:text-gray-100">
          {event.title}
        </h3>
        <p className="mt-1 line-clamp-2 text-sm text-gray-500 dark:text-gray-400">
          {event.description}
        </p>
        {event.slotsTotal > 0 && (
          <p className={`mt-2 text-xs font-medium ${event.slotsFull ? 'text-red-600' : 'text-primary-600'}`}>
            {event.slotsFilled}/{event.slotsTotal} slots{event.slotsFull ? ' · Full' : ''}
          </p>
        )}
        <div className="mt-4 flex items-center gap-3 text-sm text-gray-500 dark:text-gray-400">
          <span className="flex items-center gap-1">
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            {event.date}
          </span>
          <span className="flex items-center gap-1">
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            {event.mode || 'Online'}
          </span>
        </div>
      </div>
    </Link>
  )
}
