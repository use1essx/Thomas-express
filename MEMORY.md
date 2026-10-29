# Project execution state

## Status

Phase 1 implemented on feature/phase-one-app; 26 API/persistence/startup tests and 8 browser tests, build and formatting passed, including fresh-worktree npm ci reproduction at fd1c59b. Local app is available while the DB/dev processes remain running. Human review, whole-team scope confirmation and second-member setup reproduction remain outstanding.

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

## Next steps

Draft PR: https://github.com/use1essx/Thomas-express/pull/7. Run `npm run db` in one terminal, then `npm run seed` and `npm run dev` in another if the app is stopped. Open http://127.0.0.1:5173/. Checks: `npm run check`, `npm run test:e2e`, `npm run format:check`. Verify current Git/PR status before further work; do not merge main without review.
