# Implementation decisions

- Baseline: documentation only, no runnable app/tests; preserve existing Plan.md.
- Node 24.21.0 and npm 11.7.0 are available. Use React + Vite, Express 5 and official MongoDB driver, JavaScript ESM.
- Local MongoDB process via mongodb-memory-server. Development uses WiredTiger and persistent .data; tests use isolated real MongoDB processes. No cloud DB dependency.
- Opaque cookie session tokens; only token hashes stored in MongoDB, eight-hour expiry. Scrypt password hashes. SameSite strict, HttpOnly cookie; reject foreign browser origins and require custom header for writes.
- One seeded operator boolean protects operational endpoints; no Staff/Courier role hierarchy or management UI. Explicit senderId/receiverId links isolate customer records.
- Receipt code: six digits, generated on entering out_for_delivery/ready_for_pickup, expires after 24 hours, locks after five wrong attempts. Operator can explicitly reissue while ready. Only receiver can reveal code. Encrypted at rest using a locally persisted secret; atomic single-document updates guard attempts, transitions and handover.
- Events embedded in shipments so status/event/receipt mutation is atomic. Store UTC; display Asia/Hong_Kong. Assignment is a separate audited operation, required before collection.
- Self-contained SVG Hong Kong schematic with synthetic named addresses and coordinates. Clear mock-route labels; no external map tiles, fonts or routing APIs.
- Verify with Node test runner + Supertest against real MongoDB; Playwright browser scenarios and screenshots.
- Current registry and official Express session, MongoDB compound-operation and Vite docs consulted. MongoDB findOneAndUpdate returns a document (or null) by default.
- Language follow-up: one shared React locale context, English default and zh-HK option, browser-local persistence with safe storage fallback. UI/error translations and fixed place names stay local; business data and API contracts are unchanged. Customer/operator remain two uses within one app.
