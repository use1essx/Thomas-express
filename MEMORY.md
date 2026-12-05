# Project execution state

## Status

The mobile UI and Google Maps changes are on `feature/mobile-workspace`, based on `03655be`. The user authorized publishing the branch for review. [Draft PR #12](https://github.com/use1essx/Thomas-express/pull/12) targets `main`. Merge approval is pending. The mobile checkout uses locally seeded synthetic data. The earlier Phase 1 and Atlas verification records are in progress.md.

Customer navigation now stays within thumb reach. Parcel rows show the route and status, and the operator's next action precedes the delivery timeline. At 390 × 844 the first customer parcel moved from y=563 to 405 CSS px and Confirm handover from y=2220 to 478 CSS px. The production build, 37 Node checks and 18 Chromium cases passed. English and zh-HK layouts were also checked at widths from 320 to 1440 CSS px. Physical-device Safari and teammate review are pending.

The user also requested Google Maps on both phone and desktop. A live check on the 390 × 844 and 1280 × 900 previews showed Google road tiles and a Kwun Tong to Central route for TEDEMO000001. The recording can show this suggested route alongside the event timeline.

## Root causes

- MongoDB restart lost recent data on Windows because standalone process stop is forced; official driver now requires acknowledged journal writes (j: true). Actual restart test passes.
- Cookie v2 renamed exports; use parseCookie/stringifySetCookie.
- API startup configuration failure must close its MongoClient; tested actual process exits on short secret.
- The shipment form previously owned the draft and request lock, so route unmount discarded both. The account-keyed workspace now owns them. The frontend clears the draft on successful create, logout or expiry, using the session deadline returned by login and `/auth/me` plus the existing authenticated `401` path.
- The old Overview hid parcel controls below promotional panels and counted all ready pickups. The current counts and pickup filter use account role and shipment state, and list refresh keeps the last successful data on failure.
- A lost creation response previously let the form send a second unkeyed POST. The form now retains a key by normalized draft payload, and MongoDB atomically enforces uniqueness for the authenticated sender and key. A matching retry returns the original tracking number. Changed details using the same key receive 409.
- Overview used to discard its row bookmark after the first Back navigation. It now retains the bookmark by parcel in the signed-in workspace and restores position and focus on subsequent returns from that parcel.

## Decisions

- Every human and AI contributor must read progress.md/MEMORY.md before work and update BOTH after any code, UI/UX, documentation, test, configuration, tooling or decision change. Preserve dated evidence in progress; keep this file a concise current snapshot. AGENTS.md and CONTRIBUTING.md define the mandatory workflow.
- Root Plan.md, task_plan.md and findings.md were retired on 2026-10-30; do not recreate competing status ledgers. Product context remains in PRODUCT.md, business/design detail in docs/scope.md and docs/implementation.md, and the scoped UI/UX plan in docs/ui-ux-improvement-plan.md.
- User explicitly instructed local-only work: do not git push or create/update remote PRs until the user explicitly asks to push. The December 5 authorization covers the feature branch and draft PR #12.
- On 2026-12-01 the user authorized publishing this specific Phase 1 release through a feature branch and pull request targeting `main`, following repository review rules. The repository remains private.
- React/Vite + Express + official MongoDB driver, JavaScript ESM, Node 24.
- Local MongoDB through mongodb-memory-server is the default and keeps development records in `.data/mongodb`. Atlas uses the existing driver and ignored `.env`. The driver retains journaled writes and honors `w=majority` from the URI. All backend instances sharing the Atlas database must use the same stable server-side session secret. `/api/health` identifies the selected database.
- Opaque eight-hour cookie sessions with hashed tokens in MongoDB and salted scrypt passwords; JSON/custom-header/origin write checks. Synthetic accounts and fixed operator flag rather than full RBAC.
- Receiver-only six-digit code, 24-hour expiry, five wrong attempts lock, explicit operator reissue; encrypted locally and atomically consumed.
- Embedded audit events; courier assignment before collection; two distinct delivery branches.
- The shared parcel-detail journey embeds Google Maps driving directions using the two public district names. Same-district deliveries show a place map. The map requires internet access and no app API key. Shipment progress still comes from the recorded timeline.
- Never spawn subagents for this repository without explicit user delegation.
- Customer and operator are two uses within one React app, not separate apps. Language choice is browser-local, default en-HK, optional zh-HK; it preserves the current session/form and leaves data/API machine values unchanged. No translation service or added dependency.
- Customer overview keeps only the account ID, filter and user-entered query in tab session storage. Drafts, list/detail responses and revealed codes stay in React memory. The initial successful list fetch sets its Hong Kong update time, and each successful refresh replaces it.
- Receipt access, reissue and one-time handover checks continue to use the existing API. Session deadline metadata is additive and the data model is the same.
- All UI/UX contributors must follow impeccable and landing-page-design guidance (installed personal skills; pinned sources in the UI/UX plan), respecting user scope, brand, bilingual behavior and actual rendered verification. Update both canonical records with the evidence; never claim unavailable skills/checks were applied.

## Next steps

Record at `http://localhost:3011/` using the standard synthetic fixtures. The supplied Atlas credential still grants write access beyond the demo database. An Atlas project administrator needs to issue a dedicated app credential with only `readWrite` on `thomas_express_demo` and scope it to the intended cluster. Replace only the URI in the ignored `.env`, retain the stable receipt secret, then restart port 3011 and recheck health and login. [progress.md](progress.md) records the latest release and live Atlas evidence. The mobile operations queue and detail navigation are in draft PR #12. The next step is the user and teammate review before any merge decision.

Merged PRs: https://github.com/use1essx/Thomas-express/pull/7 (Phase 1), https://github.com/use1essx/Thomas-express/pull/8 (language), https://github.com/use1essx/Thomas-express/pull/9 (records/cleanup). This was user-directed integration; it does not constitute independent review. Run `npm run db` in one terminal, then `npm run seed` and `npm run dev` in another. Open http://127.0.0.1:5173/. Checks: `npm run check`, `npm run test:e2e`, `npm run format:check`.
