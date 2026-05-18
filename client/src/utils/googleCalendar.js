/**
 * Build Google Calendar "Add event" URL (no API key required).
 */
export function getGoogleCalendarUrl(event) {
  const title = encodeURIComponent(event.title || 'Event')
  const details = encodeURIComponent(event.description || '')
  const location = encodeURIComponent(event.venue || event.mode || '')
  let dates = ''
  if (event.startAt && event.endAt) {
    const fmt = (iso) => {
      const d = new Date(iso)
      return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
    }
    dates = `${fmt(event.startAt)}/${fmt(event.endAt)}`
  }
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: event.title || 'Event',
    details: event.description || '',
    location: event.venue || '',
  })
  if (dates) params.set('dates', dates)
  return `https://calendar.google.com/calendar/render?${params.toString()}`
}
