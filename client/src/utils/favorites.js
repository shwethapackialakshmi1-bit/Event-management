const KEY = 'se_event_favorites'

function storageKey(email) {
  return `${KEY}_${(email || 'guest').toLowerCase()}`
}

export function getFavorites(email) {
  try {
    const raw = localStorage.getItem(storageKey(email))
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

export function toggleFavorite(email, eventId) {
  const ids = getFavorites(email)
  const id = String(eventId)
  const next = ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]
  localStorage.setItem(storageKey(email), JSON.stringify(next))
  return next
}

export function isFavorite(email, eventId) {
  return getFavorites(email).includes(String(eventId))
}
