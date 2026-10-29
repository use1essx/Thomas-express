# Draft test plan / 測試計劃

**No application tests have been executed.** These are proposed cases pending final requirements and implementation. Expected results below are not actual results.

| ID | Scenario | Expected result | Actual result / status |
| --- | --- | --- | --- |
| T01 | Customer creates a valid shipment | One persisted shipment, unique tracking number, initial event | Not run |
| T02 | Missing required shipment fields | Validation error; no incomplete shipment persisted | Not run |
| T03 | Customer accesses another customer's shipment | Access denied; no private shipment details returned | Not run |
| T04 | Staff confirms collection and assigns a courier | Valid assignment and status/event stored | Not run |
| T05 | Unassigned courier attempts an update | Rejected; data unchanged | Not run |
| T06 | Attempt to jump from Pending collection to Delivered | Rejected; data unchanged | Not run |
| T07 | Assigned courier follows the complete valid flow | Delivered status and chronological event history | Not run |
| T08 | Restart the application and query the shipment | Previously committed records remain available | Not run |
| T09 | Another member follows README from a clean checkout | Application starts and demo flow can be reproduced | Not run |

For every execution record: date/time, tester, commit, environment, synthetic input, steps, expected result, actual result, pass/fail and evidence. Record failures before fixes and rerun affected tests.

Choose meaningful automated checks after the stack is selected. No CI workflow is supplied in this bootstrap; GitHub Actions is disabled initially.
