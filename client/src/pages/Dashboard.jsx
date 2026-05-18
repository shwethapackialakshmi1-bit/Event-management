import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getEvents } from '../api/events'
import { getRegistrations } from '../api/registrations'
import { getAnalytics, getAdminPayments } from '../api/admin'
import { useAuth } from '../context/AuthContext'

export default function Dashboard() {
  const { isAdmin, user } = useAuth()
  const [events, setEvents] = useState([])
  const [registrations, setRegistrations] = useState([])
  const [analytics, setAnalytics] = useState(null)
  const [payments, setPayments] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const loads = [getEvents(), getRegistrations()]
    if (isAdmin) {
      loads.push(getAnalytics(user?.role).catch(() => null))
      loads.push(getAdminPayments(user?.role).catch(() => []))
    }
    Promise.all(loads)
      .then((results) => {
        const [eventsRes, regs, analyticsRes, paymentsRes] = results
        setEvents(eventsRes.events || eventsRes || [])
        setRegistrations(Array.isArray(regs) ? regs : [])
        if (analyticsRes) setAnalytics(analyticsRes)
        if (paymentsRes) setPayments(paymentsRes)
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [isAdmin, user?.role])

  const myRegs = user?.email
    ? registrations.filter((r) => r.email?.toLowerCase() === user.email.toLowerCase())
    : []
  const recentRegs = [...registrations].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5)
  const maxReg = analytics?.eventStats?.length
    ? Math.max(...analytics.eventStats.map((e) => e.registrationCount), 1)
    : 1

  if (loading) {
    return (
      <main className="min-h-[60vh]">
        <div className="mx-auto max-w-6xl px-4 py-12 animate-pulse">
          <div className="h-10 w-48 rounded bg-gray-200 dark:bg-gray-700" />
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-[60vh]">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white sm:text-3xl">Dashboard</h1>
        <p className="mt-2 text-gray-600 dark:text-gray-400">
          {isAdmin ? 'Admin overview, analytics, and SPOC contacts.' : 'Your events and registrations.'}
        </p>

        {isAdmin && analytics?.fullSlotEvents?.length > 0 && (
          <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4 dark:border-amber-800 dark:bg-amber-900/20">
            <p className="font-medium text-amber-800 dark:text-amber-200">Slots full — registration closed</p>
            <ul className="mt-2 list-inside list-disc text-sm text-amber-700 dark:text-amber-300">
              {analytics.fullSlotEvents.map((e) => (
                <li key={e.id}>
                  <Link to={`/events/${e.id}`} className="underline">{e.title}</Link> ({e.slotsFilled}/{e.slotsTotal})
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <div className="card p-6">
            <p className="text-sm text-gray-500 dark:text-gray-400">Total Events</p>
            <p className="mt-2 text-3xl font-bold">{events.length}</p>
            <Link to="/events" className="mt-3 inline-block text-sm text-primary-600">View all →</Link>
          </div>
          <div className="card p-6">
            <p className="text-sm text-gray-500 dark:text-gray-400">Total Registrations</p>
            <p className="mt-2 text-3xl font-bold">{registrations.length}</p>
          </div>
          {isAdmin && (
            <div className="card p-6 flex flex-col justify-center">
              <Link to="/events/new" className="btn-primary text-center">Create Event</Link>
            </div>
          )}
        </div>

        {isAdmin && analytics && (
          <>
            <section className="mt-10 card overflow-hidden">
              <div className="border-b px-6 py-4 dark:border-gray-700">
                <h2 className="font-semibold text-gray-900 dark:text-white">Registration analysis (per event)</h2>
              </div>
              <div className="p-6 space-y-4">
                {analytics.eventStats.map((ev) => (
                  <div key={ev.id}>
                    <div className="flex justify-between text-sm mb-1">
                      <Link to={`/events/${ev.id}`} className="font-medium text-gray-900 dark:text-white hover:text-primary-600">
                        {ev.title}
                      </Link>
                      <span className="text-gray-500">
                        {ev.registrationCount} registered
                        {ev.slotsTotal > 0 && ` · ${ev.slotsFilled}/${ev.slotsTotal} slots`}
                        {ev.slotsFull && ' · FULL'}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-primary-500"
                        style={{ width: `${Math.min(100, (ev.registrationCount / maxReg) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="mt-8 card overflow-hidden">
              <div className="border-b px-6 py-4 dark:border-gray-700">
                <h2 className="font-semibold text-gray-900 dark:text-white">SPOC contacts (event support)</h2>
                <p className="text-sm text-gray-500 mt-1">Contact these people for issues related to a specific event.</p>
              </div>
              {analytics.spocContacts?.length === 0 ? (
                <p className="px-6 py-8 text-center text-sm text-gray-500">No SPOC added yet. Edit an event to add SPOC name and contact.</p>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-gray-50 dark:border-gray-700 dark:bg-gray-800/50">
                      <th className="px-6 py-3 text-left">Event</th>
                      <th className="px-6 py-3 text-left">SPOC name</th>
                      <th className="px-6 py-3 text-left">Contact</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analytics.spocContacts.map((row) => (
                      <tr key={row.eventId} className="border-b dark:border-gray-700">
                        <td className="px-6 py-3">
                          <Link to={`/events/${row.eventId}`} className="text-primary-600 hover:underline">{row.eventTitle}</Link>
                        </td>
                        <td className="px-6 py-3">{row.spocName}</td>
                        <td className="px-6 py-3">{row.spocContact}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </section>

            {payments.length > 0 && (
              <section className="mt-8 card overflow-hidden">
                <div className="border-b px-6 py-4 dark:border-gray-700">
                  <h2 className="font-semibold text-gray-900 dark:text-white">Payments (paid events)</h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b bg-gray-50 dark:border-gray-700 dark:bg-gray-800/50">
                        <th className="px-6 py-3 text-left">Participant</th>
                        <th className="px-6 py-3 text-left">Event</th>
                        <th className="px-6 py-3 text-left">Amount</th>
                        <th className="px-6 py-3 text-left">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {payments.map((p) => (
                        <tr key={p.id} className="border-b dark:border-gray-700">
                          <td className="px-6 py-3">
                            <p className="font-medium">{p.name}</p>
                            <p className="text-gray-500">{p.email}</p>
                          </td>
                          <td className="px-6 py-3">
                            <Link to={`/events/${p.eventId}`} className="text-primary-600 hover:underline">{p.eventTitle}</Link>
                          </td>
                          <td className="px-6 py-3">₹{p.paymentAmount}</td>
                          <td className="px-6 py-3 capitalize">{p.paymentStatus}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}
          </>
        )}

        {!isAdmin && myRegs.length > 0 && (
          <section className="mt-10 card overflow-hidden">
            <div className="border-b px-6 py-4 dark:border-gray-700">
              <h2 className="font-semibold">My registrations</h2>
            </div>
            <ul className="divide-y dark:divide-gray-700">
              {myRegs.map((r) => (
                <li key={r.id} className="flex items-center justify-between px-6 py-4">
                  <div>
                    <p className="font-medium">{r.eventTitle}</p>
                    <p className="text-sm text-gray-500">
                      {r.paymentStatus === 'pending' ? 'Payment pending' :
                        r.attendanceApproved ? 'Certificate ready' :
                        r.attended ? 'Pending approval' : 'Registered'}
                    </p>
                  </div>
                  {r.attendanceApproved && r.paymentStatus !== 'pending' && (
                    <Link to={`/certificate/${r.id}`} className="btn-primary text-sm">Certificate</Link>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="mt-10 grid gap-8 lg:grid-cols-2">
          <div className="card overflow-hidden">
            <div className="border-b px-6 py-4 dark:border-gray-700">
              <h2 className="font-semibold">Recent events</h2>
            </div>
            <ul className="divide-y dark:divide-gray-700">
              {events.slice(0, 5).map((ev) => (
                <li key={ev.id}>
                  <Link to={`/events/${ev.id}`} className="flex justify-between px-6 py-4 text-sm hover:bg-gray-50 dark:hover:bg-gray-800/50">
                    <span className="font-medium truncate pr-2">{ev.title}</span>
                    <span className="shrink-0 text-gray-500">
                      {ev.slotsTotal > 0 ? `${ev.slotsFilled}/${ev.slotsTotal}` : ev.date}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div className="card overflow-hidden">
            <div className="border-b px-6 py-4 dark:border-gray-700">
              <h2 className="font-semibold">Recent registrations</h2>
            </div>
            <ul className="divide-y dark:divide-gray-700">
              {recentRegs.length === 0 ? (
                <li className="px-6 py-8 text-center text-sm text-gray-500">None yet.</li>
              ) : (
                recentRegs.map((r) => (
                  <li key={r.id} className="px-6 py-4 text-sm">
                    <p className="font-medium">{r.name}</p>
                    <p className="text-gray-500">{r.eventTitle}</p>
                  </li>
                ))
              )}
            </ul>
          </div>
        </div>
      </div>
    </main>
  )
}
