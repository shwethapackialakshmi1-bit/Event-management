const BASE = '/api'

export async function getReviews({ eventId, email } = {}) {
  const params = new URLSearchParams()
  if (eventId) params.set('eventId', eventId)
  if (email) params.set('email', email)
  const qs = params.toString()
  const res = await fetch(`${BASE}/reviews${qs ? `?${qs}` : ''}`)
  if (!res.ok) throw new Error('Failed to load reviews')
  const data = await res.json()
  return data.reviews || []
}

export async function submitReview({ registrationId, rating, comment, userEmail }) {
  const res = await fetch(`${BASE}/reviews`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ registrationId, rating, comment, userEmail }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.error || 'Failed to submit review')
  }
  return res.json()
}

export async function getAdminReviews(role) {
  const res = await fetch(`${BASE}/admin/reviews`, {
    headers: role ? { 'X-User-Role': role } : {},
  })
  if (!res.ok) throw new Error('Failed to load reviews')
  const data = await res.json()
  return data.reviews || []
}
