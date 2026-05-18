import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { createSupportTicket, updateSupportTicket } from '../api/supportTickets'
import { useNotifications } from '../context/NotificationContext'

const STATUS_STYLES = {
  open: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-200',
  in_progress: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-200',
  resolved: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-200',
}

function StatusBadge({ status }) {
  const label = status === 'in_progress' ? 'In progress' : status.charAt(0).toUpperCase() + status.slice(1)
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${STATUS_STYLES[status] || STATUS_STYLES.open}`}>
      {label}
    </span>
  )
}

export function UserSupportPanel({ user, myRegs, events, tickets, onRefresh }) {
  const { addNotification } = useNotifications()
  const [form, setForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: '',
    registrationId: '',
    eventId: '',
    category: 'registration',
    issue: '',
  })
  const [submitting, setSubmitting] = useState(false)

  const handleRegChange = (regId) => {
    const reg = myRegs.find((r) => String(r.id) === regId)
    setForm((f) => ({
      ...f,
      registrationId: regId,
      eventId: reg ? String(reg.eventId) : f.eventId,
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.issue.trim()) {
      addNotification('Please describe your issue', 'error')
      return
    }
    setSubmitting(true)
    try {
      const reg = myRegs.find((r) => String(r.id) === form.registrationId)
      const ev = events.find((evItem) => String(evItem.id) === String(form.eventId))
      await createSupportTicket({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        registrationId: form.registrationId || null,
        eventId: form.eventId || null,
        eventTitle: reg?.eventTitle || ev?.title || '',
        category: form.category,
        issue: form.issue.trim(),
      })
      addNotification('Support ticket submitted. We will get back to you soon.')
      setForm((f) => ({ ...f, issue: '', phone: '' }))
      onRefresh?.()
    } catch (err) {
      addNotification(err.message || 'Could not submit ticket', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-8">
      <form onSubmit={handleSubmit} className="rounded-xl border p-5 dark:border-gray-700 space-y-4">
        <h3 className="font-semibold text-gray-900 dark:text-white">Raise a support request</h3>
        <p className="text-sm text-gray-500">Questions about registrations, venue, or event-related issues.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="text-sm font-medium">Name</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              className="mt-1 w-full rounded-lg border px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-800"
            />
          </div>
          <div>
            <label className="text-sm font-medium">Email (Gmail)</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              className="mt-1 w-full rounded-lg border px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-800"
            />
          </div>
          <div>
            <label className="text-sm font-medium">Contact number</label>
            <input
              type="tel"
              value={form.phone}
              onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              placeholder="+91 ..."
              className="mt-1 w-full rounded-lg border px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-800"
            />
          </div>
          <div>
            <label className="text-sm font-medium">Category</label>
            <select
              value={form.category}
              onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
              className="mt-1 w-full rounded-lg border px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-800"
            >
              <option value="registration">Registration</option>
              <option value="venue">Venue</option>
              <option value="general">General / other</option>
            </select>
          </div>
          <div>
            <label className="text-sm font-medium">Registration ID (optional)</label>
            <select
              value={form.registrationId}
              onChange={(e) => handleRegChange(e.target.value)}
              className="mt-1 w-full rounded-lg border px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-800"
            >
              <option value="">— None —</option>
              {myRegs.map((r) => (
                <option key={r.id} value={r.id}>
                  #{r.id} — {r.eventTitle}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="text-sm font-medium">Event (optional)</label>
            <select
              value={form.eventId}
              onChange={(e) => setForm((f) => ({ ...f, eventId: e.target.value }))}
              className="mt-1 w-full rounded-lg border px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-800"
            >
              <option value="">— Select event —</option>
              {events.map((ev) => (
                <option key={ev.id} value={ev.id}>{ev.title}</option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label className="text-sm font-medium">Describe your issue</label>
          <textarea
            required
            rows={4}
            value={form.issue}
            onChange={(e) => setForm((f) => ({ ...f, issue: e.target.value }))}
            placeholder="e.g. Wrong venue on confirmation, payment not reflected..."
            className="mt-1 w-full rounded-lg border px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-800"
          />
        </div>
        <button type="submit" disabled={submitting} className="btn-primary text-sm">
          {submitting ? 'Submitting...' : 'Submit ticket'}
        </button>
      </form>

      <div>
        <h3 className="font-semibold text-gray-900 dark:text-white mb-4">My tickets</h3>
        {tickets.length === 0 ? (
          <p className="text-sm text-gray-500">No support tickets yet.</p>
        ) : (
          <ul className="space-y-4">
            {tickets.map((t) => (
              <li key={t.id} className="rounded-xl border p-4 dark:border-gray-700">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-medium">Ticket #{t.id}</p>
                  <StatusBadge status={t.status} />
                </div>
                <p className="mt-1 text-sm text-gray-500 capitalize">{t.category} · {new Date(t.createdAt).toLocaleString()}</p>
                {t.eventTitle && (
                  <p className="text-sm mt-1">
                    Event:{' '}
                    {t.eventId ? (
                      <Link to={`/events/${t.eventId}`} className="text-primary-600 hover:underline">{t.eventTitle}</Link>
                    ) : (
                      t.eventTitle
                    )}
                  </p>
                )}
                {t.registrationId && <p className="text-xs text-gray-500">Registration ID: {t.registrationId}</p>}
                <p className="mt-2 text-sm text-gray-700 dark:text-gray-300">{t.issue}</p>
                {t.adminReply && (
                  <div className="mt-3 rounded-lg bg-primary-50 p-3 dark:bg-primary-900/20">
                    <p className="text-xs font-semibold text-primary-700 dark:text-primary-300">Admin reply</p>
                    <p className="text-sm mt-1">{t.adminReply}</p>
                  </div>
                )}
                {t.spoc && (
                  <div className="mt-3 rounded-lg bg-gray-50 p-3 dark:bg-gray-800/50 text-sm">
                    <p className="font-medium">Your SPOC contact</p>
                    <p>{t.spoc.name}</p>
                    {t.spoc.email && (
                      <p><a href={`mailto:${t.spoc.email}`} className="text-primary-600">{t.spoc.email}</a></p>
                    )}
                    {t.spoc.phone && (
                      <p><a href={`tel:${t.spoc.phone}`} className="text-primary-600">{t.spoc.phone}</a></p>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

export function AdminSupportPanel({ tickets, spocPresets, role, onRefresh }) {
  const { addNotification } = useNotifications()
  const [filter, setFilter] = useState('all')
  const [selectedId, setSelectedId] = useState(null)
  const [reply, setReply] = useState('')
  const [status, setStatus] = useState('open')
  const [spoc, setSpoc] = useState({ name: '', email: '', phone: '' })
  const [saving, setSaving] = useState(false)

  const filtered = tickets.filter((t) => {
    if (filter === 'open') return t.status === 'open' || t.status === 'in_progress'
    if (filter === 'resolved') return t.status === 'resolved'
    return true
  })

  const selectTicket = (t) => {
    setSelectedId(t.id)
    setReply(t.adminReply || '')
    setStatus(t.status || 'open')
    setSpoc(t.spoc || { name: '', email: '', phone: '' })
  }

  const selected = filtered.find((t) => String(t.id) === String(selectedId)) || filtered[0]

  useEffect(() => {
    if (!selectedId && filtered[0]) selectTicket(filtered[0])
  }, [filter, tickets.length])

  useEffect(() => {
    const t = tickets.find((x) => String(x.id) === String(selectedId))
    if (t) {
      setReply(t.adminReply || '')
      setStatus(t.status || 'open')
      setSpoc(t.spoc || { name: '', email: '', phone: '' })
    }
  }, [tickets, selectedId])

  const handleSave = async () => {
    if (!selected) return
    setSaving(true)
    try {
      await updateSupportTicket(
        selected.id,
        {
          status,
          adminReply: reply,
          spoc: spoc.name || spoc.email || spoc.phone ? spoc : null,
        },
        role,
      )
      addNotification('Ticket updated')
      onRefresh?.()
    } catch (err) {
      addNotification(err.message || 'Update failed', 'error')
    } finally {
      setSaving(false)
    }
  }

  const applyPreset = (idx) => {
    const preset = spocPresets[idx]
    if (preset) setSpoc({ ...preset })
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {['all', 'open', 'resolved'].map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium capitalize ${
              filter === f ? 'bg-primary-600 text-white' : 'bg-gray-100 dark:bg-gray-700'
            }`}
          >
            {f === 'all' ? 'All' : f}
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="overflow-x-auto rounded-xl border dark:border-gray-700 max-h-[420px] overflow-y-auto">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-gray-50 dark:bg-gray-800">
              <tr className="border-b dark:border-gray-700">
                <th className="px-3 py-2 text-left">Name</th>
                <th className="px-3 py-2 text-left">Gmail</th>
                <th className="px-3 py-2 text-left">Reg ID</th>
                <th className="px-3 py-2 text-left">Contact</th>
                <th className="px-3 py-2 text-left">Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-3 py-6 text-center text-gray-500">No tickets</td>
                </tr>
              ) : (
                filtered.map((t) => (
                  <tr
                    key={t.id}
                    onClick={() => selectTicket(t)}
                    className={`border-b cursor-pointer dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800/50 ${
                      String(selected?.id) === String(t.id) ? 'bg-primary-50 dark:bg-primary-900/20' : ''
                    }`}
                  >
                    <td className="px-3 py-2 font-medium">{t.name}</td>
                    <td className="px-3 py-2 text-gray-600 dark:text-gray-400">{t.email}</td>
                    <td className="px-3 py-2">{t.registrationId || '—'}</td>
                    <td className="px-3 py-2">{t.phone || '—'}</td>
                    <td className="px-3 py-2"><StatusBadge status={t.status} /></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {selected ? (
          <div className="rounded-xl border p-4 dark:border-gray-700 space-y-4">
            <h3 className="font-semibold">Ticket #{selected.id}</h3>
            <p className="text-sm"><span className="text-gray-500">Issue:</span> {selected.issue}</p>
            <p className="text-sm text-gray-500 capitalize">Category: {selected.category}</p>
            {selected.eventTitle && <p className="text-sm">Event: {selected.eventTitle}</p>}

            <div>
              <label className="text-sm font-medium">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="mt-1 w-full rounded-lg border px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-800"
              >
                <option value="open">Open</option>
                <option value="in_progress">In progress</option>
                <option value="resolved">Resolved</option>
              </select>
            </div>

            <div>
              <label className="text-sm font-medium">Admin reply</label>
              <textarea
                rows={3}
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                className="mt-1 w-full rounded-lg border px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-800"
                placeholder="Reply visible to the user..."
              />
            </div>

            <div>
              <label className="text-sm font-medium">Assign SPOC</label>
              <div className="mt-1 flex flex-wrap gap-2">
                {spocPresets.map((p, i) => (
                  <button key={p.email} type="button" onClick={() => applyPreset(i)} className="btn-secondary text-xs py-1 px-2">
                    {p.name}
                  </button>
                ))}
              </div>
              <div className="mt-2 grid gap-2 sm:grid-cols-3">
                <input
                  placeholder="SPOC name"
                  value={spoc.name}
                  onChange={(e) => setSpoc((s) => ({ ...s, name: e.target.value }))}
                  className="rounded-lg border px-2 py-1.5 text-sm dark:border-gray-600 dark:bg-gray-800"
                />
                <input
                  placeholder="SPOC email"
                  value={spoc.email}
                  onChange={(e) => setSpoc((s) => ({ ...s, email: e.target.value }))}
                  className="rounded-lg border px-2 py-1.5 text-sm dark:border-gray-600 dark:bg-gray-800"
                />
                <input
                  placeholder="SPOC phone"
                  value={spoc.phone}
                  onChange={(e) => setSpoc((s) => ({ ...s, phone: e.target.value }))}
                  className="rounded-lg border px-2 py-1.5 text-sm dark:border-gray-600 dark:bg-gray-800"
                />
              </div>
            </div>

            <button type="button" onClick={handleSave} disabled={saving} className="btn-primary text-sm">
              {saving ? 'Saving...' : 'Save changes'}
            </button>
          </div>
        ) : (
          <p className="text-sm text-gray-500">Select a ticket to manage.</p>
        )}
      </div>
    </div>
  )
}
