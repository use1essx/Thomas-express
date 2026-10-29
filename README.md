# Thomas Express

**COMP3500SEF Final Project — Group 34 · L02 / T02**

A proposed local parcel delivery and tracking system, inspired by SF Express workflows. This is an independent educational prototype, not an official SF Express product or integration.

參考順豐業務流程嘅本地包裹配送管理系統；使用模擬資料。

## Current status / 實際進度

- Selected course topic: **Logistics Management System** (confirmed by the team representative in chat; original registration evidence still needs checking).
- Business direction: SF Express-inspired parcel management, confirmed on 29 October 2026.
- Scope below is a **draft recommendation pending team agreement**.
- Repository setup and planning documents are being prepared. Application implementation and testing have **not started**. No runnable application is supplied yet.
- Technology stack, named owners and integration leads: **TBC**.

## Proposed minimum workflow / 建議最小流程

Customer creates a shipment → system generates a unique tracking number → Staff confirms collection and assigns a Courier → Courier updates delivery status → Customer views the status history.

Proposed roles: Customer, Staff, Courier. Initial scope: local Hong Kong deliveries, one pickup and one destination, doorstep delivery, synthetic data. See [scope](docs/scope.md).

## Team workflow / 合作方式

Clone once per computer, pull before starting, create a task branch, commit your own work and open a pull request. Another member reviews before the integration lead merges. These are team conventions unless an active branch rule enforces them.

```sh
git clone https://github.com/use1essx/Thomas-express.git
cd Thomas-express
git pull --ff-only
git switch -c feature/your-task
```

Once a branch is ready, commit selected files and push it, then open a pull request on GitHub. See [CONTRIBUTING.md](CONTRIBUTING.md) for the full workflow. Do not put passwords, API keys, real customer data or personal logbooks here.

## Documentation

- [Scope and draft acceptance criteria](docs/scope.md)
- [Team responsibilities — TBC](docs/team.md)
- [Progress Review preparation and dates](docs/review-plan.md)
- [Testing plan — not executed](docs/testing.md)
- [Repository setup and limitations](docs/repository-setup.md)
- [Contribution rules](CONTRIBUTING.md)

## Install, run and test

**Not available yet.** The stack has not been selected and the application has not been implemented. Replace this section with verified environment versions, installation, configuration, seed-data, run and test commands when real code exists. Have a second member reproduce them on a clean checkout.

## Cost approach

Develop and run locally. Ordinary Git clone/pull/push does not incur a per-update fee. No Codespaces, paid service, cloud deployment or automated workflow is configured by this repository bootstrap. Each member is responsible for any cloud development resources they create unless a separate billing arrangement is explicitly enabled.
