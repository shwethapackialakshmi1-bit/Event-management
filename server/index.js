/**
 * SE Event Management backend.
 * File-based storage: events.json, registrations.json, users.json.
 */

import dotenv from 'dotenv'
import express from 'express'
import cors from 'cors'
import crypto from 'crypto'
import Razorpay from 'razorpay'
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const envPath = join(__dirname, '.env')
const alternateEnvPaths = [
  join(__dirname, 'server.env'),
  join(__dirname, '..', 'server.env'),
]

function loadEnvFiles() {
  const loadedFrom = []
  if (existsSync(envPath)) {
    dotenv.config({ path: envPath })
    loadedFrom.push(envPath)
  }
  for (const altPath of alternateEnvPaths) {
    if (!existsSync(altPath)) continue
    dotenv.config({ path: altPath, override: true })
    loadedFrom.push(altPath)
    if (!existsSync(envPath)) {
      console.warn(
        `Found ${altPath} but dotenv expects server/.env — copy or rename to server/.env and restart`,
      )
    }
    break
  }
  return loadedFrom
}

loadEnvFiles()

function maskSecret(value, visibleTail = 4) {
  const s = String(value || '').trim()
  if (!s) return '(empty)'
  if (s.length <= visibleTail) return '****'
  return `***${s.slice(-visibleTail)}`
}
const dataDir = join(__dirname, 'data')
const eventsPath = join(dataDir, 'events.json')
const registrationsPath = join(dataDir, 'registrations.json')
const usersPath = join(dataDir, 'users.json')
const reviewsPath = join(dataDir, 'reviews.json')
const supportTicketsPath = join(dataDir, 'support-tickets.json')

const MOCK_SPOC_PRESETS = [
  { name: 'Priya Sharma', email: 'priya.spoc@se-events.test', phone: '+91 98765 43210' },
  { name: 'Rahul Verma', email: 'rahul.spoc@se-events.test', phone: '+91 91234 56789' },
  { name: 'SE Help Desk', email: 'helpdesk@se-events.test', phone: '+91 1800-000-SE01' },
]

function hashPassword(password) {
  return crypto.createHash('sha256').update(String(password)).digest('hex')
}

const RAZORPAY_KEY_ID = (process.env.RAZORPAY_KEY_ID || '').trim()
const RAZORPAY_KEY_SECRET = (process.env.RAZORPAY_KEY_SECRET || '').trim()

const PLACEHOLDER_KEY_IDS = new Set([
  '',
  'rzp_test_xxxxxxxxxxxx',
  'your_test_key_id_here',
])
const PLACEHOLDER_SECRETS = new Set([
  '',
  'your_test_key_secret_here',
])

function razorpayConfigured() {
  if (!RAZORPAY_KEY_ID || !RAZORPAY_KEY_SECRET) return false
  if (PLACEHOLDER_KEY_IDS.has(RAZORPAY_KEY_ID) || PLACEHOLDER_SECRETS.has(RAZORPAY_KEY_SECRET)) return false
  return true
}

function getRazorpay() {
  if (!razorpayConfigured()) return null
  return new Razorpay({ key_id: RAZORPAY_KEY_ID, key_secret: RAZORPAY_KEY_SECRET })
}

function eventRequiresPayment(event) {
  return Boolean(event.requiresPayment) && Number(event.amount) > 0
}

function amountInPaise(event) {
  return Math.round(Number(event.amount) * 100)
}

function paymentFieldsForEvent(body, existing = {}) {
  const requiresPayment = Boolean(body.requiresPayment ?? existing.requiresPayment)
  const currency = (body.currency ?? existing.currency ?? 'INR').toUpperCase()
  let amount = Math.max(0, Number(body.amount ?? existing.amount ?? 0) || 0)
  if (!requiresPayment) amount = 0
  return { requiresPayment: requiresPayment && amount > 0, amount, currency }
}

const app = express()
const PORT = process.env.PORT || 3001

app.use(cors())
// Allow larger JSON payloads (e.g. base64 banner images)
app.use(express.json({ limit: '10mb' }))

function ensureDataDir() {
  if (!existsSync(dataDir)) mkdirSync(dataDir, { recursive: true })
}

function loadEvents() {
  ensureDataDir()
  try {
    if (!existsSync(eventsPath)) return []
    const raw = readFileSync(eventsPath, 'utf-8')
    return JSON.parse(raw)
  } catch {
    return []
  }
}

function saveEvents(events) {
  ensureDataDir()
  writeFileSync(eventsPath, JSON.stringify(events, null, 2), 'utf-8')
}

