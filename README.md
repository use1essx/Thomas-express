# Thomas Express

**COMP3500SEF Software Engineering Final Project · Group 34 · L02 / T02**

Thomas Express is a Hong Kong parcel delivery and tracking prototype. Customers can create shipments and track their parcels. Demo operators can assign couriers, update delivery progress and confirm handover using a one-time receipt code.

Thomas Express 係一個用模擬資料運作嘅香港本地包裹配送管理系統，支援送貨上門、自提點、運單追蹤同一次性收件碼。

## What the app does

| Who | What they can do |
| --- | --- |
| **Sender** | Create a shipment for a registered demo customer, get a tracking number and follow the parcel's progress. |
| **Receiver** | View incoming parcels, filter parcels awaiting pickup and reveal the receipt code when the parcel is ready. |
| **Operator** | Assign a demo courier, record collection and delivery progress, verify the receiver's code and reissue an expired or locked code when the parcel is ready. |

- **Shipment drafts.** The form keeps entered details while the customer moves around the app or changes language. Retrying the same submission after a lost response recovers the original tracking number.
- **Parcel overview.** Customers can search, filter and refresh their sent and received parcels. Returning from parcel details restores the list position and focuses the original row when available.
- **Parcel details.** Customers can copy the tracking number, see the next step and view a timeline with timestamps and the person who recorded each event. The journey embeds Google Maps on mobile and desktop. It shows a suggested drive between the two Hong Kong districts, or the district map when both stops are in the same district. Select **Open in Google Maps** for a full-size view.
- **Bilingual interface.** English and Traditional Chinese (Hong Kong) are available on desktop and mobile. The app displays times in Hong Kong time.

## How a delivery works

The sender creates a shipment and selects a delivery method. The operator assigns a courier before confirming collection.

| Delivery method | Shipment states |
| --- | --- |
| **Door to door** | Pending collection → Collected → Out for delivery → Delivered |
| **Pickup point** | Pending collection → Collected → On the way to pickup point → Ready for pickup → Picked up |

Only the associated receiver can reveal the six-digit receipt code. The operator must verify it to complete handover. Each code can be used once, expires after 24 hours and locks after five incorrect attempts.

## Run locally

**Requirements** — Node.js 24.x, npm and internet access for the initial dependency and MongoDB binary downloads.

Run these commands from the directory containing `package.json`. The default settings use local MongoDB. For an existing `.env`, confirm `MONGODB_URI` points to `mongodb://127.0.0.1:27017` and `MONGODB_DATABASE` is `thomas_express` before seeding local data.

In the first terminal, install dependencies and start MongoDB:

```sh
npm ci
npm run db
```

Keep that terminal running. In a second terminal, add the synthetic demo records and start the app:

```sh
npm run seed
npm run dev
```

Open [http://127.0.0.1:5173/](http://127.0.0.1:5173/). The Express API runs on port `3001`. Local MongoDB records are saved in `.data/mongodb`.

## Try the demo

The synthetic accounts `alice`, `bob`, `charlie` and `operator` use the demo-only password `ParcelDemo!24`. The seed command adds missing demo records and preserves existing records.

1. Sign in as `alice` and create a shipment for `bob`. Choose **Door to door** or **Pickup point**.
2. Sign in as `operator`, open **Operations**, assign a courier and move the parcel to **Out for delivery** or **Ready for pickup**.
3. Sign in as `bob`, open **Received** and reveal the six-digit code.
4. Sign in as `operator` again. Enter the code in **Parcel desk** and confirm handover.
5. Open the parcel timeline to see the final state and recorded events. Repeat with the other delivery method to demonstrate both paths.

## Optional MongoDB Atlas setup

Use a database user with `readWrite` access to the synthetic demo database and add the backend machine's outbound IP to the Atlas IP Access List. Put the real connection values in the Git-ignored `.env` beside `package.json`. Use the same stable `SESSION_SECRET` across backend instances sharing the database so existing receipt codes remain readable.

```dotenv
MONGODB_URI=mongodb+srv://<APP_USER>:<URL_ENCODED_PASSWORD>@<ATLAS_CLUSTER_HOST>/?retryWrites=true&w=majority
MONGODB_DATABASE=thomas_express_demo
SESSION_SECRET=<STABLE_SERVER_ONLY_SECRET_AT_LEAST_32_CHARACTERS>
PORT=3011
APP_ORIGINS=http://127.0.0.1:3011,http://localhost:3011
```

Confirm the database target before seeding. For the Atlas demo, build and serve the app directly through Express:

```sh
npm ci
npm run seed
npm run build
npm start
```

Open [http://localhost:3011/](http://localhost:3011/). Check [`/api/health`](http://localhost:3011/api/health) for HTTP `200` and `databaseName` set to `thomas_express_demo`. Keep the Atlas URI and session secret in the backend `.env`.

## How it is built

| Layer | Technology and responsibility |
| --- | --- |
| **Frontend** | React and Vite provide the Customer and Operator screens, bilingual interface and embedded Google Maps journey. |
| **Backend** | Express handles sessions, shipment validation, role checks, delivery events and receipt-code verification. |
| **Database** | MongoDB stores accounts, sessions and shipments, including each shipment's tracking history. |

## Tests and release evidence

From the repository root:

```sh
npx playwright install chromium
npm run check
npm run test:e2e
npm run format:check
```

`npm run check` runs the unit, API, persistence and startup checks followed by a production build. The Chromium suite tests the main browser workflows. Both suites use isolated MongoDB instances.

The Phase 1 release passed **37 automated checks** and **17 Chromium cases** locally. The Atlas demo also completed both delivery methods in Chromium. See the [release evidence](progress.md) and [test scenarios](docs/testing.md).

## Project documentation

- [Project scope and acceptance criteria](docs/scope.md)
- [Architecture, shipment states and API](docs/implementation.md)
- [Contribution workflow](CONTRIBUTING.md)
- [Project progress](progress.md) and [current handoff](MEMORY.md)

**Phase 1 independent reviewer** — [ThomasMau0529, PR #11](https://github.com/use1essx/Thomas-express/pull/11#pullrequestreview-6134328186)
