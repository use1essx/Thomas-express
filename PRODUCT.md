# Thomas Express product context

<!-- impeccable:product-schema 1 -->

Updated 2026-10-30 (Hong Kong time). Derived from the user's confirmed direction, README.md, docs/scope.md and the current implementation. Whole-team approval remains unverified; this context does not supersede repository instructions or course evidence. All human/AI changes must update progress.md and MEMORY.md under AGENTS.md/CONTRIBUTING.md.

## Platform

web

## Users

- Customer, acting as Sender or Receiver, creates a local parcel shipment, checks its progress and confirms receipt through a code.
- A seeded demo operator assigns couriers, records delivery progress and verifies handover. Separate Staff/Courier permission hierarchies are deferred.
- The user confirmed that the next UI/UX improvement should prioritize Customer sending/receiving and mobile usability.

## Product Purpose

An independent SF Express-inspired educational logistics prototype for COMP3500SEF Group 34. Demonstrate a traceable local parcel journey using synthetic accounts, addresses and parcels.

## Operating Context

One responsive React application serves Customer and operator, sharing an Express API and local MongoDB. Doorstep delivery and staffed synthetic pickup points are supported. Receipt codes are single-use, valid for 24 hours and locked after five incorrect attempts; operator reissue is available while ready. The journey uses Google Maps for suggested road directions between the selected Hong Kong districts. Parcel progress comes from recorded shipment events.

## Capabilities and Constraints

- React/Vite, Node.js 24, Express and MongoDB; local development, no paid/cloud services required.
- Basic login, Customer data isolation and a fixed operator flag; no public registration or full RBAC.
- English and Traditional Chinese for Hong Kong, with browser-local preference and Hong Kong time display. Business data and machine/API values retain their original form.
- Keep existing shipment states, assignment/handover rules, audit history and access boundaries during visual refinement.
- No real SF integration, payment, SMS, live GPS, international delivery, locker hardware or native mobile installer.
- No git push or remote PR creation/update unless the user explicitly asks to push. The user authorized publication of the current App/planning/cleanup snapshot and main integration on 2026-10-30; future publication still needs an explicit request. UI/UX implementation is not included in that authorization.

## Brand Commitments

The user explicitly selected preserving the existing Thomas Express identity while improving readability, task flow and mobile usability. Keep its name, parcel mark and orange/sage identity. Existing styles are visual evidence; refinements must not invent a different brand, real service guarantees or marketing claims.

## Evidence on Hand

Application source, synthetic seed data, README.md, progress.md, MEMORY.md and docs/implementation.md. The last implementation checks recorded 33 unit/API/persistence/startup tests and 11 browser cases passing. New planning measurements and their limitations are recorded in docs/ui-ux-improvement-plan.md. There is no evidence of real customers, testimonials, service performance, whole-team approval or course submission.

## Product Principles

1. Put the parcel and next useful action before promotional decoration.
2. Make state, recipient responsibility and handover requirements clear.
3. Keep English/zh-HK equally usable on desktop and mobile.
4. Preserve traceability and access boundaries as the interface changes.