function loadRegistrations() {
  ensureDataDir()
  try {
    if (!existsSync(registrationsPath)) return []
    const raw = readFileSync(registrationsPath, 'utf-8')
    return JSON.parse(raw)
  } catch {
    return []
  }
}

function saveRegistrations(registrations) {
  ensureDataDir()
  writeFileSync(registrationsPath, JSON.stringify(registrations, null, 2), 'utf-8')
}

function loadUsers() {
  ensureDataDir()
  try {
    if (!existsSync(usersPath)) return []
    const raw = readFileSync(usersPath, 'utf-8')
    return JSON.parse(raw)
  } catch {
    return []
  }
}

function saveUsers(users) {
  ensureDataDir()
  writeFileSync(usersPath, JSON.stringify(users, null, 2), 'utf-8')
}

function loadReviews() {
  ensureDataDir()
  try {
    if (!existsSync(reviewsPath)) return []
    const raw = readFileSync(reviewsPath, 'utf-8')
    return JSON.parse(raw)
  } catch {
    return []
  }
}

function saveReviews(reviews) {
  ensureDataDir()
  writeFileSync(reviewsPath, JSON.stringify(reviews, null, 2), 'utf-8')
}

function loadSupportTickets() {
  ensureDataDir()
  try {
    if (!existsSync(supportTicketsPath)) return []
    const raw = readFileSync(supportTicketsPath, 'utf-8')
    return JSON.parse(raw)
  } catch {
    return []
  }
}

function saveSupportTickets(tickets) {
  ensureDataDir()
  writeFileSync(supportTicketsPath, JSON.stringify(tickets, null, 2), 'utf-8')
}

function ensureAdminExists() {
  let users = loadUsers()
  const legacyAdmin = users.find((u) => u.email?.toLowerCase() === 'admin@example.com')
  if (legacyAdmin) {
    legacyAdmin.email = 'admin@gmail.com'
    saveUsers(users)
    console.log('Migrated admin email: admin@example.com → admin@gmail.com')
  }
  if (!users.some((u) => u.role === 'admin')) {
    const maxId = users.reduce((acc, u) => Math.max(acc, Number(u.id) || 0), 0)
    const admin = {
      id: String(maxId + 1),
      name: 'Admin',
      email: 'admin@gmail.com',
      passwordHash: hashPassword('admin123'),
      role: 'admin',
      createdAt: new Date().toISOString(),
    }
    users.push(admin)
    saveUsers(users)
    console.log('Created default admin: admin@gmail.com / admin123')
  }
}
ensureAdminExists()

// Require admin role for write operations (client sends X-User-Role when logged in)
function requireAdmin(req, res, next) {
  const role = req.get('X-User-Role') || ''
  if (role !== 'admin') return res.status(403).json({ error: 'Admin access required' })
  next()
}

function countRegsForEvent(regs, eventId) {
  return regs.filter((r) => String(r.eventId) === String(eventId)).length
}

function enrichEvent(event, regs) {
  const filled = countRegsForEvent(regs, event.id)
  const maxSlots = Number(event.maxSlots) || 0
  const slotsFull = maxSlots > 0 && filled >= maxSlots
  return {
    ...event,
    slotsFilled: filled,
    slotsTotal: maxSlots,
    slotsFull,
    registrationCount: filled,
  }
}

function checkVenueClash(events, venue, startAt, endAt, excludeId = null) {
  const v = (venue || '').trim().toLowerCase()
  if (!v || !startAt || !endAt) return null
  const start = new Date(startAt).getTime()
  const end = new Date(endAt).getTime()
  if (Number.isNaN(start) || Number.isNaN(end) || end <= start) {
    return { error: 'End time must be after start time' }
  }
  for (const e of events) {
    if (excludeId && String(e.id) === String(excludeId)) continue
    if ((e.venue || '').trim().toLowerCase() !== v) continue
    if (!e.startAt || !e.endAt) continue
    const es = new Date(e.startAt).getTime()
    const ee = new Date(e.endAt).getTime()
    if (start < ee && end > es) {
      return {
        error: `This venue is already booked at that time for "${e.title}" (${e.date || ''} ${e.time || ''}).`,
        conflictingEvent: { id: e.id, title: e.title },
      }
    }
  }
  return null
}

