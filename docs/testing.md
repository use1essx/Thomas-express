# Testing plan and execution evidence / 測試與執行紀錄

**Local checks have been executed.** Expected scenarios and actual results are separated below. No CI pass, human review or second-member reproduction is claimed.

## Current acceptance scenarios

| ID | Scenario | Expected result | Actual result / status |
| --- | --- | --- | --- |
| T01 | Customer creates doorstep/pickup shipment | One persisted shipment, unique tracking number, initial event | Passed in API/browser checks |
| T02 | Missing/invalid fields, unknown Receiver or pickup point | Validation error; no incomplete shipment persisted | Passed in API checks |
| T03 | Unrelated Customer reads a shipment or its code via API | No private details returned; 404 | Passed in API checks |
| T04 | Operator assigns courier before collection | Assignment, status and actor/time events stored | Passed in API/browser checks |
| T05 | Customer calls operational APIs directly | 403; data unchanged | Passed; separate Courier accounts/assignment permissions are deferred |
| T06 | Skip, reverse, wrong-branch or concurrent transition | Invalid update rejected; one accepted event at most | Passed in API checks |
| T07 | Complete both handover flows | Correct final status, completion time and actor | Passed in API/browser checks |
| T08 | Restart API and actual MongoDB process | Orders, code decryptability and sessions persist | Passed in API/persistence checks |
| T09 | Another member follows README from a clean checkout | Application starts and demo flow can be reproduced | Not run |
| T10 | Wrong, expired, locked, reissued or already-used code | Reject invalid code; explicitly reissue only while ready | Passed in API checks |
| T11 | Two concurrent handovers | Exactly one success and one completion event | Passed against real MongoDB |
| T12 | Wrong login, session expiry, logout and cross-origin writes | No unauthorized session/use/write | Passed in API/browser checks |
| T13 | Desktop/mobile search, empty state and route map | Usable layout without horizontal overflow; map labelled illustrative | Passed at 1440×1000 and 390×844; screenshots inspected |
| T14 | Change English/zh-HK before and after login | Translate UI, status, dates and known errors; preserve session/form data; remember choice on refresh/logout | Passed in 7 localization unit checks and 3 added browser scenarios |

## Language follow-up — 29 October 2026, 23:31 HKT

