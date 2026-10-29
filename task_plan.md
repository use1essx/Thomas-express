# Phase 1 execution

User authorization: execute the full Plan.md, 2026-10-29. No delegation.

1. Complete: choose implementation defaults and install local environment.
2. Complete: implement and test login, data isolation, shipment creation and querying.
3. Complete: implement and test delivery, atomic handover, code reissue and audit history.
4. Complete: implement responsive React UI and local SVG route map; six browser tests passed, desktop/mobile screenshots inspected. Legibility polish underway.
5. Complete: technical verification and documentation complete; fresh-worktree npm ci, 26 tests, 8 browser scenarios, build and formatting passed. Draft PR #7 created: https://github.com/use1essx/Thomas-express/pull/7. Independent review remains a human task.

Implementation defaults are recorded in findings.md. Plan.md remains the product plan.
Team approval and independent PR review cannot be fabricated or substituted by this execution.

## Follow-up: English / zh-HK language choice

6. Complete (technical): shared locale setting and visible selectors on login/workspace; UI/status/error translations, localized dates and browser preference persistence preserve form data and sessions. Combined Customer/operator app and API boundaries unchanged. 33 unit/API checks and 11 browser cases, build and formatting passed. Draft PR #8 (based on PR #7): https://github.com/use1essx/Thomas-express/pull/8. Human review remains pending.

## Errors

- Docker CLI exists but Docker Desktop engine is not running. Use a downloaded local MongoDB binary via mongodb-memory-server; the development DB uses a persistent .data directory.
- First implementation test run found cookie v2 renamed parse/serialize exports. Inspected installed type declarations and adapted to parseCookie/stringifySetCookie.
- UI/UX skill's scripts path is a text symlink stub with no target installed. Apply its documented accessibility/layout guidance manually.
- Browser test-first baseline correctly timed out waiting for the absent login form. Initial UI build then exposed an unnecessary empty data-URL CSS import; removed it after inspecting the exact Vite/PostCSS error.
- Actual MongoDB restart test caught data loss on Windows: mongodb-memory-server stops standalone mongod with a forced termination, before ordinary writes necessarily reach the journal. Inspected its stop implementation; require journal acknowledgment (j: true) in the application MongoClient and rerun persistence test.
