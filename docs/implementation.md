# Phase 1 implementation / 技術設計

Technical design recorded 2026-10-29; record references maintained 2026-10-30. Defaults were selected while executing the user's Phase 1 request; whole-team approval is not implied. Current handoff is in [MEMORY.md](../MEMORY.md), and dated execution/report evidence is in [progress.md](../progress.md).

## Architecture

React + Vite renders a responsive web UI. In development Vite proxies `/api` to Express on loopback port 3001. A production build is served by Express. MongoDB is accessed only by the Backend, using the official Node driver. JavaScript ESM and Node 24.x are used; installed dependency versions are pinned by package-lock.json.

```mermaid
flowchart LR
  Customer[Sender / Receiver] --> React[React web app]
  Operator[Demo operator] --> React
  React -->|same-origin API| API[Express]
  API --> Mongo[(MongoDB)]
  React -->|district names| Maps[Google Maps embed]
```

Local development MongoDB uses a downloaded binary, WiredTiger and `.data/mongodb`. Atlas is an opt-in connection through the same driver and server-only environment variables. Writes use `j: true` and honor the URI's write concern, including Atlas's `w=majority`. Tests use independent temporary MongoDB databases. See the [Atlas setup in README](../README.md#optional-mongodb-atlas--選用-atlas).

## Identity and boundaries

Customer and demo operator share one React application and Backend. The operator's Operations navigation is conditional on its account; the API independently enforces the operator boundary. This is not two separately deployed applications.

- Seeded users are `alice`, `bob`, `charlie`, and `operator`. Their documented password is synthetic demo data, never a production credential. Passwords are stored as salted scrypt hashes.
- Login issues a random 256-bit opaque token in an HttpOnly, SameSite=Strict cookie. MongoDB stores only its SHA-256 hash and expiry. Sessions last eight hours; API validation rejects expired sessions even before the TTL index removes them.
- Logout deletes the server-side session. New login replaces the current browser session. Changing application process preserves sessions because MongoDB stores them.
- Unsafe API requests require `X-Thomas-Client: web`, JSON and an allowed browser Origin when present. No cross-origin browser API access is enabled. Login is limited to 30 attempts per IP per 15 minutes in each server process.
- Customers read shipments only when senderId or receiverId matches their user ID. Only the associated Receiver can reveal its receipt code. Explicit account links are used; phone numbers do not confer access.
- One fixed `isOperator` flag protects all operational API actions. This is a minimal demo boundary, not a full Staff/Courier permission model. Operators cannot reveal receipt codes simply because they are operators.

Local cookies use HTTP because the application binds to loopback. `SECURE_COOKIE=true` is available for a separately configured HTTPS environment; hosting is outside Phase 1.

## Interface languages

English (`en-HK`) is the default; the login and workspace language selectors also offer Traditional Chinese for Hong Kong (`zh-HK`). A shared React context updates interface copy, status labels, errors, fixed district/pickup-point names, document title and document language without remounting the form or logging out. The choice persists under the localStorage key `thomas-express.locale`; invalid or blocked storage falls back safely to English, while an in-memory choice still works when storage is unavailable.

Date formatting uses the selected locale and the Asia/Hong_Kong time zone. Customer names, street addresses, descriptions, tracking numbers, machine statuses and API payloads are not translated. Backend message contracts stay unchanged; the UI translates known messages and field-validation templates. All translations are local; no translation API or new dependency is added.

## Data and transitions

Users and sessions are separate collections. Each shipment embeds its status events and receipt metadata, allowing atomic updates of a shipment's current state and history. A unique index enforces tracking number uniqueness; senderId/receiverId indexes support customer lookup.

Creation accepts names/address/description of 1–180 trimmed characters, exactly eight phone digits and numeric weight in `(0, 30]` kg. The Sender account comes from the authenticated session, not request input. The Receiver must be a seeded Customer account. The form selects a synthetic pickup/destination district; the map uses the selected Hong Kong district names. Pickup delivery selects one of three fixed points.

An optional `Idempotency-Key` header scopes a creation request to the authenticated sender. A partial unique index on the sender and the stored key protects simultaneous retries and supports older parcels that have no key. The original shipment and a fingerprint of the normalized request are written in the same document. A matching retry returns HTTP 201 with the existing shipment and its original tracking number, while reused keys with different shipment details return HTTP 409. The UI keeps the key for matching draft details in memory. Clients can omit the header to continue using ordinary creation.

| Mode | Machine states, in order |
| --- | --- |
| Doorstep | `pending_collection` → `collected` → `out_for_delivery` → `delivered` |
| Pickup | `pending_collection` → `collected` → `to_pickup_point` → `ready_for_pickup` → `picked_up` |

Courier assignment is an audited operation available before collection. Collection requires an assignment. Final states cannot be set by the transition endpoint: code verification is mandatory. Conditional writes compare current status/version; rejected or racing transitions do not create duplicate events. Every event includes actor ID, display name and UTC time. UI dates use Asia/Hong_Kong.

The journey embeds a public Google Maps driving-directions view of the two catalogued Hong Kong districts. For a same-district delivery it embeds a place map. The public embed and full-size Maps link use only the district names. Street addresses, account and parcel identifiers, and receipt codes stay out of both URLs. The app needs no Google API key. The embedded map requires access to Google, while parcel details and the event timeline load independently. The sign-in illustration is static.

## Receipt code lifecycle

1. Generate a random six-digit code when entering `out_for_delivery` or `ready_for_pickup`. It expires after 24 hours.
2. Store an HMAC for verification and AES-256-GCM encrypted code for Receiver-only reveal. A random local secret is persisted in `.data/session-secret`, or supplied through `SESSION_SECRET` (at least 32 characters).
3. General shipment responses exclude receipt data. A separate Receiver-only endpoint decrypts an active code and sets no-store response caching. No code is added to audit events or server logs.
4. A wrong six-digit code increments the attempt count atomically; five failures lock it. Malformed inputs are rejected. Expired, locked, premature or used codes cannot finish handover.
5. A correct code updates final state, completion timestamp, receipt usedAt and event in one conditional MongoDB write. Concurrent submissions succeed at most once. Operator reissue while ready resets attempts and expiry, adds an audit event and invalidates the prior code. Completed parcels cannot be reissued.

Keep the local secret stable with the database. Changing/loss of the secret requires operator reissue of active codes. Do not commit `.data`, `.env` or real customer records.

## API surface

All paths below start with `/api`. Successful responses are JSON except logout (204). Errors use `{ "error": "message", "fields": { "field": "message" } }`, with `fields` supplied for field-level validation when applicable.

| Method / path | Purpose and access |
| --- | --- |
| GET `/health` | Database ping and configured `databaseName`; no login |
| POST `/auth/login`, POST `/auth/logout`, GET `/auth/me` | Login and me return `{ user, expiresAt }`. The frontend uses the session deadline to clear the in-memory draft. Logout returns 204. |
| GET `/contacts` | Safe demo Customer account names for receiver selection; login |
| GET `/pickup-points` | Synthetic points and district locations; login |
| POST `/shipments` | Create or retry a shipment as the current Sender; login. Optional `Idempotency-Key` accepts 1–128 characters from `A–Z a–z 0–9 . _ ~ -`. |
| GET `/shipments?view=all\|sent\|received` | Account-related parcel list; login |
| GET `/shipments/:id` | Account-related parcel detail, or operator |
| GET `/operations/shipments` | Demo operator's delivery queue |
| PATCH `/shipments/:id/assignment` | `{ "courier": "Demo Courier A" }`; operator |
| POST `/shipments/:id/transition` | `{ "status": "collected" }`; valid next non-final state, operator |
| GET `/shipments/:id/receipt` | Active `{ code, expiresAt }`; associated Receiver only |
| POST `/shipments/:id/handover` | `{ "code": "six digits" }`; operator verifies handover |
| POST `/shipments/:id/receipt/reissue` | `{}`; operator, only while ready |

Create-shipment request: `receiverId`, `senderName`, `senderPhone`, `receiverName`, `receiverPhone`, `senderAddress`, `originId`, `description`, `weight`, `mode`; doorstep adds `destinationId` and `receiverAddress`, pickup adds `pickupPointId`. The API derives current state, Sender ID, coordinates, tracking number and events. Supplied internal fields cannot override these.

Use 400 for invalid input/wrong code, 401 for missing/expired session, 403 for operator/Receiver restrictions, 404 for missing or unrelated shipments, 409 for invalid state/expired/locked/used codes/concurrent updates, 415 for non-JSON writes, and 429 for login rate limiting. Unexpected errors return a generic 500 without exposing database details.

## Limits and remaining work

This is a bounded local demo, with a small seeded contact directory and unpaginated parcel lists. Full RBAC, public registration, real customer onboarding, live GPS, SMS, payments, cancellations/returns and delivery failure recovery are deferred. Team scope approval, an independent code review and second-member setup reproduction remain human tasks.

Sources consulted: [React](https://react.dev/), [Vite](https://vite.dev/guide/), [Express session concepts](https://expressjs.com/en/resources/middleware/session/), [MongoDB atomic compound operations](https://www.mongodb.com/docs/drivers/node/current/crud/compound-operations/). The implementation uses opaque MongoDB-backed sessions directly rather than express-session middleware.
