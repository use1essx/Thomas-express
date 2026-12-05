# Draft scope / 範圍草案

**Status: Phase 1 direction accepted and execution authorized by the user in chat; whole-team agreement remains unverified.** Updated 29 October 2026. This replaces the earlier doorstep-only recommendation for the current implementation; it is not evidence of course registration or team approval.

## Confirmed by the team representative
- Course: COMP3500SEF; L02 / T02; Group 34.
- Selected topic: Logistics Management System. Original topic registration evidence still needs checking.
- Direction: a parcel-management prototype inspired by SF Express.
- Working repository/product name: Thomas Express.

## Problem and users
A small local courier company needs a consistent record of shipments, courier assignments and delivery events. Customers need to see their own parcel's progress.

| Business participant | Phase 1 responsibility |
| --- | --- |
| Customer, acting as Sender or Receiver | Create shipments; view sent/received parcels; associated Receiver reveals receipt code |
| Seeded demo operator | Assign a named demo courier, confirm collection, record delivery and verify handover |
| Courier / pickup-point staff | Represented by the operator's demo workflow; separate accounts and role hierarchy are deferred |

Basic account/password login, logout and eight-hour cookie sessions are implemented. Customer data is isolated by sender/receiver account links; a fixed operator flag protects operational API actions. Full role/permission management, self-registration and password recovery are deferred. Demonstration accounts are seeded.

## Workflow and acceptance criteria
1. **Create shipment:** authenticated Customer provides names, eight-digit demo phone numbers, pickup address/district, an explicit Receiver account, description and weight greater than 0 and at most 30 kg. Select doorstep address/district or one of three synthetic pickup points. Generate a unique tracking number.
2. **Assignment and collection:** operator assigns a demo courier before collection; both actions have separate audit events.
3. **Delivery and handover:** follow the chosen delivery branch. Only the Receiver can reveal the code; the operator must verify it to finish. Codes expire after 24 hours, lock after five wrong attempts, and can be explicitly reissued while ready.
4. **Tracking:** Customer sees only their own sent/received shipments, chronological history and a Google Maps view of the selected Hong Kong districts. A cross-district shipment shows suggested driving directions. Every accepted state change records time and actor. Refresh to fetch new progress.

Doorstep: Pending collection → Collected → Out for delivery → Delivered by code verification.

Pickup: Pending collection → Collected → On the way to pickup point → Ready for pickup → Picked up by code verification.

No skipping or reversing states. Invalid or unauthorized requests cannot update shipment state. Incorrect six-digit receipt attempts update the attempt counter without completing delivery. Single-document conditional updates guard transitions, event history and handover; concurrent handovers complete only once. Timestamps are stored in UTC and displayed in Asia/Hong_Kong.

## Initial scope boundaries
- Hong Kong local deliveries; synthetic data only.
- One pickup and one destination per shipment; doorstep delivery or staffed demo pickup point.
- React responsive web app and Express API. Local MongoDB is the default, with optional MongoDB Atlas for the demo database. See [implementation](implementation.md).
- One combined Customer/operator application, with selectable English and zh-HK interface text; browser-local language preference. Language changes do not change access or business data.
- No real SF integration, real payments, live GPS, automated courier dispatch or route optimization, international customs, locker hardware, multi-hub sorting or warehouse inventory.
- Cancellation, failed delivery, returns, pricing and notifications are optional future work, not initial commitments.

## Items still requiring human confirmation
- Whole-team acceptance or revision of this scope and implementation defaults.
- Named owners, independent reviewer and integration leads.
- Evidence of original topic registration and current official course instructions.
- A second member reproducing the documented setup; their own contribution/evidence records.

## Current evidence
Application implementation and local checks now exist. See [testing](testing.md) for actual evidence, failures corrected and remaining unexecuted checks. No CI pass, human review, course approval or submission is claimed.
