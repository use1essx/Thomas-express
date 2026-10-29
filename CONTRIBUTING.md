# Contributing / 合作規則

These are recommended Group 34 working rules. They are not course regulations. The current private repository does not enforce branch rules under its existing plan.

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
git push -u origin feature/short-task-name
```
5. Open a pull request targeting main. State what changed, how it was checked and any unfinished work. Link the issue.
6. Ask one other member to review. Resolve their comments. The integration lead merges using **Create a merge commit** to retain original commits and authors. Integration leads are TBC; the repository owner handles the initial bootstrap.
7. Delete a merged task branch only after confirming it has no unmerged work. GitHub auto-deletion is enabled and branches can be restored.

## main and review
- main should contain the latest working integrated state once an application exists. It currently contains setup and planning only.
- After bootstrap, use PRs instead of direct pushes to main. No force pushes or deletion of main.
- Review requirement is a team agreement, not a technical access restriction on the current plan.
- Reviewers check scope, correctness, permissions, readability and evidence. Do not approve untested behavior as tested.
- Check locally before merging. There is no CI yet and Actions is disabled. Run/test commands will be added when the stack exists.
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
A task is Done when its agreed acceptance criteria are met, another member has reviewed it, required local checks have been recorded, and related documentation is accurate. Otherwise label it In progress or Planned.

Named responsibilities and final scope must be agreed by the team. See docs/team.md.
