# Thomas Express

**COMP3500SEF Final Project — Group 34 · L02 / T02**

A local parcel delivery and tracking prototype, inspired by SF Express workflows. This is an independent educational project, not an official SF Express product or integration.

參考順豐業務流程嘅本地包裹配送管理系統；使用模擬資料。

## Current status / 實際進度

- Selected course topic: **Logistics Management System** (confirmed by the team representative in chat; original registration evidence still needs checking).
- Business direction: SF Express-inspired parcel management, confirmed on 29 October 2026.
- The user authorized the Phase 1 implementation on 29 October 2026. The current behavior is documented in [scope](docs/scope.md) and [implementation](docs/implementation.md); history and current handoff are in [progress.md](progress.md) and [MEMORY.md](MEMORY.md). Whole-team scope approval, named owners and integration leads remain unverified.
- Phase 1 implementation is available: React web app, Express API and local MongoDB. See [test evidence](docs/testing.md) for executed checks and remaining review work.
- Supports doorstep delivery and pickup points, sender/receiver views, simulated routes and one-time receipt codes.
- Basic login and a seeded operator account are implemented; a full Staff/Courier role hierarchy is deferred.
- English and 繁體中文（香港）are selectable on login and in the workspace; the browser remembers the choice.

## Customer and staff / 用戶及營運介面

This is **one React app with two uses**, sharing the same API and database. Customer accounts (`alice`, `bob`, `charlie`) create shipments and view their sent/received parcels. The demo staff account (`operator`) also has an Operations page to assign a courier, update delivery and confirm handover. Operational actions are checked by the Backend; changing the language or URL does not grant staff access. Separate customer/staff applications and a full staff-role hierarchy are not part of this phase.

Use the language selector on the login page or at the top right after login to choose **English** or **繁體中文（香港）**. English is the default. The choice is saved in localStorage for this browser/origin and survives refresh and logout; switching language preserves the current form, shipment data and session. Dates remain in Hong Kong time and use the selected language's format. Names, addresses, descriptions and tracking numbers retain their original values.

## Phase 1 workflow / 第一階段流程

Customer creates a shipment → unique tracking number → Operator assigns a demo courier → confirms collection → records delivery progress → verifies the Receiver's code → completes delivery or pickup.

Customers see their sent and received parcels. Only the associated Receiver can reveal a receipt code. The operator records progress using the Parcel desk. Synthetic Hong Kong data only; the SVG route is illustrative, not live GPS or road navigation. See [scope](docs/scope.md) and [implementation decisions](docs/implementation.md).

- **Create shipment** keeps an in-memory draft while you move between workspace screens or switch languages. If the connection drops after submission, retry the same draft to recover its original tracking number. The browser warns before a full page reload or close when there are unsaved edits.
- **Overview** shows active sent and received counts, an **Awaiting my pickup** filter, and the time of the last successful list update. The tab remembers its filter and search text across reloads. Returning from a parcel, including repeated browser Back and Forward, restores the list position and focuses the original row when available.
- **Parcel details** shows the next step and lets you copy the tracking number. An eligible receiver can reveal the receipt code before reaching the timeline and route.

## Install, run and test / 本地啟動

Prerequisite: **Node.js 24.x** with npm. Verified locally with Node 24.21.0 / npm 11.7.0 on Windows. No Docker engine or cloud account is required for the default setup.

From the repository root:

```sh
npm ci
npx playwright install chromium
```

Keep **terminal 1** running:

```sh
npm run db
```

This downloads and runs a real local MongoDB binary through `mongodb-memory-server`. Development records use WiredTiger in `.data/mongodb` and are retained when the process stops. The first install/start requires internet access for dependency and binary downloads.

In **terminal 2**:

```sh
npm run seed
npm run dev
```

Open **http://127.0.0.1:5173/**. The API listens on 127.0.0.1:3001. Keep using the same hostname so the session cookie remains on the same host.

Synthetic demo accounts: `alice`, `bob`, `charlie`, `operator`. All use the **demo-only** password `ParcelDemo!24`. `operator` can use Operations; customer accounts can send and receive. The seed command adds missing demo records and preserves existing records.

Configuration is optional. Defaults work without `.env`; Node prints an informational message when it is absent. To customize, copy `.env.example` to `.env` and edit it locally. A random encryption secret is generated in `.data/session-secret` unless `SESSION_SECRET` is set. Keep that secret stable to reveal existing receipt codes after restarting.