function eventFieldsFromBody(body, existing = {}) {
  return {
    title: body.title ?? existing.title ?? 'Untitled Event',
    type: body.type ?? existing.type ?? 'Tech Talk',
    description: body.description ?? existing.description ?? '',
    date: body.date ?? existing.date ?? '',
    time: body.time ?? existing.time ?? '',
    venue: body.venue ?? existing.venue ?? '',
    mode: body.mode ?? existing.mode ?? 'In-person',
    banner: body.banner ?? existing.banner ?? '',
    requirements: body.requirements ?? existing.requirements ?? '',
    maxSlots: Math.max(0, Number(body.maxSlots ?? existing.maxSlots ?? 0) || 0),
    startAt: body.startAt ?? existing.startAt ?? '',
    endAt: body.endAt ?? existing.endAt ?? '',
    spocName: body.spocName ?? existing.spocName ?? '',
    spocContact: body.spocContact ?? existing.spocContact ?? '',
    ...paymentFieldsForEvent(body, existing),
  }
}

function registrationResponse(reg, event) {
  const paid = eventRequiresPayment(event)
  return {
    ...reg,
    requiresPayment: paid && reg.paymentStatus === 'pending',
    paymentAmount: paid ? Number(event.amount) : 0,
    paymentCurrency: event.currency || 'INR',
  }
}

// ——— Health ———
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'SE Event Management API' })
})

// ——— Auth (members database) ———
app.post('/api/auth/signup', (req, res) => {
  const body = req.body || {}
  const name = (body.name || '').trim()
  const email = (body.email || '').trim().toLowerCase()
  const password = String(body.password || '')
  if (!name || !email || !password) return res.status(400).json({ error: 'Name, email and password are required' })
  if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters' })
  const users = loadUsers()
  if (users.some((u) => u.email.toLowerCase() === email)) return res.status(400).json({ error: 'Email already registered' })
  const maxId = users.reduce((acc, u) => Math.max(acc, Number(u.id) || 0), 0)
  const newUser = {
    id: String(maxId + 1),
    name,
    email,
    passwordHash: hashPassword(password),
    role: 'member',
    createdAt: new Date().toISOString(),
  }
  users.push(newUser)
  saveUsers(users)
  const { passwordHash, ...user } = newUser
  res.status(201).json({ user: { ...user, passwordHash: undefined } })
})

app.post('/api/auth/login', (req, res) => {
  const body = req.body || {}
  const email = (body.email || '').trim().toLowerCase()
  const password = String(body.password || '')
  if (!email || !password) return res.status(400).json({ error: 'Email and password are required' })
  const users = loadUsers()
  const found = users.find((u) => u.email.toLowerCase() === email)
  if (!found || found.passwordHash !== hashPassword(password)) return res.status(401).json({ error: 'Invalid email or password' })
  const { passwordHash, ...user } = found
  res.json({ user: { ...user, passwordHash: undefined } })
})

// ——— Events CRUD ———
app.get('/api/events', (req, res) => {
  const events = loadEvents()
  const regs = loadRegistrations()
  res.json({ events: events.map((e) => enrichEvent(e, regs)) })
})

app.get('/api/events/:id', (req, res) => {
  const events = loadEvents()
  const event = events.find((e) => String(e.id) === String(req.params.id))
  if (!event) return res.status(404).json({ error: 'Event not found' })
  const regs = loadRegistrations()
  res.json(enrichEvent(event, regs))
})

app.post('/api/events', requireAdmin, (req, res) => {
  const events = loadEvents()
  const body = req.body || {}
  const fields = eventFieldsFromBody(body)
  const clash = checkVenueClash(events, fields.venue, fields.startAt, fields.endAt)
  if (clash) return res.status(409).json(clash)
  const maxId = events.reduce((acc, e) => Math.max(acc, Number(e.id) || 0), 0)
  const newEvent = { id: String(maxId + 1), ...fields }
  events.push(newEvent)
  saveEvents(events)
  res.status(201).json(enrichEvent(newEvent, loadRegistrations()))
})

app.put('/api/events/:id', requireAdmin, (req, res) => {
  const events = loadEvents()
  const idx = events.findIndex((e) => String(e.id) === String(req.params.id))
  if (idx === -1) return res.status(404).json({ error: 'Event not found' })
  const body = req.body || {}
  const fields = eventFieldsFromBody(body, events[idx])
  const clash = checkVenueClash(events, fields.venue, fields.startAt, fields.endAt, req.params.id)
  if (clash) return res.status(409).json(clash)
  const updated = { ...events[idx], ...fields }
  events[idx] = updated
  saveEvents(events)
  res.json(enrichEvent(updated, loadRegistrations()))
})

