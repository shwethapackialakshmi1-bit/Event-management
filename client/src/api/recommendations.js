const BASE = '/api'

export async function recommendEvents(query) {
  const res = await fetch(`${BASE}/events/recommend`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.error || 'Recommendation failed')
  }
  return res.json()
}
