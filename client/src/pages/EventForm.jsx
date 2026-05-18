import { useNavigate, useParams } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { createEvent, updateEvent, getEventById } from '../api/events'
import { useNotifications } from '../context/NotificationContext'
import { useAuth } from '../context/AuthContext'

const TYPES = ['Hackathon', 'Workshop', 'Tech Talk']
const MODES = ['In-person', 'Online']

function toDatetimeLocal(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function formatDisplayDateTime(startAt, endAt) {
  if (!startAt) return { date: '', time: '' }
  const s = new Date(startAt)
  const date = s.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  let time = s.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
  if (endAt) {
    const e = new Date(endAt)
    time += ` – ${e.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`
  }
  return { date, time }
}

const defaultForm = {
  title: '',
  type: 'Tech Talk',
  description: '',
  requirements: '',
  date: '',
  time: '',
  venue: '',
  mode: 'In-person',
  banner: '',
  maxSlots: '10',
  startAt: '',
  endAt: '',
  spocName: '',
  spocContact: '',
  requiresPayment: false,
  amount: '',
  currency: 'INR',
}

export default function EventForm() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { addNotification } = useNotifications()
  const { user } = useAuth()
  const isEdit = Boolean(id)
  const [form, setForm] = useState(defaultForm)
  const [loading, setLoading] = useState(isEdit)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!isEdit) return
    getEventById(id)
      .then((ev) => setForm({
        title: ev.title || '',
        type: ev.type || 'Tech Talk',
        description: ev.description || '',
        requirements: ev.requirements || '',
        date: ev.date || '',
        time: ev.time || '',
        venue: ev.venue || '',
        mode: ev.mode || 'In-person',
        banner: ev.banner || '',
        maxSlots: String(ev.maxSlots || ev.slotsTotal || 10),
        startAt: toDatetimeLocal(ev.startAt),
        endAt: toDatetimeLocal(ev.endAt),
        spocName: ev.spocName || '',
        spocContact: ev.spocContact || '',
        requiresPayment: Boolean(ev.requiresPayment),
        amount: ev.amount ? String(ev.amount) : '',
        currency: ev.currency || 'INR',
      }))
      .catch(() => addNotification('Event not found', 'error'))
      .finally(() => setLoading(false))
  }, [id, isEdit, addNotification])

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.title.trim()) {
      addNotification('Title is required', 'error')
      return
    }
    if (!form.venue.trim()) {
      addNotification('Venue is required for clash checking', 'error')
      return
    }
    if (!form.startAt || !form.endAt) {
      addNotification('Start and end date/time are required', 'error')
      return
    }
    if (form.requiresPayment && (!form.amount || Number(form.amount) <= 0)) {
      addNotification('Enter a valid registration fee for paid events', 'error')
      return
    }
    const { date, time } = formatDisplayDateTime(form.startAt, form.endAt)
    const payload = {
      ...form,
      date,
      time,
      startAt: new Date(form.startAt).toISOString(),
      endAt: new Date(form.endAt).toISOString(),
      maxSlots: Number(form.maxSlots) || 0,
      requiresPayment: Boolean(form.requiresPayment),
      amount: form.requiresPayment ? Number(form.amount) : 0,
      currency: form.currency || 'INR',
    }
    setSubmitting(true)
    const opts = { role: user?.role }
    try {
      if (isEdit) {
        await updateEvent(id, payload, opts)
        addNotification('Event updated successfully')
        navigate(`/events/${id}`)
      } else {
        const created = await createEvent(payload, opts)
        addNotification('Event created successfully')
        navigate(`/events/${created.id}`)
      }
    } catch (err) {
      addNotification(err.message || 'Something went wrong', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <main className="min-h-[60vh]">
        <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="animate-pulse space-y-4">
            <div className="h-10 w-32 rounded bg-gray-200 dark:bg-gray-700" />
          </div>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-[60vh]">
      <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6 lg:px-8">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white sm:text-3xl">
          {isEdit ? 'Edit Event' : 'Create Event'}
        </h1>
        <p className="mt-2 text-gray-600 dark:text-gray-400">
          Venue clash is checked automatically when you save.
        </p>

        <form onSubmit={handleSubmit} className="mt-8 card p-6 space-y-6">
          <div>
            <label htmlFor="title" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Title *</label>
            <input id="title" name="title" type="text" required value={form.title} onChange={handleChange} className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 dark:border-gray-600 dark:bg-gray-800 dark:text-white" />
          </div>
          <div className="grid gap-6 sm:grid-cols-2">
            <div>
              <label htmlFor="type" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Type</label>
              <select id="type" name="type" value={form.type} onChange={handleChange} className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 dark:border-gray-600 dark:bg-gray-800 dark:text-white">
                {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="mode" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Mode</label>
              <select id="mode" name="mode" value={form.mode} onChange={handleChange} className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 dark:border-gray-600 dark:bg-gray-800 dark:text-white">
                {MODES.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="description" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Description</label>
            <textarea id="description" name="description" rows={3} value={form.description} onChange={handleChange} className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 dark:border-gray-600 dark:bg-gray-800 dark:text-white" />
          </div>
          <div>
            <label htmlFor="requirements" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Requirements (for participants)</label>
            <textarea id="requirements" name="requirements" rows={3} placeholder="e.g. Laptop, ID card, prior knowledge..." value={form.requirements} onChange={handleChange} className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 dark:border-gray-600 dark:bg-gray-800 dark:text-white" />
          </div>
          <div className="grid gap-6 sm:grid-cols-2">
            <div>
              <label htmlFor="startAt" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Start *</label>
              <input id="startAt" name="startAt" type="datetime-local" required value={form.startAt} onChange={handleChange} className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 dark:border-gray-600 dark:bg-gray-800 dark:text-white" />
            </div>
            <div>
              <label htmlFor="endAt" className="block text-sm font-medium text-gray-700 dark:text-gray-300">End *</label>
              <input id="endAt" name="endAt" type="datetime-local" required value={form.endAt} onChange={handleChange} className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 dark:border-gray-600 dark:bg-gray-800 dark:text-white" />
            </div>
          </div>
          <div>
            <label htmlFor="venue" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Venue *</label>
            <input id="venue" name="venue" type="text" required placeholder="e.g. Auditorium, Block C" value={form.venue} onChange={handleChange} className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 dark:border-gray-600 dark:bg-gray-800 dark:text-white" />
          </div>
          <div>
            <label htmlFor="maxSlots" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Max slots *</label>
            <input id="maxSlots" name="maxSlots" type="number" min="1" required value={form.maxSlots} onChange={handleChange} className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 dark:border-gray-600 dark:bg-gray-800 dark:text-white" />
            <p className="mt-1 text-xs text-gray-500">Registration closes when slots are full.</p>
          </div>
          <div className="rounded-lg border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800/50 space-y-4">
            <p className="text-sm font-medium text-gray-900 dark:text-white">Registration fee</p>
            <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
              <input
                type="checkbox"
                name="requiresPayment"
                checked={form.requiresPayment}
                onChange={handleChange}
                className="rounded border-gray-300"
              />
              Paid event (participants pay via Razorpay)
            </label>
            {form.requiresPayment && (
              <div>
                <label htmlFor="amount" className="block text-sm text-gray-600 dark:text-gray-400">Amount (INR) *</label>
                <input
                  id="amount"
                  name="amount"
                  type="number"
                  min="1"
                  step="1"
                  required={form.requiresPayment}
                  value={form.amount}
                  onChange={handleChange}
                  placeholder="e.g. 499"
                  className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 dark:border-gray-600 dark:bg-gray-800 dark:text-white"
                />
                <p className="mt-1 text-xs text-gray-500">Test mode only — use Razorpay test cards. No real money is charged.</p>
              </div>
            )}
          </div>
          <div className="rounded-lg border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800/50 space-y-4">
            <p className="text-sm font-medium text-gray-900 dark:text-white">SPOC (event contact)</p>
            <div>
              <label htmlFor="spocName" className="block text-sm text-gray-600 dark:text-gray-400">SPOC name</label>
              <input id="spocName" name="spocName" type="text" value={form.spocName} onChange={handleChange} className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 dark:border-gray-600 dark:bg-gray-800 dark:text-white" />
            </div>
            <div>
              <label htmlFor="spocContact" className="block text-sm text-gray-600 dark:text-gray-400">SPOC contact (phone / email)</label>
              <input id="spocContact" name="spocContact" type="text" value={form.spocContact} onChange={handleChange} className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 dark:border-gray-600 dark:bg-gray-800 dark:text-white" />
            </div>
          </div>
          <div>
            <label htmlFor="banner" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Banner URL (optional)</label>
            <input id="banner" name="banner" type="url" value={form.banner} onChange={handleChange} className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 dark:border-gray-600 dark:bg-gray-800 dark:text-white" />
          </div>
          <div className="flex gap-3 pt-2">
            <button type="submit" disabled={submitting} className="btn-primary disabled:opacity-60">
              {submitting ? 'Saving...' : isEdit ? 'Update Event' : 'Create Event'}
            </button>
            <button type="button" onClick={() => navigate(isEdit ? `/events/${id}` : '/events')} className="btn-secondary">Cancel</button>
          </div>
        </form>
      </div>
    </main>
  )
}