app.delete('/api/events/:id', requireAdmin, (req, res) => {
  const events = loadEvents()
  const filtered = events.filter((e) => String(e.id) !== String(req.params.id))
  if (filtered.length === events.length) return res.status(404).json({ error: 'Event not found' })
  saveEvents(filtered)
  const regs = loadRegistrations().filter((r) => String(r.eventId) !== String(req.params.id))
  saveRegistrations(regs)
  res.status(204).send()
})

// ——— Registrations ———
app.get('/api/registrations', (req, res) => {
  const eventId = req.query.eventId
  let list = loadRegistrations()
  if (eventId) list = list.filter((r) => String(r.eventId) === String(eventId))
  res.json({ registrations: list })
})

app.post('/api/events/:id/registrations', (req, res) => {
  const events = loadEvents()
  const event = events.find((e) => String(e.id) === String(req.params.id))
  if (!event) return res.status(404).json({ error: 'Event not found' })
  const body = req.body || {}
  const name = (body.name || '').trim()
  const email = (body.email || '').trim().toLowerCase()
  if (!name || !email) return res.status(400).json({ error: 'Name and email are required' })
  const regs = loadRegistrations()
  const filled = countRegsForEvent(regs, req.params.id)
  const maxSlots = Number(event.maxSlots) || 0
  if (maxSlots > 0 && filled >= maxSlots) {
    return res.status(400).json({ error: 'All slots are filled. Registration is closed for this event.' })
  }
  if (regs.some((r) => String(r.eventId) === String(req.params.id) && r.email.toLowerCase() === email)) {
    return res.status(400).json({ error: 'You are already registered for this event with this email.' })
  }
  const maxId = regs.reduce((acc, r) => Math.max(acc, Number(r.id) || 0), 0)
  const paidEvent = eventRequiresPayment(event)
  if (paidEvent && !razorpayConfigured()) {
    return res.status(503).json({
      error: 'Payment gateway is not configured. Add your Razorpay TEST keys to server/.env (see .env.example) and restart the server.',
    })
  }
  const newReg = {
    id: String(maxId + 1),
    eventId: String(req.params.id),
    eventTitle: event.title,
    name,
    email,
    phone: (body.phone || '').trim() || undefined,
    attended: false,
    attendanceApproved: false,
    paymentStatus: paidEvent ? 'pending' : 'not_required',
    paymentAmount: paidEvent ? Number(event.amount) : 0,
    paymentCurrency: event.currency || 'INR',
    razorpayOrderId: null,
    razorpayPaymentId: null,
    createdAt: new Date().toISOString(),
  }
  regs.push(newReg)
  saveRegistrations(regs)
  res.status(201).json(registrationResponse(newReg, event))
})

app.get('/api/registrations/:id', (req, res) => {
  const regs = loadRegistrations()
  const reg = regs.find((r) => String(r.id) === String(req.params.id))
  if (!reg) return res.status(404).json({ error: 'Registration not found' })
  res.json(reg)
})

app.patch('/api/registrations/:id', requireAdmin, (req, res) => {
  const regs = loadRegistrations()
  const idx = regs.findIndex((r) => String(r.id) === String(req.params.id))
  if (idx === -1) return res.status(404).json({ error: 'Registration not found' })
  const body = req.body || {}
  if (body.attended !== undefined) regs[idx].attended = Boolean(body.attended)
  if (body.attendanceApproved !== undefined) {
    regs[idx].attendanceApproved = Boolean(body.attendanceApproved)
    if (regs[idx].attendanceApproved && !regs[idx].attended) regs[idx].attended = true
  }
  saveRegistrations(regs)
  res.json(regs[idx])
})

app.delete('/api/registrations/:id', (req, res) => {
  const regs = loadRegistrations()
  const filtered = regs.filter((r) => String(r.id) !== String(req.params.id))
  if (filtered.length === regs.length) return res.status(404).json({ error: 'Registration not found' })
  saveRegistrations(filtered)
  res.status(204).send()
})

// ——— Razorpay payments ———
app.get('/api/payments/config', (req, res) => {
  res.json({
    keyId: RAZORPAY_KEY_ID || null,
    configured: razorpayConfigured(),
  })
})