- **Actor/source:** Codex, authorized by the user's request for selectable zh-HK; changes on `feature/zh-hk-language`, based on Phase 1 commit `6f11ac9`. Same Windows/Node/dependency environment as below; no new dependencies or database schema changes.
- **Test-first evidence:** seven localization checks failed against placeholder helpers; after implementation all seven passed. The browser language scenario initially failed because the selector was absent, then passed after UI integration.
- **Final commands:** `npm run check` passed all **33** unit/API/persistence/startup checks and production build; `npm run test:e2e` passed all **11** browser cases; `npm run format:check` passed.
- **Language scenarios:** login errors and document title/lang, preference after refresh/login/logout, switching back to English, mobile form-data preservation and pickup creation, unchanged account/data identifiers, localized statuses/Hong Kong dates, and operator receipt-code errors/reissue.
- **Visual evidence:** inspected local `test-results/zh-hk-mobile-detail.png` and `test-results/zh-hk-operator.png`. Artifacts remain Git-ignored. The original eight English browser cases still pass.
- Human review, whole-team confirmation and second-member setup reproduction remain pending; no CI execution is claimed.
- Language implementation commit: `42a4ac7`; [Draft PR #8](https://github.com/use1essx/Thomas-express/pull/8) is based on the still-open Phase 1 PR #7.

## Execution record — 29 October 2026, 22:55–23:00 HKT

- **Actor:** Codex acting on the user's “run the full plan” instruction; not a named team member's personal logbook.
- **Source:** working changes on `feature/phase-one-app`, based on repository bootstrap commit `8bbba7d`; no application commit existed at this test run. The subsequent implementation commit contains these test sources.
- **Environment:** Windows, Node 24.21.0, npm 11.7.0, React 19.3.1, Express 5.3.0, MongoDB 8.2.6, official MongoDB driver 7.7.0, mongodb-memory-server 11.3.0, Vite 8.3.5, Playwright 1.64.1 / downloaded Chromium.
- **Input:** synthetic Alice/Bob/Charlie/operator accounts, mock Hong Kong districts/points and parcel descriptions. Tests create their own real MongoDB processes, apart from the separately seeded development demo.

| Command / action | Observed result |
| --- | --- |
| `npm test` (via `npm run check`) | 26/26 passed: 23 API cases, 1 actual MongoDB restart/persistence case and 2 actual server-entry startup cases |
| `npm run build` | Passed; Vite produced dist assets |
| `npm run test:e2e` | 8/8 passed in headless Chromium, including both handover modes and mobile pickup creation |
| Screenshot inspection | Desktop/mobile dashboards, login and mobile detail visually inspected |
| `npm run db`, `npm run seed`, `npm run dev` | Real persistent local MongoDB, seed, Vite and Express started successfully on loopback |
| Local Vite-proxy smoke | Web page, real API health, login, seeded order query and logout passed against the running development app |
| `npm run format:check`, `git diff --check` | Passed after formatting |

Re-run commands from README. Browser screenshots/traces are local artifacts under `test-results/`, excluded from Git; they are generated again when tests run. Seed idempotency, unique tracking index and DB restart recovery are checked in `tests/persistence.test.js`.

## Failures found and corrected

1. Test-first API baseline: 19 failures against the empty Express app (404 instead of the required endpoints). Implemented the routes and reran to 19/19 passing.
2. Cookie v2 export names differed from older examples. Inspected installed declarations, used parseCookie/stringifySetCookie and reran successfully.
3. Test-first browser baseline timed out waiting for the absent login form. Implemented React UI; initial six browser scenarios then passed.
4. Empty data-URL CSS import caused Vite/PostCSS ENOENT. Removed the unnecessary import; builds and browser tests passed.
5. Actual database restart initially lost recent records on Windows because standalone mongod was force-stopped before journal flushing. Required `j: true` acknowledgment in the application MongoClient; persistence test then passed and the expanded 26-case suite passed.
6. Startup cleanup was reviewed to close an already-connected MongoClient when configuration validation fails. Added actual-process tests for startup and invalid-secret exit; both passed.

## Fresh-worktree verification — 29 October 2026, 23:04 HKT

The same Codex agent created a separate detached worktree at source commit `fd1c59b`, with no copied node_modules, runtime database, secrets or build output. Ran `npm ci` (180 packages installed, audit reported zero vulnerabilities), `npm run check` (26/26 tests and build passed), `npm run test:e2e` (8/8 passed) and `npm run format:check` (passed). `git status --short` remained empty. This checks reproducibility from committed source on the same machine; cached download binaries and npm cache may be reused.

## Remaining checks

Independent human review, whole-team scope confirmation and second-member clean-setup reproduction remain outstanding. PRs #7/#8/#9 were merged on the user's explicit publication/main-integration instruction; that merge is not independent review. No GitHub Actions workflow was added; Actions remains disabled. A fresh checkout performed by the same agent is useful verification but cannot satisfy T09.

## Published-main verification — 30 October 2026, 00:50 HKT

- **Actor/source:** Codex, acting on the user's explicit request to publish the current work and integrate main. Merged source commit: `b8bd311fe84f4c6dc73d7100b23b3748a0dfd362`, after PRs [#7](https://github.com/use1essx/Thomas-express/pull/7), [#8](https://github.com/use1essx/Thomas-express/pull/8) and [#9](https://github.com/use1essx/Thomas-express/pull/9).
- **Environment/input:** same Windows/Node 24 local environment and isolated synthetic MongoDB/Chromium fixtures documented above. Local development records were not reset or uploaded.
- **Actual commands/results:** `npm run check` passed all 33 unit/API/persistence/startup checks and the production build; `npm run test:e2e` passed all 11 cases; `npm run format:check` passed. `git diff --check` passed before publication; 32 local Markdown links and absence of retired ledgers were checked using inline Python. No tracked .env, .data, node_modules or test-results artifacts were found.
- **Limits:** no Actions/CI run, independent human review, second-member reproduction or new UI/UX implementation. Subsequent record-only commits do not change the tested application source.

For future records, include timestamp, actor, source commit, environment, synthetic input, command/steps, observed results and evidence. Keep planned scenarios separate from execution records.

No real customer details, production credentials or local database files belong in these records.
