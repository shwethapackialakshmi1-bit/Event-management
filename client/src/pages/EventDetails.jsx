import { useParams, Link, useNavigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { getEventById, deleteEvent } from '../api/events'
import { registerForEvent, getRegistrations, updateRegistration } from '../api/registrations'
import { createPaymentOrder, verifyPayment } from '../api/payments'
import { useNotifications } from '../context/NotificationContext'
import { useAuth } from '../context/AuthContext'
import { getGoogleCalendarUrl } from '../utils/googleCalendar'
import { openRazorpayCheckout, formatInr } from '../utils/razorpay'
import { getReviews } from '../api/reviews'
import { EventReviewsList, ReviewSubmitForm } from '../components/EventReviews'
import { toggleFavorite, isFavorite } from '../utils/favorites'

export default function EventDetails() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { addNotification } = useNotifications()
  const { isAdmin, user } = useAuth()
  const [event, setEvent] = useState(null)
  const [registrations, setRegistrations] = useState([])
  const [loading, setLoading] = useState(true)
  const [showRegisterForm, setShowRegisterForm] = useState(false)
  const [registerForm, setRegisterForm] = useState({ name: '', email: '', phone: '' })
  const [submitting, setSubmitting] = useState(false)
  const [paying, setPaying] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [eventReviews, setEventReviews] = useState([])
  const [saved, setSaved] = useState(false)

  const load = () => {
    if (!id) return
    setLoading(true)
    Promise.all([getEventById(id), getRegistrations(id), getReviews({ eventId: id }).catch(() => [])])
      .then(([ev, regs, revs]) => {
        setEvent(ev)
        setRegistrations(regs)
        setEventReviews(revs)
      })
      .catch(() => setEvent(null))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [id])

  useEffect(() => {
    if (user?.name) setRegisterForm((f) => ({ ...f, name: f.name || user.name, email: f.email || user.email }))
  }, [user])

  useEffect(() => {
    if (user?.email && id) setSaved(isFavorite(user.email, id))
  }, [user?.email, id])

  const slotsFull = event?.slotsFull
  const slotsLabel = event?.slotsTotal > 0
    ? `${event.slotsFilled || 0} / ${event.slotsTotal} slots filled`
    : null

  const completePayment = async (registration) => {
    setPaying(true)
    try {
      const order = await createPaymentOrder(registration.id)
      await openRazorpayCheckout({
        keyId: order.keyId,
        orderId: order.orderId,
        amount: order.amount,
        currency: order.currency,
        name: registerForm.name || registration.name,
        email: registerForm.email || registration.email,
        description: event?.title || registration.eventTitle,
        onSuccess: async (response) => {
          await verifyPayment({
            registrationId: registration.id,
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
          })
          addNotification('Payment successful — you are registered!')
          setShowRegisterForm(false)
          load()
        },
        onDismiss: () => addNotification('Payment cancelled. Complete payment to confirm registration.', 'error'),
      })
    } catch (err) {
      if (err.message !== 'Payment cancelled') {
        addNotification(err.message || 'Payment failed', 'error')
      }
    } finally {
      setPaying(false)
    }
  }

  const handleRegisterSubmit = async (e) => {
    e.preventDefault()
    if (!registerForm.name.trim() || !registerForm.email.trim()) {
      addNotification('Name and email are required', 'error')
      return
    }
    setSubmitting(true)
    try {
      const reg = await registerForEvent(id, registerForm)
      if (reg.requiresPayment) {
        addNotification('Registration saved. Complete payment to confirm.')
        setShowRegisterForm(false)
        load()
        await completePayment(reg)
      } else {
        addNotification('You are registered for this event!')
        setShowRegisterForm(false)
        load()
      }
    } catch (err) {
      addNotification(err.message || 'Registration failed', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const handleAttendance = async (regId, field, value) => {
    try {
      await updateRegistration(regId, { [field]: value }, user?.role)
      addNotification('Attendance updated')
      load()
    } catch (err) {
      addNotification(err.message || 'Update failed', 'error')
    }
  }

  const handleDelete = async () => {
    if (!window.confirm('Delete this event?')) return
    setDeleting(true)
    try {
      await deleteEvent(id, { role: user?.role })
      addNotification('Event deleted')
      navigate('/events')
    } catch (err) {
      addNotification(err.message || 'Failed to delete', 'error')
    } finally {
      setDeleting(false)
    }
  }

  if (loading) {
    return (
      <main className="min-h-[60vh]">
        <div className="mx-auto max-w-4xl px-4 py-12 animate-pulse">
          <div className="aspect-[21/9] rounded-xl bg-gray-200 dark:bg-gray-700" />
        </div>
      </main>
    )
  }

  if (!event) {
    return (
      <main className="min-h-[60vh] text-center px-4 py-12">
        <h2 className="text-xl font-semibold">Event not found</h2>
        <Link to="/events" className="btn-primary mt-4 inline-block">Back to Events</Link>
      </main>
    )
  }

  const type = (event.type || 'Tech Talk').toLowerCase()
  const typeBg =
    type === 'hackathon' ? 'bg-accent-violet/10 text-accent-violet dark:bg-accent-violet/20'
      : type === 'workshop' ? 'bg-accent-emerald/10 text-accent-emerald dark:bg-accent-emerald/20'
        : 'bg-accent-amber/10 text-accent-amber dark:bg-accent-amber/20'

  const myReg = user?.email
    ? registrations.find((r) => r.email?.toLowerCase() === user.email.toLowerCase())
    : null
  const isPaidEvent = Boolean(event?.requiresPayment && Number(event?.amount) > 0)
  const paymentPending = myReg?.paymentStatus === 'pending'
  const paymentPaid = myReg?.paymentStatus === 'paid' || myReg?.paymentStatus === 'not_required'
  const canReview = myReg?.attended && user?.email
  const alreadyReviewed = eventReviews.some(
    (r) => r.userEmail?.toLowerCase() === user?.email?.toLowerCase(),
  )

  const handleWishlist = () => {
    if (!user?.email) {
      addNotification('Log in to save events to your wishlist', 'error')
      return
    }
    toggleFavorite(user.email, id)
    setSaved(isFavorite(user.email, id))
    addNotification(saved ? 'Removed from wishlist' : 'Saved to wishlist')
  }

  return (
    <main className="min-h-[60vh]">
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <Link to="/events" className="mb-6 inline-flex text-sm font-medium text-gray-600 hover:text-primary-600 dark:text-gray-400">
          ← Back to Events
        </Link>

        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800">
          <div className="aspect-[21/9] overflow-hidden bg-gray-100 dark:bg-gray-700">
            <img
              src={event.banner || `https://placehold.co/1200x400/0ea5e9/fff?text=${encodeURIComponent(event.title)}`}
              alt={event.title}
              className="h-full w-full object-cover"
            />
          </div>
          <div className="p-6 sm:p-8">
            <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${typeBg}`}>{event.type}</span>
            <h1 className="mt-3 text-2xl font-bold text-gray-900 dark:text-white sm:text-3xl">{event.title}</h1>
            {slotsLabel && (
              <p className={`mt-2 text-sm font-medium ${slotsFull ? 'text-red-600 dark:text-red-400' : 'text-primary-600 dark:text-primary-400'}`}>
                {slotsLabel}{slotsFull ? ' — Full' : ''}
              </p>
            )}
            <div className="mt-4 flex flex-wrap gap-4 text-sm text-gray-600 dark:text-gray-400">
              <span>{event.date}</span>
              <span>{event.time || 'TBD'}</span>
              <span>{event.venue || event.mode}</span>
              {isPaidEvent && (
                <span className="font-medium text-primary-600 dark:text-primary-400">
                  Fee: {formatInr(event.amount)}
                </span>
              )}
              {!isPaidEvent && (
                <span className="font-medium text-emerald-600 dark:text-emerald-400">Free</span>
              )}
            </div>

            {(event.spocName || event.spocContact) && (
              <div className="mt-4 rounded-lg bg-gray-50 p-4 dark:bg-gray-800/50">
                <p className="text-sm font-medium text-gray-900 dark:text-white">Event SPOC (contact for issues)</p>
                <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                  {event.spocName && <span>{event.spocName}</span>}
                  {event.spocName && event.spocContact && ' · '}
                  {event.spocContact && <a href={`tel:${event.spocContact}`} className="text-primary-600">{event.spocContact}</a>}
                </p>
              </div>
            )}

            <div className="mt-6 border-t border-gray-200 pt-6 dark:border-gray-700">
              <p className="whitespace-pre-wrap text-gray-600 dark:text-gray-300">{event.description}</p>
            </div>

            {event.requirements && (
              <div className="mt-6 border-t border-gray-200 pt-6 dark:border-gray-700">
                <h3 className="font-semibold text-gray-900 dark:text-white">Requirements</h3>
                <p className="mt-2 whitespace-pre-wrap text-gray-600 dark:text-gray-300">{event.requirements}</p>
              </div>
            )}

            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href={getGoogleCalendarUrl(event)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary inline-flex items-center gap-2"
              >
                Add to Google Calendar
              </a>
              {!isAdmin && (
                <button type="button" onClick={handleWishlist} className="btn-secondary">
                  {saved ? '♥ Saved' : '♡ Save to wishlist'}
                </button>
              )}

              {myReg?.attendanceApproved && paymentPaid && (
                <Link to={`/certificate/${myReg.id}`} className="btn-primary">
                  Download certificate
                </Link>
              )}

              {paymentPending && (
                <button
                  type="button"
                  className="btn-primary"
                  disabled={paying}
                  onClick={() => completePayment(myReg)}
                >
                  {paying ? 'Opening payment...' : `Pay ${formatInr(event.amount)} to confirm`}
                </button>
              )}

              {!isAdmin && !slotsFull && !myReg && (
                !showRegisterForm ? (
                  <button type="button" className="btn-primary" onClick={() => setShowRegisterForm(true)}>
                    {isPaidEvent ? `Register & pay ${formatInr(event.amount)}` : 'Register for this event'}
                  </button>
                ) : (
                  <form onSubmit={handleRegisterSubmit} className="w-full max-w-md space-y-3 rounded-xl border p-4 dark:border-gray-600">
                    <h3 className="font-semibold">{isPaidEvent ? 'Registration & payment' : 'Registration'}</h3>
                    {isPaidEvent && (
                      <p className="text-sm text-gray-500">Fee: {formatInr(event.amount)} (Razorpay test mode)</p>
                    )}
                    <input type="text" placeholder="Name *" required value={registerForm.name} onChange={(e) => setRegisterForm((f) => ({ ...f, name: e.target.value }))} className="w-full rounded-lg border px-4 py-2 dark:border-gray-600 dark:bg-gray-800" />
                    <input type="email" placeholder="Email *" required value={registerForm.email} onChange={(e) => setRegisterForm((f) => ({ ...f, email: e.target.value }))} className="w-full rounded-lg border px-4 py-2 dark:border-gray-600 dark:bg-gray-800" />
                    <input type="tel" placeholder="Phone" value={registerForm.phone} onChange={(e) => setRegisterForm((f) => ({ ...f, phone: e.target.value }))} className="w-full rounded-lg border px-4 py-2 dark:border-gray-600 dark:bg-gray-800" />
                    <div className="flex gap-2">
                      <button type="submit" disabled={submitting || paying} className="btn-primary">
                        {submitting || paying ? 'Please wait...' : isPaidEvent ? 'Register & pay' : 'Submit'}
                      </button>
                      <button type="button" onClick={() => setShowRegisterForm(false)} className="btn-secondary">Cancel</button>
                    </div>
                  </form>
                )
              )}

              {slotsFull && !myReg && !isAdmin && (
                <p className="text-sm text-red-600 dark:text-red-400">Registration closed — all slots are filled.</p>
              )}

              {myReg && paymentPaid && !myReg.attendanceApproved && (
                <p className="text-sm text-gray-500">You are registered. Certificate available after admin approves attendance.</p>
              )}

              {paymentPending && (
                <p className="text-sm text-amber-600 dark:text-amber-400">
                  Payment pending — complete payment to confirm your registration.
                </p>
              )}

              {isAdmin && (
                <>
                  <Link to={`/events/${id}/edit`} className="btn-secondary">Edit event</Link>
                  <button type="button" onClick={handleDelete} disabled={deleting} className="rounded-lg border border-red-300 px-5 py-2.5 text-sm text-red-700 dark:border-red-700 dark:text-red-300">
                    {deleting ? 'Deleting...' : 'Delete'}
                  </button>
                </>
              )}
            </div>

            {canReview && !alreadyReviewed && (
              <div className="mt-10 border-t border-gray-200 pt-8 dark:border-gray-700">
                <ReviewSubmitForm
                  registration={myReg}
                  userEmail={user.email}
                  onSubmitted={() => getReviews({ eventId: id }).then(setEventReviews)}
                />
              </div>
            )}

            <div className="mt-10 border-t border-gray-200 pt-8 dark:border-gray-700">
              <h3 className="font-semibold text-gray-900 dark:text-white">Reviews</h3>
              <div className="mt-4">
                <EventReviewsList eventId={id} key={eventReviews.length} />
              </div>
            </div>

            {isAdmin && registrations.length > 0 && (
              <div className="mt-10 border-t border-gray-200 pt-8 dark:border-gray-700">
                <h3 className="font-semibold text-gray-900 dark:text-white">Attendance & certificates</h3>
                <p className="mt-1 text-sm text-gray-500">Mark attended, then approve to allow certificate download.</p>
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b dark:border-gray-700">
                        <th className="py-2 pr-4">Name</th>
                        <th className="py-2 pr-4">Email</th>
                        {isPaidEvent && <th className="py-2 pr-4">Payment</th>}
                        <th className="py-2 pr-4">Attended</th>
                        <th className="py-2">Approved</th>
                      </tr>
                    </thead>
                    <tbody>
                      {registrations.map((r) => (
                        <tr key={r.id} className="border-b dark:border-gray-700">
                          <td className="py-3 pr-4">{r.name}</td>
                          <td className="py-3 pr-4">{r.email}</td>
                          {isPaidEvent && (
                            <td className="py-3 pr-4 capitalize">
                              <span className={
                                r.paymentStatus === 'paid' ? 'text-emerald-600' :
                                r.paymentStatus === 'pending' ? 'text-amber-600' :
                                'text-gray-500'
                              }>
                                {r.paymentStatus || '—'}
                              </span>
                            </td>
                          )}
                          <td className="py-3 pr-4">
                            <input
                              type="checkbox"
                              checked={!!r.attended}
                              onChange={(e) => handleAttendance(r.id, 'attended', e.target.checked)}
                            />
                          </td>
                          <td className="py-3">
                            <input
                              type="checkbox"
                              checked={!!r.attendanceApproved}
                              onChange={(e) => handleAttendance(r.id, 'attendanceApproved', e.target.checked)}
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  )
}
