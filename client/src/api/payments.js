/**
 * Razorpay payment API client.
 */

const BASE = '/api'

export async function getPaymentConfig() {
  const res = await fetch(`${BASE}/payments/config`)
  if (!res.ok) throw new Error('Failed to load payment config')
  return res.json()
}

export async function createPaymentOrder(registrationId) {
  const res = await fetch(`${BASE}/payments/create-order`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ registrationId }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.error || 'Failed to create payment order')
  }
  return res.json()
}

export async function verifyPayment({
  registrationId,
  razorpay_order_id,
  razorpay_payment_id,
  razorpay_signature,
}) {
  const res = await fetch(`${BASE}/payments/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      registrationId,
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.error || 'Payment verification failed')
  }
  return res.json()
}

export async function getAdminPayments(role) {
  const res = await fetch(`${BASE}/admin/payments`, {
    headers: role ? { 'X-User-Role': role } : {},
  })
  if (!res.ok) throw new Error('Failed to load payments')
  const data = await res.json()
  return data.payments || []
}