app.post('/api/payments/create-order', async (req, res) => {
  const razorpay = getRazorpay()
  if (!razorpay) {
    return res.status(503).json({ error: 'Razorpay is not configured on the server' })
  }
  const registrationId = String(req.body?.registrationId || '')
  if (!registrationId) return res.status(400).json({ error: 'registrationId is required' })

  const regs = loadRegistrations()
  const idx = regs.findIndex((r) => String(r.id) === registrationId)
  if (idx === -1) return res.status(404).json({ error: 'Registration not found' })

  const reg = regs[idx]
  const events = loadEvents()
  const event = events.find((e) => String(e.id) === String(reg.eventId))
  if (!event) return res.status(404).json({ error: 'Event not found' })
  if (!eventRequiresPayment(event)) {
    return res.status(400).json({ error: 'This event does not require payment' })
  }
  if (reg.paymentStatus === 'paid') {
    return res.status(400).json({ error: 'Payment already completed' })
  }

  const amountPaise = amountInPaise(event)
  try {
    const order = await razorpay.orders.create({
      amount: amountPaise,
      currency: event.currency || 'INR',
      receipt: `reg_${reg.id}_${Date.now()}`,
      notes: { registrationId: reg.id, eventId: event.id, eventTitle: event.title },
    })
    regs[idx].razorpayOrderId = order.id
    regs[idx].paymentStatus = 'pending'
    saveRegistrations(regs)
    res.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: RAZORPAY_KEY_ID,
      registration: registrationResponse(regs[idx], event),
    })
  } catch (err) {
    console.error('Razorpay order error:', err)
    res.status(500).json({ error: err.message || 'Failed to create payment order' })
  }
})

app.post('/api/payments/verify', (req, res) => {
  if (!razorpayConfigured()) {
    return res.status(503).json({ error: 'Razorpay is not configured on the server' })
  }
  const {
    registrationId,
    razorpay_order_id: orderId,
    razorpay_payment_id: paymentId,
    razorpay_signature: signature,
  } = req.body || {}
  if (!registrationId || !orderId || !paymentId || !signature) {
    return res.status(400).json({ error: 'Missing payment verification fields' })
  }

  const expected = crypto
    .createHmac('sha256', RAZORPAY_KEY_SECRET)
    .update(`${orderId}|${paymentId}`)
    .digest('hex')
  if (expected !== signature) {
    return res.status(400).json({ error: 'Invalid payment signature' })
  }

  const regs = loadRegistrations()
  const idx = regs.findIndex((r) => String(r.id) === String(registrationId))
  if (idx === -1) return res.status(404).json({ error: 'Registration not found' })

  const events = loadEvents()
  const event = events.find((e) => String(e.id) === String(regs[idx].eventId))
  regs[idx].paymentStatus = 'paid'
  regs[idx].razorpayOrderId = orderId
  regs[idx].razorpayPaymentId = paymentId
  regs[idx].paidAt = new Date().toISOString()
  saveRegistrations(regs)
  res.json({
    success: true,
    registration: registrationResponse(regs[idx], event || {}),
  })
})

app.get('/api/admin/payments', requireAdmin, (req, res) => {
  const regs = loadRegistrations()
  const events = loadEvents()
  const paidRegs = regs
    .filter((r) => r.paymentStatus && r.paymentStatus !== 'not_required')
    .map((r) => {
      const event = events.find((e) => String(e.id) === String(r.eventId))
      return {
        id: r.id,
        name: r.name,
        email: r.email,
        eventId: r.eventId,
        eventTitle: r.eventTitle,
        paymentStatus: r.paymentStatus,
        paymentAmount: r.paymentAmount ?? event?.amount,
        paymentCurrency: r.paymentCurrency || event?.currency || 'INR',
        razorpayOrderId: r.razorpayOrderId,
        razorpayPaymentId: r.razorpayPaymentId,
        paidAt: r.paidAt,
        createdAt: r.createdAt,
      }
    })
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
  res.json({ payments: paidRegs })
})

// ——— Reviews (after attended) ———
app.get('/api/reviews', (req, res) => {
  const eventId = req.query.eventId
  const email = (req.query.email || '').trim().toLowerCase()
  let list = loadReviews()
  if (eventId) list = list.filter((r) => String(r.eventId) === String(eventId))
  if (email) list = list.filter((r) => r.userEmail?.toLowerCase() === email)
  res.json({ reviews: list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)) })
})

