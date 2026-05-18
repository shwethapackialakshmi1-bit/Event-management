import { useEffect, useState } from 'react'
import { getReviews, submitReview } from '../api/reviews'
import { useNotifications } from '../context/NotificationContext'

function StarDisplay({ rating }) {
  return (
    <span className="text-amber-500" aria-label={`${rating} out of 5 stars`}>
      {'★'.repeat(rating)}{'☆'.repeat(5 - rating)}
    </span>
  )
}

export function EventReviewsList({ eventId }) {
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!eventId) return
    getReviews({ eventId })
      .then(setReviews)
      .catch(() => setReviews([]))
      .finally(() => setLoading(false))
  }, [eventId])

  if (loading) return <p className="text-sm text-gray-500 animate-pulse">Loading reviews...</p>
  if (reviews.length === 0) return <p className="text-sm text-gray-500">No reviews yet.</p>

  const avg = Math.round((reviews.reduce((s, r) => s + r.rating, 0) / reviews.length) * 10) / 10

  return (
    <div>
      <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
        <span className="font-semibold text-gray-900 dark:text-white">{avg}</span> / 5 · {reviews.length} review{reviews.length !== 1 ? 's' : ''}
      </p>
      <ul className="space-y-4">
        {reviews.map((r) => (
          <li key={r.id} className="rounded-lg border p-4 dark:border-gray-700">
            <div className="flex items-center justify-between gap-2">
              <p className="font-medium text-gray-900 dark:text-white">{r.userName}</p>
              <StarDisplay rating={r.rating} />
            </div>
            {r.comment && <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">{r.comment}</p>}
            <p className="mt-1 text-xs text-gray-400">{new Date(r.createdAt).toLocaleDateString()}</p>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function ReviewSubmitForm({ registration, userEmail, onSubmitted }) {
  const { addNotification } = useNotifications()
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      await submitReview({
        registrationId: registration.id,
        rating,
        comment,
        userEmail,
      })
      addNotification('Thank you for your feedback!')
      onSubmitted?.()
    } catch (err) {
      addNotification(err.message || 'Could not submit review', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-xl border p-4 dark:border-gray-600 space-y-3">
      <h4 className="font-semibold text-gray-900 dark:text-white">Rate this event</h4>
      <p className="text-sm text-gray-500">You attended {registration.eventTitle}. Share your experience.</p>
      <div>
        <label className="text-sm font-medium">Rating</label>
        <div className="mt-1 flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setRating(n)}
              className={`text-2xl transition ${n <= rating ? 'text-amber-500' : 'text-gray-300 dark:text-gray-600'}`}
              aria-label={`${n} stars`}
            >
              ★
            </button>
          ))}
        </div>
      </div>
      <textarea
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder="Your feedback (optional)"
        rows={3}
        className="w-full rounded-lg border px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-800"
      />
      <button type="submit" disabled={submitting} className="btn-primary text-sm">
        {submitting ? 'Submitting...' : 'Submit review'}
      </button>
    </form>
  )
}
