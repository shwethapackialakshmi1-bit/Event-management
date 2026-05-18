import { useEffect, useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { getEvents } from '../api/events'
import { getRegistrations } from '../api/registrations'
import { getAnalytics, getAdminPayments } from '../api/admin'
import { getReviews, getAdminReviews } from '../api/reviews'
import { getMySupportTickets, getAdminSupportTickets } from '../api/supportTickets'
import { useAuth } from '../context/AuthContext'
import EventChatbot from '../components/EventChatbot'
import { ReviewSubmitForm } from '../components/EventReviews'
import { UserSupportPanel, AdminSupportPanel } from '../components/SupportTickets'
import { getFavorites, toggleFavorite } from '../utils/favorites'
import { formatInr } from '../utils/razorpay'

function ModuleBox({ id, active, onClick, icon, title, subtitle, accent }) {
  return (
    <button
      type="button"
      onClick={() => onClick(id)}
      className={`text-left rounded-xl border p-4 transition-all hover:shadow-md focus:outline-none focus:ring-2 focus:ring-primary-500 ${
        active
          ? 'border-primary-500 bg-primary-50 ring-2 ring-primary-500/30 dark:bg-primary-900/30 dark:border-primary-400'
          : 'border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800 hover:border-primary-300'
      }`}
    >
      <span className={`text-2xl ${accent || 'text-primary-600'}`}>{icon}</span>
      <p className="mt-2 font-semibold text-gray-900 dark:text-white">{title}</p>
      {subtitle && <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400 line-clamp-2">{subtitle}</p>}
    </button>
  )
}

function Panel({ title, children }) {
  return (
    <section className="card overflow-hidden animate-in fade-in">
      <div className="border-b px-6 py-4 dark:border-gray-700">
        <h2 className="font-semibold text-gray-900 dark:text-white">{title}</h2>
      </div>
      <div className="p-6">{children}</div>
    </section>
  )
}

export default function Dashboard() {
  const { isAdmin, user } = useAuth()
  const [events, setEvents] = useState([])
  const [registrations, setRegistrations] = useState([])
  const [analytics, setAnalytics] = useState(null)
  const [payments, setPayments] = useState([])
  const [reviews, setReviews] = useState([])
  const [userReviews, setUserReviews] = useState([])
  const [favorites, setFavorites] = useState([])
  const [supportTickets, setSupportTickets] = useState([])
  const [spocPresets, setSpocPresets] = useState([])
  const [loading, setLoading] = useState(true)
  const [activeModule, setActiveModule] = useState('overview')

  const userModules = [
    { id: 'overview', icon: '📊', title: 'Overview', subtitle: 'Quick stats' },
    { id: 'registrations', icon: '🎫', title: 'My Registrations', subtitle: 'Events you joined' },
    { id: 'upcoming', icon: '📅', title: 'Upcoming', subtitle: 'Next events' },
    { id: 'payments', icon: '💳', title: 'Payments', subtitle: 'Fee status' },
    { id: 'reviews', icon: '⭐', title: 'Reviews', subtitle: 'Rate attended events' },
    { id: 'chatbot', icon: '🤖', title: 'Event Finder', subtitle: 'Get recommendations' },
    { id: 'calendar', icon: '🗓️', title: 'Calendar', subtitle: 'Your schedule' },
    { id: 'favorites', icon: '❤️', title: 'Wishlist', subtitle: 'Saved events' },
    { id: 'support', icon: '🆘', title: 'My Support', subtitle: 'Help desk tickets' },
    { id: 'notifications', icon: '🔔', title: 'Alerts', subtitle: 'Updates placeholder' },
  ]

  const adminModules = [
    { id: 'overview', icon: '📊', title: 'Overview', subtitle: 'Key metrics' },
    { id: 'analytics', icon: '📈', title: 'Analytics', subtitle: 'Per-event stats' },
    { id: 'registrations', icon: '👥', title: 'Registrations', subtitle: 'Recent sign-ups' },
    { id: 'payments', icon: '💰', title: 'Payments', subtitle: 'Revenue & pending' },
    { id: 'reviews', icon: '⭐', title: 'Reviews', subtitle: 'Participant feedback' },
    { id: 'support', icon: '🆘', title: 'Support / Issues', subtitle: 'Help desk tickets' },
    { id: 'spoc', icon: '📞', title: 'SPOC Contacts', subtitle: 'Event support' },
    { id: 'create', icon: '➕', title: 'Create Event', subtitle: 'Add new event' },
    { id: 'fullslots', icon: '⚠️', title: 'Full Slots', subtitle: 'Closed events' },
  ]

  const modules = isAdmin ? adminModules : userModules

  useEffect(() => {
    const loads = [getEvents(), getRegistrations()]
    if (isAdmin) {
      loads.push(getAnalytics(user?.role).catch(() => null))
      loads.push(getAdminPayments(user?.role).catch(() => []))
      loads.push(getAdminReviews(user?.role).catch(() => []))
      loads.push(
        getAdminSupportTickets(user?.role).catch(() => ({ tickets: [], spocPresets: [] })),
      )
    } else if (user?.email) {
      loads.push(getReviews({ email: user.email }).catch(() => []))
      loads.push(getMySupportTickets(user.email).catch(() => []))
    }
    Promise.all(loads)
      .then((results) => {
        const [eventsRes, regs, ...rest] = results
        setEvents(eventsRes.events || eventsRes || [])
        setRegistrations(Array.isArray(regs) ? regs : [])
        if (isAdmin) {
          const [analyticsRes, paymentsRes, reviewsRes, supportRes] = rest
          if (analyticsRes) setAnalytics(analyticsRes)
          setPayments(Array.isArray(paymentsRes) ? paymentsRes : [])
          setReviews(Array.isArray(reviewsRes) ? reviewsRes : [])
          const sData = supportRes && !Array.isArray(supportRes) ? supportRes : { tickets: [], spocPresets: [] }
          setSupportTickets(sData.tickets || [])
          setSpocPresets(sData.spocPresets || [])
        } else {
          setUserReviews(Array.isArray(rest[0]) ? rest[0] : [])
          setSupportTickets(Array.isArray(rest[1]) ? rest[1] : [])
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [isAdmin, user?.role, user?.email])

  useEffect(() => {
    if (user?.email) setFavorites(getFavorites(user.email))
  }, [user?.email])

  const myRegs = useMemo(
    () =>
      user?.email
        ? registrations.filter((r) => r.email?.toLowerCase() === user.email.toLowerCase())
        : [],
    [registrations, user?.email],
  )

  const recentRegs = useMemo(
    () => [...registrations].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 8),
    [registrations],
  )

  const upcomingEvents = useMemo(() => {
    const now = Date.now()
    return [...events]
      .filter((e) => {
        const t = e.startAt ? new Date(e.startAt).getTime() : NaN
        return !Number.isNaN(t) ? t >= now : true
      })
      .sort((a, b) => new Date(a.startAt || 0) - new Date(b.startAt || 0))
      .slice(0, 8)
  }, [events])

  const attendedNeedReview = useMemo(() => {
    const reviewedIds = new Set(userReviews.map((r) => String(r.registrationId)))
    return myRegs.filter((r) => r.attended && !reviewedIds.has(String(r.id)))
  }, [myRegs, userReviews])

  const favoriteEvents = useMemo(
    () => events.filter((e) => favorites.includes(String(e.id))),
    [events, favorites],
  )

  const maxReg = analytics?.eventStats?.length
    ? Math.max(...analytics.eventStats.map((e) => e.registrationCount), 1)
    : 1

  const handleFavoriteToggle = (eventId) => {
    const next = toggleFavorite(user?.email, eventId)
    setFavorites(next)
  }

  const refreshUserReviews = () => {
    if (!user?.email) return
    getReviews({ email: user.email }).then(setUserReviews).catch(() => {})
  }

  const refreshSupportTickets = () => {
    if (isAdmin) {
      getAdminSupportTickets(user?.role)
        .then((data) => {
          setSupportTickets(data.tickets || [])
          setSpocPresets(data.spocPresets || [])
        })
        .catch(() => {})
    } else if (user?.email) {
      getMySupportTickets(user.email).then(setSupportTickets).catch(() => {})
    }
  }

  if (loading) {
    return (
      <main className="min-h-[60vh]">
        <div className="mx-auto max-w-6xl px-4 py-12 animate-pulse">
          <div className="h-10 w-48 rounded bg-gray-200 dark:bg-gray-700" />
        </div>
      </main>
    )
  }

  const renderUserPanel = () => {
    switch (activeModule) {
      case 'overview':
        return (
          <Panel title="Your overview">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-lg bg-primary-50 p-4 dark:bg-primary-900/20">
                <p className="text-sm text-gray-500">My registrations</p>
                <p className="text-2xl font-bold">{myRegs.length}</p>
              </div>
              <div className="rounded-lg bg-emerald-50 p-4 dark:bg-emerald-900/20">
                <p className="text-sm text-gray-500">Attended</p>
                <p className="text-2xl font-bold">{myRegs.filter((r) => r.attended).length}</p>
              </div>
              <div className="rounded-lg bg-amber-50 p-4 dark:bg-amber-900/20">
                <p className="text-sm text-gray-500">Pending payment</p>
                <p className="text-2xl font-bold">{myRegs.filter((r) => r.paymentStatus === 'pending').length}</p>
              </div>
              <div className="rounded-lg bg-violet-50 p-4 dark:bg-violet-900/20">
                <p className="text-sm text-gray-500">Certificates ready</p>
                <p className="text-2xl font-bold">{myRegs.filter((r) => r.attendanceApproved).length}</p>
              </div>
            </div>
            <Link to="/events" className="mt-6 inline-block text-sm text-primary-600 hover:underline">Browse all events →</Link>
          </Panel>
        )
      case 'registrations':
        return (
          <Panel title="My registrations">
            {myRegs.length === 0 ? (
              <p className="text-sm text-gray-500">You have not registered for any events yet.</p>
            ) : (
              <ul className="divide-y dark:divide-gray-700">
                {myRegs.map((r) => (
                  <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-4 first:pt-0">
                    <div>
                      <Link to={`/events/${r.eventId}`} className="font-medium hover:text-primary-600">{r.eventTitle}</Link>
                      <p className="text-sm text-gray-500">
                        {r.paymentStatus === 'pending' ? 'Payment pending' :
                          r.attendanceApproved ? 'Certificate ready' :
                          r.attended ? 'Attended — pending approval' : 'Registered'}
                      </p>
                    </div>
                    {r.attendanceApproved && r.paymentStatus !== 'pending' && (
                      <Link to={`/certificate/${r.id}`} className="btn-primary text-sm">Certificate</Link>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        )
      case 'upcoming':
        return (
          <Panel title="Upcoming events">
            {upcomingEvents.length === 0 ? (
              <p className="text-sm text-gray-500">No upcoming events scheduled.</p>
            ) : (
              <ul className="space-y-3">
                {upcomingEvents.map((ev) => (
                  <li key={ev.id} className="flex justify-between items-start gap-2 border-b pb-3 dark:border-gray-700 last:border-0">
                    <div>
                      <Link to={`/events/${ev.id}`} className="font-medium hover:text-primary-600">{ev.title}</Link>
                      <p className="text-sm text-gray-500">{ev.date} · {ev.venue || ev.mode}</p>
                    </div>
                    <span className="text-xs rounded-full bg-gray-100 px-2 py-1 dark:bg-gray-700">{ev.type}</span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        )
      case 'payments':
        return (
          <Panel title="Payment status">
            {myRegs.filter((r) => r.paymentStatus && r.paymentStatus !== 'not_required').length === 0 ? (
              <p className="text-sm text-gray-500">No paid events in your registrations.</p>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left dark:border-gray-700">
                    <th className="pb-2">Event</th>
                    <th className="pb-2">Amount</th>
                    <th className="pb-2">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {myRegs
                    .filter((r) => r.paymentStatus && r.paymentStatus !== 'not_required')
                    .map((r) => (
                      <tr key={r.id} className="border-b dark:border-gray-700">
                        <td className="py-3">
                          <Link to={`/events/${r.eventId}`} className="text-primary-600 hover:underline">{r.eventTitle}</Link>
                        </td>
                        <td className="py-3">{r.paymentAmount ? formatInr(r.paymentAmount) : '—'}</td>
                        <td className="py-3 capitalize">{r.paymentStatus}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            )}
          </Panel>
        )
      case 'reviews':
        return (
          <Panel title="Reviews & feedback">
            {attendedNeedReview.length > 0 && (
              <div className="space-y-6 mb-8">
                <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Events awaiting your review</p>
                {attendedNeedReview.map((reg) => (
                  <ReviewSubmitForm
                    key={reg.id}
                    registration={reg}
                    userEmail={user.email}
                    onSubmitted={refreshUserReviews}
                  />
                ))}
              </div>
            )}
            {userReviews.length > 0 ? (
              <ul className="space-y-3">
                {userReviews.map((r) => (
                  <li key={r.id} className="rounded-lg border p-3 dark:border-gray-700">
                    <Link to={`/events/${r.eventId}`} className="font-medium">{r.eventTitle}</Link>
                    <p className="text-amber-500 text-sm">{'★'.repeat(r.rating)}</p>
                    {r.comment && <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{r.comment}</p>}
                  </li>
                ))}
              </ul>
            ) : attendedNeedReview.length === 0 ? (
              <p className="text-sm text-gray-500">Attend an event to leave a review.</p>
            ) : null}
          </Panel>
        )
      case 'chatbot':
        return (
          <Panel title="Event Finder">
            <EventChatbot embedded />
          </Panel>
        )
      case 'calendar':
        return (
          <Panel title="Event calendar">
            <div className="grid gap-2 sm:grid-cols-7 text-center text-xs font-medium text-gray-500 mb-2">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                <div key={d}>{d}</div>
              ))}
            </div>
            <ul className="space-y-2">
              {myRegs.length === 0 ? (
                <p className="text-sm text-gray-500">Register for events to see them on your calendar.</p>
              ) : (
                myRegs.map((r) => {
                  const ev = events.find((e) => String(e.id) === String(r.eventId))
                  return (
                    <li key={r.id} className="flex gap-3 rounded-lg border-l-4 border-primary-500 bg-gray-50 p-3 dark:bg-gray-800/50">
                      <span className="text-sm font-medium text-primary-600 w-20 shrink-0">{ev?.date?.split(',')[0] || 'TBD'}</span>
                      <div>
                        <Link to={`/events/${r.eventId}`} className="font-medium">{r.eventTitle}</Link>
                        <p className="text-xs text-gray-500">{ev?.time || ''} · {ev?.venue || ev?.mode}</p>
                      </div>
                    </li>
                  )
                })
              )}
            </ul>
          </Panel>
        )
      case 'support':
        return (
          <Panel title="My Support">
            <UserSupportPanel
              user={user}
              myRegs={myRegs}
              events={events}
              tickets={supportTickets}
              onRefresh={refreshSupportTickets}
            />
          </Panel>
        )
      case 'favorites':
        return (
          <Panel title="Wishlist / favorites">
            {favoriteEvents.length === 0 ? (
              <p className="text-sm text-gray-500">Save events from the events page using the heart icon (coming on event cards).</p>
            ) : (
              <ul className="space-y-3">
                {favoriteEvents.map((ev) => (
                  <li key={ev.id} className="flex justify-between items-center">
                    <Link to={`/events/${ev.id}`} className="font-medium hover:text-primary-600">{ev.title}</Link>
                    <button type="button" onClick={() => handleFavoriteToggle(ev.id)} className="text-red-500 text-sm">Remove</button>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-4 text-xs text-gray-500">Tip: Open any event and use “Save to wishlist” on the details page.</p>
          </Panel>
        )
      case 'notifications':
        return (
          <Panel title="Notifications">
            <ul className="space-y-3 text-sm">
              <li className="rounded-lg border p-3 dark:border-gray-700 opacity-75">
                <p className="font-medium">Reminder placeholders</p>
                <p className="text-gray-500 mt-1">Event reminders and payment alerts will appear here in a future update.</p>
              </li>
              {myRegs.filter((r) => r.paymentStatus === 'pending').map((r) => (
                <li key={r.id} className="rounded-lg border border-amber-200 bg-amber-50 p-3 dark:border-amber-800 dark:bg-amber-900/20">
                  <p className="font-medium text-amber-800 dark:text-amber-200">Payment pending</p>
                  <p className="text-amber-700 dark:text-amber-300">Complete payment for {r.eventTitle}</p>
                  <Link to={`/events/${r.eventId}`} className="text-sm underline mt-1 inline-block">Go to event</Link>
                </li>
              ))}
            </ul>
          </Panel>
        )
      default:
        return null
    }
  }

  const renderAdminPanel = () => {
    switch (activeModule) {
      case 'overview':
        return (
          <Panel title="Admin overview">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-lg bg-primary-50 p-4 dark:bg-primary-900/20">
                <p className="text-sm text-gray-500">Total events</p>
                <p className="text-2xl font-bold">{events.length}</p>
              </div>
              <div className="rounded-lg bg-emerald-50 p-4 dark:bg-emerald-900/20">
                <p className="text-sm text-gray-500">Total registrations</p>
                <p className="text-2xl font-bold">{analytics?.totalRegistrations ?? registrations.length}</p>
              </div>
              <div className="rounded-lg bg-amber-50 p-4 dark:bg-amber-900/20">
                <p className="text-sm text-gray-500">Revenue (paid)</p>
                <p className="text-2xl font-bold">{formatInr(analytics?.revenue ?? 0)}</p>
              </div>
              <div className="rounded-lg bg-violet-50 p-4 dark:bg-violet-900/20">
                <p className="text-sm text-gray-500">Attendance rate</p>
                <p className="text-2xl font-bold">{analytics?.attendanceRate ?? 0}%</p>
              </div>
            </div>
            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              <div className="rounded-lg border p-3 dark:border-gray-700">
                <p className="text-xs text-gray-500">Pending payments</p>
                <p className="text-xl font-semibold">{analytics?.pendingPaymentsCount ?? 0}</p>
              </div>
              <div className="rounded-lg border p-3 dark:border-gray-700">
                <p className="text-xs text-gray-500">Reviews</p>
                <p className="text-xl font-semibold">{analytics?.totalReviews ?? 0} · avg {analytics?.averageRating ?? 0}★</p>
              </div>
              <div className="rounded-lg border p-3 dark:border-gray-700">
                <p className="text-xs text-gray-500">Attended / approved</p>
                <p className="text-xl font-semibold">{analytics?.attendedCount ?? 0} / {analytics?.approvedCount ?? 0}</p>
              </div>
            </div>
            <Link to="/events/new" className="btn-primary mt-6 inline-block">Create event</Link>
          </Panel>
        )
      case 'analytics':
        return (
          <Panel title="Registration analysis">
            <div className="space-y-4">
              {analytics?.eventStats?.map((ev) => (
                <div key={ev.id}>
                  <div className="flex justify-between text-sm mb-1">
                    <Link to={`/events/${ev.id}`} className="font-medium hover:text-primary-600">{ev.title}</Link>
                    <span className="text-gray-500">
                      {ev.registrationCount} registered
                      {ev.slotsTotal > 0 && ` · ${ev.slotsFilled}/${ev.slotsTotal}`}
                      {ev.slotsFull && ' · FULL'}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden">
                    <div className="h-full rounded-full bg-primary-500" style={{ width: `${Math.min(100, (ev.registrationCount / maxReg) * 100)}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </Panel>
        )
      case 'registrations':
        return (
          <Panel title="Recent registrations">
            <ul className="divide-y dark:divide-gray-700">
              {recentRegs.length === 0 ? (
                <li className="text-sm text-gray-500">None yet.</li>
              ) : (
                recentRegs.map((r) => (
                  <li key={r.id} className="py-3 flex justify-between">
                    <div>
                      <p className="font-medium">{r.name}</p>
                      <p className="text-sm text-gray-500">{r.eventTitle}</p>
                    </div>
                    <span className="text-xs text-gray-400">{new Date(r.createdAt).toLocaleDateString()}</span>
                  </li>
                ))
              )}
            </ul>
          </Panel>
        )
      case 'payments':
        return (
          <Panel title="Payments">
            {payments.length === 0 ? (
              <p className="text-sm text-gray-500">No payment records yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b dark:border-gray-700">
                      <th className="py-2 text-left">Participant</th>
                      <th className="py-2 text-left">Event</th>
                      <th className="py-2 text-left">Amount</th>
                      <th className="py-2 text-left">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payments.map((p) => (
                      <tr key={p.id} className="border-b dark:border-gray-700">
                        <td className="py-3">
                          <p className="font-medium">{p.name}</p>
                          <p className="text-gray-500">{p.email}</p>
                        </td>
                        <td className="py-3">
                          <Link to={`/events/${p.eventId}`} className="text-primary-600 hover:underline">{p.eventTitle}</Link>
                        </td>
                        <td className="py-3">{formatInr(p.paymentAmount)}</td>
                        <td className="py-3 capitalize">{p.paymentStatus}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
        )
      case 'support':
        return (
          <Panel title="Support / Issues">
            <AdminSupportPanel
              tickets={supportTickets}
              spocPresets={spocPresets}
              role={user?.role}
              onRefresh={refreshSupportTickets}
            />
          </Panel>
        )
      case 'reviews':
        return (
          <Panel title="Recent reviews">
            {reviews.length === 0 ? (
              <p className="text-sm text-gray-500">No reviews yet.</p>
            ) : (
              <ul className="space-y-3">
                {reviews.map((r) => (
                  <li key={r.id} className="rounded-lg border p-3 dark:border-gray-700">
                    <div className="flex justify-between">
                      <Link to={`/events/${r.eventId}`} className="font-medium">{r.eventTitle}</Link>
                      <span className="text-amber-500">{'★'.repeat(r.rating)}</span>
                    </div>
                    <p className="text-sm text-gray-500">{r.userName} · {new Date(r.createdAt).toLocaleDateString()}</p>
                    {r.comment && <p className="text-sm mt-1">{r.comment}</p>}
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        )
      case 'spoc':
        return (
          <Panel title="SPOC contacts">
            {analytics?.spocContacts?.length === 0 ? (
              <p className="text-sm text-gray-500">No SPOC added yet. Edit an event to add contact details.</p>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b dark:border-gray-700">
                    <th className="py-2 text-left">Event</th>
                    <th className="py-2 text-left">Name</th>
                    <th className="py-2 text-left">Contact</th>
                  </tr>
                </thead>
                <tbody>
                  {analytics.spocContacts.map((row) => (
                    <tr key={row.eventId} className="border-b dark:border-gray-700">
                      <td className="py-3">
                        <Link to={`/events/${row.eventId}`} className="text-primary-600 hover:underline">{row.eventTitle}</Link>
                      </td>
                      <td className="py-3">{row.spocName}</td>
                      <td className="py-3">{row.spocContact}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Panel>
        )
      case 'create':
        return (
          <Panel title="Create event">
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">Add a new hackathon, workshop, or tech talk.</p>
            <Link to="/events/new" className="btn-primary">Open event form</Link>
          </Panel>
        )
      case 'fullslots':
        return (
          <Panel title="Events with full slots">
            {analytics?.fullSlotEvents?.length === 0 ? (
              <p className="text-sm text-gray-500">No events are at capacity.</p>
            ) : (
              <ul className="list-disc list-inside space-y-2 text-sm">
                {analytics.fullSlotEvents.map((e) => (
                  <li key={e.id}>
                    <Link to={`/events/${e.id}`} className="text-primary-600 hover:underline">{e.title}</Link>
                    {' '}({e.slotsFilled}/{e.slotsTotal})
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        )
      default:
        return null
    }
  }

  return (
    <main className="min-h-[60vh]">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white sm:text-3xl">Dashboard</h1>
        <p className="mt-2 text-gray-600 dark:text-gray-400">
          {isAdmin ? 'Select a module below to manage events and insights.' : 'Pick a section — no long scrolling needed.'}
        </p>

        <div className="mt-8 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {modules.map((m) => (
            <ModuleBox
              key={m.id}
              id={m.id}
              active={activeModule === m.id}
              onClick={setActiveModule}
              icon={m.icon}
              title={m.title}
              subtitle={m.subtitle}
            />
          ))}
        </div>

        <div className="mt-8">
          {isAdmin ? renderAdminPanel() : renderUserPanel()}
        </div>
      </div>
    </main>
  )
}