app.post('/api/reviews', (req, res) => {
  const body = req.body || {}
  const registrationId = String(body.registrationId || '')
  const rating = Math.min(5, Math.max(1, Number(body.rating) || 0))
  const comment = (body.comment || '').trim()
  const userEmail = (body.userEmail || '').trim().toLowerCase()
  if (!registrationId || !rating || !userEmail) {
    return res.status(400).json({ error: 'Registration, rating (1–5), and email are required' })
  }
  const regs = loadRegistrations()
  const reg = regs.find((r) => String(r.id) === registrationId)
  if (!reg) return res.status(404).json({ error: 'Registration not found' })
  if (reg.email?.toLowerCase() !== userEmail) {
    return res.status(403).json({ error: 'You can only review your own registration' })
  }
  if (!reg.attended) {
    return res.status(400).json({ error: 'You can submit a review only after attending the event' })
  }
  const reviews = loadReviews()
  if (reviews.some((r) => String(r.registrationId) === registrationId)) {
    return res.status(400).json({ error: 'You have already reviewed this event' })
  }
  const maxId = reviews.reduce((acc, r) => Math.max(acc, Number(r.id) || 0), 0)
  const newReview = {
    id: String(maxId + 1),
    eventId: reg.eventId,
    eventTitle: reg.eventTitle,
    registrationId,
    userEmail,
    userName: reg.name,
    rating,
    comment,
    createdAt: new Date().toISOString(),
  }
  reviews.push(newReview)
  saveReviews(reviews)
  res.status(201).json(newReview)
})

app.get('/api/admin/reviews', requireAdmin, (req, res) => {
  const reviews = loadReviews().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
  res.json({ reviews })
})

// ——— Support tickets ———
const VALID_TICKET_STATUS = new Set(['open', 'in_progress', 'resolved'])
const VALID_TICKET_CATEGORIES = new Set(['registration', 'venue', 'general'])

app.get('/api/support/spoc-presets', (req, res) => {
  res.json({ presets: MOCK_SPOC_PRESETS })
})

app.post('/api/support-tickets', (req, res) => {
  const body = req.body || {}
  const name = (body.name || '').trim()
  const email = (body.email || '').trim().toLowerCase()
  const phone = (body.phone || '').trim()
  const issue = (body.issue || '').trim()
  const registrationId = String(body.registrationId || '').trim() || null
  const eventId = String(body.eventId || '').trim() || null
  const eventTitle = (body.eventTitle || '').trim()
  const category = VALID_TICKET_CATEGORIES.has(body.category) ? body.category : 'general'

  if (!name || !email || !issue) {
    return res.status(400).json({ error: 'Name, email, and issue description are required' })
  }

  const events = loadEvents()
  const regs = loadRegistrations()
  let resolvedEventId = eventId
  let resolvedEventTitle = eventTitle
  if (registrationId) {
    const reg = regs.find((r) => String(r.id) === registrationId)
    if (reg) {
      resolvedEventId = resolvedEventId || reg.eventId
      resolvedEventTitle = resolvedEventTitle || reg.eventTitle
    }
  }
  if (resolvedEventId && !resolvedEventTitle) {
    const ev = events.find((e) => String(e.id) === String(resolvedEventId))
    if (ev) resolvedEventTitle = ev.title
  }

  const tickets = loadSupportTickets()
  const maxId = tickets.reduce((acc, t) => Math.max(acc, Number(t.id) || 0), 0)
  const now = new Date().toISOString()
  const ticket = {
    id: String(maxId + 1),
    name,
    email,
    phone: phone || null,
    registrationId,
    eventId: resolvedEventId,
    eventTitle: resolvedEventTitle || null,
    category,
    issue,
    status: 'open',
    adminReply: '',
    spoc: null,
    createdAt: now,
    updatedAt: now,
  }
  tickets.push(ticket)
  saveSupportTickets(tickets)
  res.status(201).json(ticket)
})

app.get('/api/support-tickets', (req, res) => {
  const email = (req.query.email || '').trim().toLowerCase()
  if (!email) return res.status(400).json({ error: 'email query parameter is required' })
  const tickets = loadSupportTickets()
    .filter((t) => t.email?.toLowerCase() === email)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
  res.json({ tickets })
})

app.get('/api/admin/support-tickets', requireAdmin, (req, res) => {
  const statusFilter = (req.query.status || '').trim().toLowerCase()
  let tickets = loadSupportTickets().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
  if (statusFilter === 'open') {
    tickets = tickets.filter((t) => t.status === 'open' || t.status === 'in_progress')
  } else if (statusFilter === 'resolved') {
    tickets = tickets.filter((t) => t.status === 'resolved')
  }
  res.json({ tickets, spocPresets: MOCK_SPOC_PRESETS })
})

