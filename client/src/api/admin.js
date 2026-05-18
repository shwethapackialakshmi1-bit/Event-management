const BASE = '/api'

export async function getAnalytics(role) {
  const res = await fetch(`${BASE}/admin/analytics`, {
    headers: role ? { 'X-User-Role': role } : {},
  })
  if (!res.ok) throw new Error('Failed to load analytics')
  return res.json()
}

export { getAdminPayments } from './payments'
