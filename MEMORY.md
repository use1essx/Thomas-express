# Project execution state

## Status

Phase 1 implemented; selectable English/zh-HK added on feature/zh-hk-language, based on feature/phase-one-app. Current checks: 33 unit/API/persistence/startup tests and 11 browser tests, build and formatting passed. The earlier Phase 1 clean-worktree reproduction is recorded at fd1c59b. Human review, whole-team scope confirmation and second-member setup reproduction remain outstanding.

## Root causes

- MongoDB restart lost recent data on Windows because standalone process stop is forced; official driver now requires acknowledged journal writes (j: true). Actual restart test passes.
- Cookie v2 renamed exports; use parseCookie/stringifySetCookie.
- API startup configuration failure must close its MongoClient; tested actual process exits on short secret.

## Decisions

- React/Vite + Express + official MongoDB driver, JavaScript ESM, Node 24.
- Local real MongoDB binary via mongodb-memory-server, persistent .data/mongodb for development; no running Docker engine required.
- Opaque eight-hour cookie sessions, synthetic accounts, fixed operator flag rather than full RBAC.
- Receiver-only six-digit code, 24-hour expiry, five wrong attempts lock, explicit operator reissue; encrypted locally and atomically consumed.
- Embedded audit events; courier assignment before collection; two distinct delivery branches.
- SVG district-level schematic, no external maps/cloud API. Synthetic data only.
- Never spawn subagents for this repository without explicit user delegation.
- Customer and operator are two uses within one React app, not separate apps. Language choice is browser-local, default en-HK, optional zh-HK; it preserves the current session/form and leaves data/API machine values unchanged. No translation service or added dependency.

## Next steps

Phase 1 draft PR: https://github.com/use1essx/Thomas-express/pull/7. Language follow-up: https://github.com/use1essx/Thomas-express/pull/8, based on PR #7's feature branch; implementation commit 42a4ac7. Run `npm run db` in one terminal, then `npm run seed` and `npm run dev` in another if the app is stopped. Open http://127.0.0.1:5173/. Checks: `npm run check`, `npm run test:e2e`, `npm run format:check`. Verify current Git/PR status before further work; do not merge main without review.