app.patch('/api/admin/support-tickets/:id', requireAdmin, (req, res) => {
  const tickets = loadSupportTickets()
  const idx = tickets.findIndex((t) => String(t.id) === String(req.params.id))
  if (idx === -1) return res.status(404).json({ error: 'Ticket not found' })

  const body = req.body || {}
  const ticket = tickets[idx]

  if (body.status !== undefined) {
    const status = String(body.status).toLowerCase()
    if (!VALID_TICKET_STATUS.has(status)) {
      return res.status(400).json({ error: 'Invalid status. Use open, in_progress, or resolved' })
    }
    ticket.status = status
  }
  if (body.adminReply !== undefined) ticket.adminReply = String(body.adminReply).trim()
  if (body.spoc !== undefined) {
    const s = body.spoc
    if (s === null) {
      ticket.spoc = null
    } else {
      ticket.spoc = {
        name: (s.name || '').trim() || 'Support',
        email: (s.email || '').trim() || '',
        phone: (s.phone || '').trim() || '',
      }
    }
  }
  if (body.assignPresetSpoc !== undefined) {
    const presetIdx = Number(body.assignPresetSpoc)
    const preset = MOCK_SPOC_PRESETS[presetIdx]
    if (preset) ticket.spoc = { ...preset }
  }

  ticket.updatedAt = new Date().toISOString()
  tickets[idx] = ticket
  saveSupportTickets(tickets)
  res.json(ticket)
})

// ——— Event recommendation (token overlap scoring) ———
const RECOMMEND_STOP_WORDS = new Set([
  'a', 'an', 'the', 'for', 'and', 'or', 'in', 'on', 'at', 'to', 'of', 'is', 'are',
  'i', 'me', 'my', 'we', 'you', 'want', 'need', 'looking', 'find', 'show', 'any',
  'some', 'event', 'events', 'about', 'with', 'that', 'this',
])

const RECOMMEND_INTENT = {
  hackathon: ['hackathon', 'hack', 'coding', 'competition', 'build', 'marathon'],
  workshop: ['workshop', 'hands-on', 'hands on', 'learn', 'tutorial', 'practical', 'lab'],
  techtalk: ['talk', 'lecture', 'seminar', 'keynote', 'design', 'system', 'architecture', 'tech'],
  online: ['online', 'virtual', 'remote', 'zoom'],
  inperson: ['in-person', 'in person', 'campus', 'onsite', 'on-site'],
  free: ['free', 'no fee', 'no cost'],
  paid: ['paid', 'fee', 'payment', 'premium'],
}

