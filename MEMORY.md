# Project execution state

## Status

Phase 1, English/zh-HK and consolidated documentation are published on main through merged PRs #7/#8/#9, as explicitly authorized on 2026-10-30. Merged main b8bd311 passed fresh verification at 00:50 HKT: 33 unit/API/persistence/startup tests, 11 browser cases, production build and formatting. progress.md/MEMORY.md remain the protected canonical records; UI improvements remain planned, not implemented. Independent human review, team confirmation and second-member reproduction remain outstanding.

## Root causes

- MongoDB restart lost recent data on Windows because standalone process stop is forced; official driver now requires acknowledged journal writes (j: true). Actual restart test passes.
- Cookie v2 renamed exports; use parseCookie/stringifySetCookie.
- API startup configuration failure must close its MongoClient; tested actual process exits on short secret.

## Decisions

- Every human and AI contributor must read progress.md/MEMORY.md before work and update BOTH after any code, UI/UX, documentation, test, configuration, tooling or decision change. Preserve dated evidence in progress; keep this file a concise current snapshot. AGENTS.md and CONTRIBUTING.md define the mandatory workflow.
- Root Plan.md, task_plan.md and findings.md were retired on 2026-10-30; do not recreate competing status ledgers. Product context remains in PRODUCT.md, business/design detail in docs/scope.md and docs/implementation.md, and the scoped UI/UX plan in docs/ui-ux-improvement-plan.md.
- User explicitly instructed local-only work: do not git push or create/update remote PRs until the user explicitly asks to push. Keep planning and review local in the meantime.
- Current exception: the user explicitly requested pushing this snapshot to GitHub and main on 2026-10-30. Publish via merge commits/PRs, preserving history; this does not grant blanket authorization for later pushes or imply independent/team review.
- React/Vite + Express + official MongoDB driver, JavaScript ESM, Node 24.
- Local real MongoDB binary via mongodb-memory-server, persistent .data/mongodb for development; no running Docker engine required.
- Opaque eight-hour cookie sessions with hashed tokens in MongoDB and salted scrypt passwords; JSON/custom-header/origin write checks. Synthetic accounts and fixed operator flag rather than full RBAC.
- Receiver-only six-digit code, 24-hour expiry, five wrong attempts lock, explicit operator reissue; encrypted locally and atomically consumed.
- Embedded audit events; courier assignment before collection; two distinct delivery branches.
- SVG district-level schematic, no external maps/cloud API. Synthetic data only.
- Never spawn subagents for this repository without explicit user delegation.
- Customer and operator are two uses within one React app, not separate apps. Language choice is browser-local, default en-HK, optional zh-HK; it preserves the current session/form and leaves data/API machine values unchanged. No translation service or added dependency.
- UI/UX planning preference confirmed: preserve existing brand; improve readability, workflow and mobile usability; prioritize Customer sending/receiving before staff refinements.
- All UI/UX contributors must follow impeccable and landing-page-design guidance (installed personal skills; pinned sources in the UI/UX plan), respecting user scope, brand, bilingual behavior and actual rendered verification. Update both canonical records with the evidence; never claim unavailable skills/checks were applied.

## Next steps

Team members can clone/pull main and follow README to start the baseline. Have a second member reproduce setup and the complete delivery journey, agree owners/reviewers and review the scoped UI/UX plan before implementation. For later changes, read both canonical records and require a new explicit push instruction; no UI implementation was authorized by this publication.

Merged PRs: https://github.com/use1essx/Thomas-express/pull/7 (Phase 1), https://github.com/use1essx/Thomas-express/pull/8 (language), https://github.com/use1essx/Thomas-express/pull/9 (records/cleanup). This was user-directed integration; it does not constitute independent review. Run `npm run db` in one terminal, then `npm run seed` and `npm run dev` in another. Open http://127.0.0.1:5173/. Checks: `npm run check`, `npm run test:e2e`, `npm run format:check`.
