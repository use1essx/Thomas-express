# Draft scope / 範圍草案

**Status: proposed; pending team agreement.** Prepared 29 October 2026. This is not an official specification, an approved feature list, or evidence of implementation.

## Confirmed by the team representative
- Course: COMP3500SEF; L02 / T02; Group 34.
- Selected topic: Logistics Management System. Original topic registration evidence still needs checking.
- Direction: a parcel-management prototype inspired by SF Express.
- Working repository/product name: Thomas Express.

## Proposed problem and users
A small local courier company needs a consistent record of shipments, courier assignments and delivery events. Customers need to see their own parcel's progress.

| Role | Proposed responsibility |
| --- | --- |
| Customer | Create shipments and view their own shipment history |
| Staff | Confirm collection, assign couriers, inspect shipment records |
| Courier | View assigned shipments and record delivery progress |

Role-based login supports these functions. Registration/account provisioning is TBC; seeded demonstration accounts are an option.

## Proposed workflow and acceptance criteria
1. **Create shipment:** authenticated Customer supplies sender/recipient details, one pickup and one delivery address, and parcel description. Required fields are validated. The system creates one unique tracking number.
2. **Collection and assignment:** Staff confirms collection and assigns a Courier. Whether these are separate actions must be finalized in the design.
3. **Delivery:** assigned Courier moves a shipment from Collected to Out for delivery, then Delivered.
4. **Tracking:** Customer sees only their own shipments and a chronological status history.

Draft states: Pending collection → Collected → Out for delivery → Delivered.

Every accepted state change records time, actor and status. No skipping or reversing states in the initial flow. Invalid or unauthorized requests must fail without changing stored data. Detailed validation, concurrency handling and time-display rules remain to be designed and tested.

## Initial scope boundaries (proposed)
- Hong Kong local deliveries; synthetic data only.
- One pickup and one destination per shipment; doorstep delivery.
- Responsive web application is a recommendation; platform and stack remain TBC.
- No real SF integration, real payments, live GPS, automatic routing, international customs, locker hardware, multi-hub sorting or warehouse inventory.
- Cancellation, failed delivery, returns, pricing and notifications are optional future work, not initial commitments.

## Decisions still required
- Whole-team acceptance or revision of this scope.
- Platform/stack, account creation, minimum field validations and assignment rules.
- Named owners, reviewers and integration leads.
- Evidence of original topic registration.
- Acceptance tests based on the final agreed requirements.

## Current evidence
Application design: not completed. Application implementation: not started. Application tests: not run. Draft documents do not count as working software.
