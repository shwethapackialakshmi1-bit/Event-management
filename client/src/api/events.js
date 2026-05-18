/**
 * API client for events — list, get, create, update, delete.
 */

const BASE = '/api'

export async function getEvents() {
  const res = await fetch(`${BASE}/events`)
  if (!res.ok) throw new Error('Failed to fetch events')
  return res.json()
}

export async function getEventById(id) {
  const res = await fetch(`${BASE}/events/${id}`)
  if (!res.ok) throw new Error('Failed to fetch event')
  return res.json()
}

function authHeaders(role) {
  const h = { 'Content-Type': 'application/json' }
  if (role) h['X-User-Role'] = role
  return h
}

export async function createEvent(event, options = {}) {
  const res = await fetch(`${BASE}/events`, {
    method: 'POST',
    headers: authHeaders(options.role),
    body: JSON.stringify(event),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.error || 'Failed to create event')
  }
  return res.json()
}

export async function updateEvent(id, event, options = {}) {
  const res = await fetch(`${BASE}/events/${id}`, {
    method: 'PUT',
    headers: authHeaders(options.role),
    body: JSON.stringify(event),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.error || 'Failed to update event')
  }
  return res.json()
}

export async function deleteEvent(id, options = {}) {
  const res = await fetch(`${BASE}/events/${id}`, {
    method: 'DELETE',
    headers: options.role ? { 'X-User-Role': options.role } : {},
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.error || 'Failed to delete event')
  }
}
