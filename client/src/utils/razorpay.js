/**
 * Load Razorpay checkout script and open payment modal.
 */

export function loadRazorpayScript() {
  return new Promise((resolve, reject) => {
    if (window.Razorpay) {
      resolve()
      return
    }
    const script = document.createElement('script')
    script.src = 'https://checkout.razorpay.com/v1/checkout.js'
    script.async = true
    script.onload = () => resolve()
    script.onerror = () => reject(new Error('Failed to load Razorpay checkout'))
    document.body.appendChild(script)
  })
}

export async function openRazorpayCheckout({
  keyId,
  orderId,
  amount,
  currency,
  name,
  email,
  description,
  onSuccess,
  onDismiss,
}) {
  await loadRazorpayScript()
  return new Promise((resolve, reject) => {
    const options = {
      key: keyId,
      amount,
      currency: currency || 'INR',
      name: 'SE Events',
      description: description || 'Event registration fee',
      order_id: orderId,
      prefill: { name, email },
      theme: { color: '#0ea5e9' },
      handler(response) {
        onSuccess(response)
        resolve(response)
      },
      modal: {
        ondismiss() {
          if (onDismiss) onDismiss()
          reject(new Error('Payment cancelled'))
        },
      },
    }
    const rzp = new window.Razorpay(options)
    rzp.on('payment.failed', (response) => {
      reject(new Error(response.error?.description || 'Payment failed'))
    })
    rzp.open()
  })
}

export function formatInr(amount) {
  if (!amount && amount !== 0) return ''
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount)
}
