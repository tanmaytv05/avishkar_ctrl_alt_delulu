# 🌾 AgriConnect AI

> **One Nation. Many Languages. One Agricultural Marketplace.**

An AI-powered agricultural trading and bidding platform that connects Indian farmers directly with buyers through transparent competitive bidding, multilingual voice communication, AI market intelligence, rewards and more.

---

## Tech Stack

| Layer | Technologies |
|-------|-------------|
| Frontend | React 18, Vite 5, Tailwind CSS 3, React Router 6, Axios, Socket.IO Client, Recharts, react-i18next |
| Backend | Node.js, Express 4, Mongoose 8, Socket.IO 4, JWT, bcrypt, express-validator |
| Database | MongoDB |
| AI / ML | Gemini API, BHASHINI APIs (planned) |
| Payments | Razorpay test mode (planned) |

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

## API Endpoints (Phase 0)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Health check |
| POST | `/api/auth/register` | Register a new user |
| POST | `/api/auth/login` | Login |
| POST | `/api/auth/verify-otp` | Verify OTP |
| GET | `/api/listings` | Search & filter crop listings |
| POST | `/api/auctions/:id/bids` | Place live competitive bid |
| POST | `/api/auctions/:id/accept-bid` | Accept bid + auto-generate Invoice & Shipment |
| POST | `/api/ai/chat` | Conversational AI assistant |
| POST | `/api/languages/translate` | Sarvam AI 22-language translation |
| GET | `/api/wallet` | Buyer prepaid wallet (Sandbox) |
| GET | `/api/admin/dashboard` | Admin platform KPIs & moderation |

👉 **Full API & Socket.IO reference:** [docs/API.md](./docs/API.md)

---

## Dataset Sources & Attribution

- **AGMARKNET (Directorate of Marketing & Inspection, Govt. of India):** Reference mandi min/max/modal price structure (`server/src/modules/market-data/marketData.service.js`). Sample demonstration records are explicitly marked `isSampleData: true`.
- **data.gov.in & e-NAM:** Agricultural market dataset references and MSP procurement agency metadata.
- **Sarvam AI (`sarvam-translate:v1` & `bulbul:v3`):** Indian-language machine translation and text-to-speech across the 22 constitutionally scheduled languages.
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

## Demo Seed & Credentials

Run `npm run seed` inside `server/` to populate demo accounts and reference market prices:
- **Farmer (Kannada):** `9876543210`
- **Buyer (Hindi):** `9876543211`
- **Admin:** `9999999999`
- **Demo OTP:** `123456`

---

## License

MIT

---

*Built for Indian Farmers 🇮🇳*
