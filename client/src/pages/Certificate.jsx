import { useParams, Link } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { getRegistrationById } from '../api/registrations'
import { getEventById } from '../api/events'

export default function Certificate() {
  const { regId } = useParams()
  const [reg, setReg] = useState(null)
  const [event, setEvent] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!regId) {
      setLoading(false)
      return
    }
    getRegistrationById(regId)
      .then((r) => {
        if (!r.attendanceApproved) {
          setError('Certificate is not available yet. Attendance must be approved by admin.')
          setLoading(false)
          return
        }
        setReg(r)
        return getEventById(r.eventId).then(setEvent)
      })
      .catch(() => setError('Registration not found.'))
      .finally(() => setLoading(false))
  }, [regId])

  const handlePrint = () => window.print()

  if (loading) {
    return (
      <main className="min-h-[60vh] flex items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary-500 border-t-transparent" />
      </main>
    )
  }

  if (error || !reg) {
    return (
      <main className="min-h-[60vh] px-4 py-12 text-center">
        <p className="text-gray-600 dark:text-gray-400">{error || 'Not found'}</p>
        <Link to="/dashboard" className="btn-primary mt-4 inline-block">Back to Dashboard</Link>
      </main>
    )
  }

  const issued = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })

  return (
    <main className="min-h-[60vh] px-4 py-12 print:py-0">
      <div className="mx-auto max-w-3xl print:max-w-none">
        <div className="mb-6 flex gap-3 print:hidden">
          <button type="button" onClick={handlePrint} className="btn-primary">
            Print / Save as PDF
          </button>
          <Link to="/dashboard" className="btn-secondary">Dashboard</Link>
        </div>

        <div
          id="certificate"
          className="rounded-xl border-4 border-primary-600 bg-white p-10 text-center shadow-lg dark:bg-gray-900 print:border-primary-800 print:shadow-none"
        >
          <p className="font-mono text-sm uppercase tracking-widest text-primary-600">SE Events</p>
          <h1 className="mt-6 font-serif text-3xl font-bold text-gray-900 dark:text-white">Certificate of Participation</h1>
          <p className="mt-8 text-gray-600 dark:text-gray-300">This is to certify that</p>
          <p className="mt-4 text-2xl font-bold text-gray-900 dark:text-white">{reg.name}</p>
          <p className="mt-6 text-gray-600 dark:text-gray-300">has successfully participated in</p>
          <p className="mt-2 text-xl font-semibold text-primary-700 dark:text-primary-400">{event?.title || reg.eventTitle}</p>
          {event?.date && <p className="mt-2 text-gray-500">{event.date}</p>}
          <p className="mt-10 text-sm text-gray-500">Issued on {issued}</p>
          <p className="mt-2 text-xs text-gray-400">Registration ID: {reg.id}</p>
        </div>
      </div>
    </main>
  )
}
