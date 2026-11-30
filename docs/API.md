# AgriConnect AI — REST API & Socket.IO Documentation

Base URL (local): `http://localhost:5000/api` (all protected routes require `Authorization: Bearer <JWT>`).

---

## 1. Health & Auth (`/api/health`, `/api/auth`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/health` | Public | Server & environment health check |
| `POST` | `/api/auth/register` | Public | Register user (Farmer, Buyer, Company, FPO, Transporter, Verifier) |
| `POST` | `/api/auth/login` | Public | Login with mobile (+ optional password) |
| `POST` | `/api/auth/send-otp` | Public | Request demo OTP (`123456` in dev) |
| `POST` | `/api/auth/verify-otp` | Public | Verify mobile OTP |
| `GET` | `/api/auth/me` | Auth | Get current authenticated user |
| `PATCH` | `/api/auth/language-preference` | Auth | Update `preferredLanguage` & accessibility flags |

## 2. Profiles (`/api/farmers`, `/api/buyers`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/farmers/profile` | Farmer | Get Farmer + `FarmerProfile` + completion % |
| `PUT` | `/api/farmers/profile` | Farmer | Update farm size, crops, irrigation, Easy Mode |
| `GET` | `/api/farmers/:id` | Auth | Public-safe farmer profile view |
| `GET` | `/api/buyers/profile` | Buyer | Get Buyer + `BuyerProfile` + completion % |
| `PUT` | `/api/buyers/profile` | Buyer | Update business name, buyer type, preferred crops |
| `GET` | `/api/buyers/:id` | Auth | Public-safe buyer profile view |

## 3. Marketplace (`/api/listings`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/listings` | Public | Search & filter (`q`, `category`, `state`, `qualityGrade`, `maxPrice`, `sort`) |
| `GET` | `/api/listings/my` | Farmer/FPO | Logged-in farmer's crop listings |
| `GET` | `/api/listings/:id` | Public | Single listing details |
| `POST` | `/api/listings` | Farmer/FPO | Publish new crop listing |
| `PATCH` | `/api/listings/:id` | Owner/Admin | Update listing |
| `DELETE` | `/api/listings/:id` | Owner/Admin | Cancel listing |
| `POST` | `/api/listings/:id/reserve` | Buyer/FPO/Company | Atomic lot reservation (`409` on duplicate) |

## 4. Live Bidding & Transactions (`/api/auctions`, `/api/transactions`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/auctions` | Farmer/FPO | Launch live auction from `AVAILABLE` listing |
| `GET` | `/api/auctions` | Public | Browse `ACTIVE`, `COMPLETED`, `SCHEDULED` auctions |
| `GET` | `/api/auctions/:id` | Public | Get auction details & live bid order book |
| `POST` | `/api/auctions/:id/bids` | Buyer/FPO/Company | Place competitive bid (optimistic concurrency + idempotency) |
| `POST` | `/api/auctions/:id/accept-bid` | Farmer | Accept bid → locks lot (`SOLD`), creates `Transaction`, **auto-generates `Invoice` & `Shipment`** |
| `POST` | `/api/auctions/:id/reject-bid` | Farmer | Reject a bid |
| `GET` | `/api/transactions/my` | Auth | List user's transactions with linked `Invoice` & `Shipment` |
| `GET` | `/api/transactions/:id/invoice` | Party/Admin | Fetch (or auto-generate) itemized trade invoice |

## 5. AI & Market Intelligence (`/api/market-data`, `/api/ai`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/market-data/prices` | Public | Reference Mandi prices & Government MSP |
| `GET` | `/api/market-data/insights` | Public | MSP vs. Mandi vs. Live Bids + 7-day deterministic forecast |
| `POST` | `/api/ai/chat` | Auth | Conversational AI assistant (Gemini + grounded fallback) |
| `POST` | `/api/ai/recommend-buyers` | Auth | Deterministic Net-Return calculator & buyer matching |

## 6. Languages & Voice Chat (`/api/languages`, `/api/messages`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/languages` | Public | List 22 scheduled Indian languages + English + Rajasthani fallback |
| `GET` | `/api/languages/capabilities` | Public | Capability & tested status registry |
| `POST` | `/api/languages/translate` | Auth | Live Sarvam AI (`sarvam-translate:v1`) translation + glossary fallback |
| `POST` | `/api/languages/tts` | Auth | Sarvam AI (`bulbul:v3`) base64 WAV speech synthesis |
| `POST` | `/api/languages/voice-extract` | Auth | Extract `{ crop, quantity, unit }` from voice transcript |
| `GET` / `POST` | `/api/messages/conversations` | Auth | List or start 1-on-1 multilingual chat |
| `GET` / `POST` | `/api/messages/:conversationId` | Auth | Fetch or send auto-translated message (Socket.IO `chat:message`) |

## 7. Rewards, Equipment & Wallet (`/api/rewards`, `/api/equipment`, `/api/wallet`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/rewards` | Auth | Loyalty points balance & ledger |
| `POST` | `/api/rewards/redeem` | Auth | Redeem loyalty points atomically |
| `GET` | `/api/equipment` | Public | Browse agricultural tools, seeds, sprayers & offers |
| `POST` | `/api/equipment/orders` | Auth | Place equipment order with optional point redemption |
| `GET` | `/api/wallet` | Buyer/FPO/Company | Buyer prepaid wallet balance & ledger (Sandbox) |
| `POST` | `/api/wallet/add-funds` | Buyer/FPO/Company | Add sandbox funds idempotently |
| `POST` | `/api/wallet/pay-transaction` | Buyer/FPO/Company | Settle `PENDING_PAYMENT` deal, mark `Invoice` `PAID`, award farmer `+100` pts |
| `POST` | `/api/wallet/refund` | Buyer/Admin | Idempotent refund to buyer wallet for cancelled `PAID` deal |

## 8. Quality, Logistics, Community & Admin
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` / `GET` | `/api/quality/lots` | Auth / Public | Generate `LOT-...` ID & server-side QR lookup (`/lots/:lotCode`) |
| `PATCH` | `/api/quality/lots/:lotCode/verify` | Verifier/Admin | Record verified quality & moisture |
| `POST` / `GET` | `/api/logistics/shipments` | Auth | Schedule & track `SHP-...` milestones |
| `GET` / `POST` | `/api/community/groups`, `/posts` | Auth | Cross-state farmer groups, posts, likes, comments & translation |
| `POST` / `GET` | `/api/disputes` | Auth | Submit & track disputes |
| `GET` / `PATCH` | `/api/admin/*` | Admin | Platform KPIs, user verification, dispute resolution, rule-based fraud scan |

---

## Socket.IO Events
- `join-auction` / `leave-auction` → subscribes to `bid:placed`, `auction:completed`
- `join-user` → receives `bid:outbid`, `bid:new-for-farmer`
- `join-room` (`chat:<conversationId>`) → receives `chat:message`
