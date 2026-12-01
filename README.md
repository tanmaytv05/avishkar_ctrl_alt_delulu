# 🌾 AgriConnect AI

> **One Nation. Many Languages. One Agricultural Marketplace.**

An AI-powered agricultural trading and bidding platform that connects Indian farmers directly with buyers through transparent competitive bidding, multilingual voice communication, AI market intelligence, rewards and more.

---

## Problem Statement

Indian farmers frequently lose income due to fragmented local mandis, middleman price opacity, lack of real-time comparison between **Government MSP** and mandi rates, hidden transport costs that shrink net profit, and **language barriers** across India's 22 scheduled languages.

## Solution — AgriConnect AI

AgriConnect AI provides an end-to-end digital trading ecosystem for **Farmers, Buyers, Companies, FPOs, Quality Verifiers, Transporters, and Admins**:
- **Competitive Live Bidding:** Stock-market-style real-time auctions over Socket.IO with atomic MongoDB concurrency control (`findOneAndUpdate` + `idempotencyKey`).
- **All 22 Scheduled Indian Languages + English:** Full UI, Easy Voice Mode, auto-translated Buyer–Farmer chat, and 22-language AI Assistant replies.
- **Grounded AI & Net-Return Engine:** Compares Government MSP, AGMARKNET reference mandi prices, and buyer offers **net of estimated transport costs**.
- **Trust & Financial Suite:** Digital Lot IDs (`LOT-...`) with independent quality verification, 6-stage shipment milestone tracking, automated invoices, Razorpay Sandbox buyer wallet, farmer rewards, and equipment discounts.

---

## Tech Stack

| Layer | Technologies |
|-------|-------------|
| Frontend | React 18, Vite 5, Tailwind CSS 3, React Router 6, Axios, Socket.IO Client, Recharts, react-i18next |
| Backend | Node.js, Express 4, Mongoose 8, Socket.IO 4, JWT, bcrypt, express-validator |
| Database | MongoDB |
| AI / ML | Google Gemini API (`gemini-2.0-flash`) with grounded 22-language template fallback |
| Translation & Voice | `i18next` (all 22 scheduled Indian languages + English), Sarvam AI (`SARVAM_API_KEY` with `sarvam-translate:v1` & `bulbul:v3`) + Web Speech API |
| Payments | Razorpay Sandbox / Test Wallet (`wallet.routes.js`) |
| Auth & OTP | JWT, bcrypt, SHA-256 random 6-digit OTP (Fast2SMS / Twilio / 2Factor / MSG91 ready) |

---

## Project Structure

```
agriconnect/
├── client/              # React frontend (Vite)
│   ├── src/
│   │   ├── components/  # Reusable UI components
│   │   ├── context/     # React context providers
│   │   ├── features/    # Feature modules (auth, marketplace, bidding…)
│   │   ├── hooks/       # Custom React hooks
│   │   ├── layouts/     # Page layouts
│   │   ├── pages/       # Route-level pages
│   │   ├── services/    # API client
│   │   └── utils/       # Utility functions
│   └── package.json
├── server/              # Express backend
│   ├── src/
│   │   ├── config/      # DB, env configuration
│   │   ├── middleware/   # Auth, validation, error handling
│   │   ├── modules/     # Feature modules (auth, listings, auctions…)
│   │   ├── services/    # Shared services
│   │   ├── sockets/     # Socket.IO handlers
│   │   └── utils/       # Utility functions
│   ├── .env.example
│   └── package.json
├── docs/                # Documentation
├── .gitignore
└── README.md
```

---

## Prerequisites

- **Node.js** ≥ 18
- **MongoDB** running on `localhost:27017` (or a cloud connection string)
- **pnpm** (recommended) or npm

---

## Installation

### 1. Clone and enter the project
```bash
cd agriconnect
```

### 2. Install backend dependencies
```bash
cd server
pnpm install
```

### 3. Configure environment
```bash
cp .env.example .env
# Edit .env with your MongoDB URI and secrets
```