function tokenizeQuery(query) {
  return String(query || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .map((t) => t.replace(/^-+|-+$/g, ''))
    .filter((t) => t.length > 1 && !RECOMMEND_STOP_WORDS.has(t))
}

function eventSearchFields(event) {
  const typeTags = (event.type || '').toLowerCase()
  return {
    title: (event.title || '').toLowerCase(),
    description: (event.description || '').toLowerCase(),
    type: typeTags,
    venue: (event.venue || '').toLowerCase(),
    mode: (event.mode || '').toLowerCase(),
    date: (event.date || '').toLowerCase(),
    time: (event.time || '').toLowerCase(),
    requirements: (event.requirements || '').toLowerCase(),
    full: [
      event.title,
      event.description,
      event.type,
      event.venue,
      event.mode,
      event.date,
      event.time,
      event.requirements,
      typeTags,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase(),
  }
}

function scoreTokenInEvent(token, fields) {
  if (fields.title.includes(token)) return 14
  if (fields.type.includes(token)) return 11
  if (fields.venue.includes(token)) return 9
  if (fields.mode.includes(token)) return 7
  if (fields.description.includes(token)) return 6
  if (fields.full.includes(token)) return 4
  if (token.length >= 4) {
    const words = fields.full.split(/\s+/)
    if (words.some((w) => w.startsWith(token))) return 3
  }
  return 0
}

function scoreEventForQuery(event, tokens, rawQuery) {
  const fields = eventSearchFields(event)
  const q = rawQuery.toLowerCase()
  let score = 0

  for (const token of tokens) {
    score += scoreTokenInEvent(token, fields)
  }

  if (q.length > 4) {
    if (fields.title.includes(q)) score += 20
    else if (fields.description.includes(q)) score += 12
    else if (fields.full.includes(q)) score += 8
  }

  for (const [intent, words] of Object.entries(RECOMMEND_INTENT)) {
    if (!words.some((w) => q.includes(w))) continue
    const type = fields.type
    const mode = fields.mode
    if (intent === 'hackathon' && type.includes('hackathon')) score += 10
    if (intent === 'workshop' && type.includes('workshop')) score += 10
    if (intent === 'techtalk' && (type.includes('tech') || type.includes('talk'))) score += 10
    if (intent === 'online' && mode.includes('online')) score += 8
    if (intent === 'inperson' && (mode.includes('in-person') || mode.includes('in person'))) score += 8
    if (intent === 'free' && !event.requiresPayment) score += 6
    if (intent === 'paid' && event.requiresPayment) score += 6
  }

  const monthMatch = q.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/i)
  if (monthMatch && fields.date.includes(monthMatch[0].slice(0, 3).toLowerCase())) score += 5

  if (event.slotsFull) score -= 3
  return score
}

app.post('/api/events/recommend', (req, res) => {
  const query = (req.body?.query || '').trim()
  if (!query) return res.status(400).json({ error: 'Please describe what you are looking for' })
  const tokens = tokenizeQuery(query)
  const events = loadEvents()
  const regs = loadRegistrations()
  const enriched = events.map((e) => enrichEvent(e, regs))
  const scored = enriched
    .map((e) => ({ event: e, score: scoreEventForQuery(e, tokens, query) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.event.title.localeCompare(b.event.title))
    .slice(0, 6)
  const suggestions =
    scored.length > 0
      ? scored
      : enriched
          .map((e) => ({ event: e, score: 0 }))
          .slice(0, 3)
  res.json({
    message:
      scored.length > 0
        ? `Found ${scored.length} event(s) ranked by relevance to your search.`
        : 'No strong matches — here are some events you might like.',
    matches: suggestions.map((s) => ({
      id: s.event.id,
      title: s.event.title,
      type: s.event.type,
      date: s.event.date,
      venue: s.event.venue,
      mode: s.event.mode,
      description: (s.event.description || '').slice(0, 160),
      slotsFull: s.event.slotsFull,
      requiresPayment: s.event.requiresPayment,
      amount: s.event.amount,
      score: s.score,
    })),
  })
})

// ——— Admin analytics & dashboard data ———
app.get('/api/admin/analytics', requireAdmin, (req, res) => {
  const events = loadEvents()
  const regs = loadRegistrations()
  const eventStats = events.map((e) => {
    const enriched = enrichEvent(e, regs)
    return {
      id: e.id,
      title: e.title,
      date: e.date,
      venue: e.venue,
      registrationCount: enriched.registrationCount,
      slotsFilled: enriched.slotsFilled,
      slotsTotal: enriched.slotsTotal,
      slotsFull: enriched.slotsFull,
      spocName: e.spocName || '',
      spocContact: e.spocContact || '',
      requiresPayment: Boolean(e.requiresPayment),
      amount: Number(e.amount) || 0,
      currency: e.currency || 'INR',
    }
  })
  const fullSlotEvents = eventStats.filter((e) => e.slotsFull)
  const attendedCount = regs.filter((r) => r.attended).length
  const approvedCount = regs.filter((r) => r.attendanceApproved).length
  const paidRegs = regs.filter((r) => r.paymentStatus === 'paid')
  const pendingPayments = regs.filter((r) => r.paymentStatus === 'pending')
  const revenue = paidRegs.reduce((sum, r) => sum + (Number(r.paymentAmount) || 0), 0)
  const reviews = loadReviews()
  const avgRating =
    reviews.length > 0
      ? Math.round((reviews.reduce((s, r) => s + r.rating, 0) / reviews.length) * 10) / 10
      : 0
  res.json({
    totalEvents: events.length,
    totalRegistrations: regs.length,
    attendedCount,
    approvedCount,
    attendanceRate: regs.length > 0 ? Math.round((attendedCount / regs.length) * 100) : 0,
    revenue,
    pendingPaymentsCount: pendingPayments.length,
    totalReviews: reviews.length,
    averageRating: avgRating,
    eventStats,
    fullSlotEvents,
    spocContacts: events
      .filter((e) => e.spocName || e.spocContact)
      .map((e) => ({
        eventId: e.id,
        eventTitle: e.title,
        spocName: e.spocName || '—',
        spocContact: e.spocContact || '—',
      })),
  })
})

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`)
  const configured = razorpayConfigured()
  console.log(`Razorpay configured: ${configured ? 'yes' : 'no'}`)
  if (configured) {
    console.log(`  key_id: ${maskSecret(RAZORPAY_KEY_ID)}`)
  } else if (!existsSync(envPath) && !alternateEnvPaths.some((p) => existsSync(p))) {
    console.warn('  → Create server/.env from server/.env.example (not server.env at project root)')
  } else {
    console.warn('  → Set real TEST keys in server/.env (replace placeholders), then restart')
    if (RAZORPAY_KEY_ID) console.warn(`  key_id loaded: ${maskSecret(RAZORPAY_KEY_ID)}`)
  }
})