For the built app, keep MongoDB running and use:

```sh
npm run build
npm start
```

Open **http://127.0.0.1:3001/**. Stop an existing `npm run dev` API first because both use port 3001. All servers bind to loopback for this local prototype.

### Optional MongoDB Atlas / 選用 Atlas

Use a dedicated Atlas database user with `readWrite` on `thomas_express_demo` and allow the backend's egress IP in the Atlas project. Use the cluster host from Atlas and percent-encode the database password. [Atlas connection instructions](https://www.mongodb.com/docs/atlas/driver-connection/) · [Password encoding](https://www.mongodb.com/docs/atlas/troubleshoot-connection/#special-characters-in-connection-string-password)

Set the following in the Git-ignored root `.env`. Use the same existing `SESSION_SECRET` on every backend that shares the database so receipt codes remain readable when a database password is rotated or the backend restarts.

```dotenv
MONGODB_URI=mongodb+srv://<APP_USER>:<URL_ENCODED_PASSWORD>@<ATLAS_CLUSTER_HOST>/?retryWrites=true&w=majority
MONGODB_DATABASE=thomas_express_demo
SESSION_SECRET=<STABLE_SERVER_ONLY_SECRET_AT_LEAST_32_CHARACTERS>
```

Run `npm run dev` directly for Atlas. Open **http://127.0.0.1:5173/** and check **http://127.0.0.1:3001/api/health** for HTTP 200 with `databaseName: "thomas_express_demo"`. For writes or seeding during verification, target a separate database with only synthetic data and credentials scoped to that database. The normal test commands below use their own local MongoDB processes.

### Checks / 測試

```sh
npm test
npm run test:e2e
npm run build
npm run format:check
```

API tests and browser tests start isolated MongoDB processes; they do not reset the development database. Browser tests build and serve the app on port 3101. The persistence test actually stops and restarts MongoDB. `npm run check` runs API/persistence tests and the production build. Actions remains disabled; these are local checks, not CI.

### Try the complete journey / 示範

1. Sign in as `alice`; create a shipment for the `bob` Receiver account. Choose Door to door or Pickup point.
2. Sign out; sign in as `operator`. Open Operations, select the parcel, assign a demo courier and advance its status.
3. When Out for delivery or Ready for pickup, sign in as `bob`, open Received and reveal the code.
4. Sign in as `operator` and enter that code in Parcel desk to complete handover. The code is single use.

Codes last 24 hours and lock after five wrong attempts; the operator can explicitly reissue while the parcel is ready. A seeded demo may need a code reissue if it is used more than 24 hours after seeding.

## Team workflow / 合作方式

Clone once per computer, pull before starting, create a task branch, commit your own work and open a pull request. Another member reviews before the integration lead merges. These are team conventions unless an active branch rule enforces them.

```sh
git clone https://github.com/use1essx/Thomas-express.git
cd Thomas-express
git pull --ff-only
git switch -c feature/your-task
```

Every human and AI contributor must read `progress.md`/`MEMORY.md` before work and update both after every project change, including documentation and UI/UX planning. Keep work local until the user explicitly asks to push/publish. See [CONTRIBUTING.md](CONTRIBUTING.md) and [AGENTS.md](AGENTS.md) for the record and UI/UX skill requirements. Do not put passwords, API keys, real customer data or personal logbooks here.

## Documentation

- [Scope and draft acceptance criteria](docs/scope.md)
- [Team responsibilities — TBC](docs/team.md)
- [Progress Review preparation and dates](docs/review-plan.md)
- [Testing scenarios and local execution evidence](docs/testing.md)
- [Report evidence and execution history](progress.md)
- [Current handoff and decisions](MEMORY.md)
- [Customer UI/UX brief and baseline](docs/ui-ux-improvement-plan.md)
- [Product context](PRODUCT.md)
- [Architecture, data rules and API](docs/implementation.md)
- [Repository setup and limitations](docs/repository-setup.md)
- [Contribution rules](CONTRIBUTING.md)

## Cost approach

Develop and run locally. No paid service, external routing API, real SMS/payment, cloud deployment or automated workflow is introduced. No native mobile installer is included. Each member is responsible for any cloud development resources they create unless a separate billing arrangement is explicitly enabled.