### 4. Install frontend dependencies
```bash
cd ../client
pnpm install
```

---

## Running the Application

### Start the backend (port 5000)
```bash
cd server
pnpm run dev
```

### Start the frontend (port 5173)
```bash
cd client
pnpm run dev
```

Open **http://localhost:5173** in your browser.

---

## Key API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Health check |
| POST | `/api/auth/register` | Register a new user (role-locked; generates hashed 6-digit OTP) |
| POST | `/api/auth/login` | Login |
| POST | `/api/auth/verify-otp` | Verify OTP (5-attempt limit, 5-minute expiry) |
| GET | `/api/listings` | Search & filter crop listings |
| POST | `/api/auctions/:id/bids` | Place live competitive bid (atomic `findOneAndUpdate` + `idempotencyKey`) |
| POST | `/api/auctions/:id/accept-bid` | Accept bid + auto-generate Invoice & Shipment |
| POST | `/api/ai/chat` | Grounded AI assistant (all 22 Indian languages + English) |
| POST | `/api/languages/translate` | Sarvam AI 22-language translation (with agri-glossary fallback) |
| GET | `/api/wallet` | Buyer prepaid wallet (Razorpay Sandbox) |
| GET | `/api/admin/dashboard` | Admin platform KPIs & moderation (`authorize('admin')`) |

👉 **Full API & Socket.IO reference:** [docs/API.md](./docs/API.md)

---

## Dataset Sources & Attribution

- **AGMARKNET (Directorate of Marketing & Inspection, Govt. of India):** Reference mandi min/max/modal price structure (`server/src/modules/market-data/marketData.service.js`). Sample demonstration records are explicitly marked `isSampleData: true`.
- **data.gov.in & e-NAM:** Agricultural market dataset references and MSP procurement agency metadata.
- **Sarvam AI (`SARVAM_API_KEY` — `sarvam-translate:v1` & `bulbul:v3`):** Configured via `SARVAM_API_KEY` in `server/.env` to power Indian-language machine translation and text-to-speech across all 22 constitutionally scheduled languages (with native 22-language UI & template fallbacks).
- **Google Gemini API (`gemini-2.0-flash`):** Optional conversational AI engine (with deterministic grounded fallback).
- **Razorpay Sandbox:** Payment gateway integration boundary for buyer prepaid wallet demonstration.

---

## Development Phases

- [x] **Phase 0** – Foundation: project structure, auth, database, health check
- [x] **Phase 1** – Authentication: profiles, OTP, role dashboards
- [x] **Phase 2** – Marketplace: crop listings, search, filters, atomic reservation
- [x] **Phase 3** – Live Bidding: auctions, real-time Socket.IO bids, transactions
- [x] **Phase 4** – AI & Market Intelligence: assistant, price data, net-return recommendations
- [x] **Phase 5** – Multilingual: 22-language registry, i18n, Kannada-Hindi voice chat, Easy Mode
- [x] **Phase 6** – Financial: rewards, equipment store, buyer prepaid wallet sandbox
- [x] **Phase 7** – Advanced: quality verification & lot QR, logistics, farmer community
- [x] **Phase 8** – Admin dashboard, disputes, rule-based fraud review, demo seed & testing

---

## Reference Data Seed & Live Deployment

- **Live App (Vercel):** https://avishkar-ctrl-alt-delulu.vercel.app
- **Seed Reference Market Prices:** Run `npm run seed` inside `server/` to populate baseline AGMARKNET reference market prices (no demo user accounts are created).
- **OTP & SMS:** Generates a cryptographically random, SHA-256 hashed 6-digit OTP (5-minute expiry, 5-attempt limit, 30s resend cooldown). Configure `FAST2SMS_API_KEY`, `TWILIO_*`, `TWOFACTOR_API_KEY`, or `MSG91_*` in `server/.env` for live SMS delivery; otherwise an in-app verification code is shown during testing.

---

## License

MIT

---

*Built for Indian Farmers 🇮🇳*
