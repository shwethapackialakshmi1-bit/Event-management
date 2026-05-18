const BASE = '/api'

export async function createSupportTicket(data) {
  const res = await fetch(`${BASE}/support-tickets`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.error || 'Failed to submit ticket')
  }
  return res.json()
}

export async function getMySupportTickets(email) {
  const res = await fetch(`${BASE}/support-tickets?email=${encodeURIComponent(email)}`)
  if (!res.ok) throw new Error('Failed to load support tickets')
  const data = await res.json()
  return data.tickets || []
}

export async function getAdminSupportTickets(role, status = '') {
  const qs = status ? `?status=${encodeURIComponent(status)}` : ''
  const res = await fetch(`${BASE}/admin/support-tickets${qs}`, {
    headers: role ? { 'X-User-Role': role } : {},
  })
  if (!res.ok) throw new Error('Failed to load support tickets')
  return res.json()
}

export async function updateSupportTicket(id, data, role) {
  const res = await fetch(`${BASE}/admin/support-tickets/${id}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      ...(role ? { 'X-User-Role': role } : {}),
    },
    body: JSON.stringify(data),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.error || 'Failed to update ticket')
  }
  return res.json()
}

export async function getSpocPresets() {
  const res = await fetch(`${BASE}/support/spoc-presets`)
  if (!res.ok) return { presets: [] }
  return res.json()
}
