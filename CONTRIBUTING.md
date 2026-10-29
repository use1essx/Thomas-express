# Contributing / 合作規則

These are recommended Group 34 working rules. They are not course regulations. The current private repository does not enforce branch rules under its existing plan.

## Required records / 每位人類及 AI 貢獻者必須遵守

Before work, read [MEMORY.md](MEMORY.md) and [progress.md](progress.md). After **every** project change, update both before handoff or preparing a commit/PR, including changes to code, UI/UX, documentation, tests, configuration, tools or decisions.

- `progress.md` is the dated execution/report evidence log: actual actor, what/why, affected files, exact checks/results or Not run, open work, and real commit/PR links when available. Preserve history and make corrections as dated additions.
- `MEMORY.md` is the concise current handoff: actual status, root causes, decisions/constraints, evidence references and the next concrete step. Historical test passes are not fresh execution results.
- Preserve both files during cleanup. Use them instead of creating competing root planning/status ledgers; keep scoped specifications under `docs/` and link them from these records.
- These shared files support the report but do not replace personal logbooks, declarations or independent human review. Record real work and attribution only.

For UI/UX work, follow the `impeccable` and `landing-page-design` guidance and [current UI/UX plan](docs/ui-ux-improvement-plan.md), with user instructions and project scope taking precedence. Keep the existing brand and English/zh-HK support; record actual desktop/mobile verification and any unexecuted checks.

**Publishing requires an explicit user request.** Keep work local until the user asks to push/publish; do not automatically push or create/update a remote PR.

## Daily workflow
1. Use your own GitHub account; keep your Git author name/email associated with it. Do not share passwords.
2. Clone once per computer. Start each new task from an up-to-date main:
```sh
git switch main
git pull --ff-only
git switch -c feature/short-task-name
```
3. Keep one task per branch: feature/create-shipment, fix/status-transition, docs/use-cases.
4. Commit only intended files. Check the diff and staged files first:
```sh
git status
git diff
git add path/to/file
git diff --cached
git commit -m "feat: describe the actual change"
```
5. Only when the user explicitly asks to publish/push, push the task branch and open a pull request targeting its intended base. State what changed, how it was checked and any unfinished work. Link the issue and keep both canonical records current.
6. Ask one other member to review. Resolve their comments. The integration lead merges using **Create a merge commit** to retain original commits and authors. Integration leads are TBC; the repository owner handles the initial bootstrap.
7. Delete a merged task branch only after confirming it has no unmerged work. GitHub auto-deletion is enabled and branches can be restored.

## main and review
- Keep main as the latest reproducible integrated state. See MEMORY.md for the current release/handoff and progress.md for actual publication and verification records.
- After bootstrap, use PRs instead of direct pushes to main. No force pushes or deletion of main.
- Review requirement is a team agreement, not a technical access restriction on the current plan.
- Reviewers check scope, correctness, permissions, readability and evidence. Do not approve untested behavior as tested.
- Check locally before merging using the commands in README. Actions is disabled; record actual local results rather than claiming CI passed.
- If git pull --ff-only fails, stop and inspect the divergence. Do not solve it with reset --hard or force push. Coordinate with the integration lead.
- Commit messages: feat:, fix:, docs:, test:, chore:. Prefer small changes with clear reasons.

## Data and evidence / 資料及證據
- Synthetic parcel, address and account data only. No real customer details, passwords, tokens or API keys.
- Keep local secrets in .env; commit only a redacted .env.example if configuration is introduced.
- Do not upload dependency folders, generated builds, local databases, large videos or archives.
- Each contributor records their own work truthfully. Commit count is not a measure of contribution quality.
- Record pair work and non-code work accurately. Do not invent meeting history, test passes, owners or completion dates.
- Personal logbooks stay with each member. Shared meeting minutes should contain only necessary project information, with links to real evidence.
- Document external sources and AI assistance according to current course declaration requirements; contributors remain responsible for understanding and verifying submitted work.

## Definition of done
A task is Done when its agreed acceptance criteria are met, another member has reviewed it, required local checks have been recorded, both `progress.md` and `MEMORY.md` are updated, and related documentation is accurate. Otherwise distinguish technical completion from outstanding review, or label it In progress/Planned.

Named responsibilities and final scope must be agreed by the team. See docs/team.md.
