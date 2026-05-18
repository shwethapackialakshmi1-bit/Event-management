# SE Events — Module 1

**Event Management Website for Software Engineering events** (MERN stack, UI/UX & frontend focus)

This is **Module 1**, which focuses on **UI/UX design and frontend structure**. Backend logic and database integration will be implemented in upcoming modules.

---

## 📌 Module 1 Scope

| Area | Implemented |
|------|-------------|
| **Frontend** | React.js, Tailwind CSS, responsive layout, dark/light mode |
| **Pages** | Landing, Events, Event Details, Login, Signup (UI only) |
| **Backend** | Node.js + Express placeholder, mock JSON, dummy API routes |
| **Out of scope** | MongoDB, real auth, admin dashboard, CRUD |

---

## 🛠️ Setup

### Prerequisites

- **Node.js** 18+ and **npm**

### 1. Clone & install

```bash
cd se
npm run install:all
```

This installs root deps, then client and server dependencies.

### 2. Run the app

**Option A — Run both client and server**

```bash
npm run dev
```

- **Client:** [http://localhost:5173](http://localhost:5173)  
- **Server:** [http://localhost:5000](http://localhost:5000)

**Option B — Run separately**

```bash
# Terminal 1 — backend
npm run server

# Terminal 2 — frontend
npm run client
```

### 3. Razorpay (test mode, for paid events)

**Yes — you need a Razorpay account and Test API keys** (free for development; no real money in test mode).

1. Sign up at [https://razorpay.com](https://razorpay.com)
2. Open **Dashboard → Settings → API Keys** and generate **Test** keys
3. Copy `server/.env.example` to `server/.env` and set:
   - `RAZORPAY_KEY_ID` — Test Key ID (starts with `rzp_test_`)
   - `RAZORPAY_KEY_SECRET` — Test Key Secret
4. Restart the server after changing `.env`

**Test cards:** [Razorpay test card details](https://razorpay.com/docs/payments/payments/test-card-details/) (e.g. card `4111 1111 1111 1111`, any future expiry, any CVV).

**Admin test login:** `admin@example.com` / `admin123`

**Paid event flow:** Admin creates event with “Paid event” + amount → participant registers → Razorpay checkout opens → payment verified on server → registration status `paid`.

---

## 📁 Project Structure

```
se/
├── client/                 # React frontend
│   ├── public/
│   ├── src/
│   │   ├── api/            # API client (events)
│   │   ├── components/     # Navbar, Footer, EventCard
│   │   ├── context/        # ThemeContext (dark/light)
│   │   ├── pages/          # Landing, Events, EventDetails, Login, Signup
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── index.html
│   ├── tailwind.config.js
│   ├── vite.config.js
│   └── package.json
├── server/                 # Express placeholder backend
│   ├── data/
│   │   └── events.json     # Mock events
│   ├── index.js            # Dummy API routes
│   └── package.json
├── package.json
└── README.md
```

---

## 🖥️ Pages & Features

| Page | Route | Description |
|------|--------|-------------|
| **Landing** | `/` | Hero, tagline, featured events, View Events / Login CTAs |
| **Events** | `/events` | Event cards, filter by type (All, Hackathon, Workshop, Tech Talk) |
| **Event Details** | `/events/:id` | Banner, description, date/time/venue, Register button (demo) |
| **Login** | `/login` | Auth form UI only |
| **Signup** | `/signup` | Signup form UI only |

- **Dark / light mode** toggle in navbar (persists via `localStorage`).  
- **Mock data** served from `server/data/events.json` via `/api/events` and `/api/events/:id`.

---

## 🔧 API (Placeholder)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Health check |
| GET | `/api/events` | List all events (mock) |
| GET | `/api/events/:id` | Single event by id (mock) |
| POST | `/api/payments/create-order` | Create Razorpay order for a registration |
| POST | `/api/payments/verify` | Verify payment signature after checkout |
| GET | `/api/admin/payments` | Admin: list registrations with payment status |

No database; all data from `events.json`, `registrations.json`, `users.json`. Paid events store `requiresPayment`, `amount` (INR), and `currency` on the event; registrations store `paymentStatus` (`pending` | `paid` | `failed` | `not_required`).

---

## 💡 For Your Presentation

You can say:

> *"This is Module 1, which focuses on UI/UX design and frontend architecture. Backend logic and database integration will be implemented in upcoming modules."*

---

## 📜 Scripts

| Script | Description |
|--------|-------------|
| `npm run install:all` | Install root, client, and server deps |
| `npm run dev` | Run client + server concurrently |
| `npm run client` | Run React dev server only |
| `npm run server` | Run Express server only |

---

**SE Events · Module 1 — UI/UX & Frontend Demo**
