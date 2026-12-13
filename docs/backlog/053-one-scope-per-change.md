---
id: 053
title: A change touches one app or the platform, and CI checks only what it touched
status: ready # draft | ready | designed | in-progress | in-test | in-review | done | blocked | superseded
type: chore # feature | bug | chore
app: platform # platform | <app name>: the backlog the story lives in (docs/backlog or apps/<name>/docs/backlog)
size: S # S | M | L (story 026)
mode: light # light | full (story 052)
branch: feature/053-one-scope-per-change
supersedes: [] # stories this one fully replaces
changes: [] # stories whose behaviour this one modifies
superseded-by:
---

# 053 – A change touches one app or the platform, and CI checks only what it touched

## Original request

> 2. i want a more strict separation between the apps. especially i do not want to run the ci
>    pipeline for all apps, if i change only one app. changes to an app, and changes to the base
>    framework should be separated

## User story

As the sponsor, I want a change to belong to one app or to the platform, and CI to test only that
part, so that an app story does not wait for the e2e runs of every other app.

## Context

CI run 45416658460 (main, 2026-11-24) published bug 051, a change inside `apps/minesweeper` only,
and still ran `test:e2e` for the whole tree: 1063 s of an 18-minute run. The cause is in
`scripts/affected-checks.mjs`: every story also changes the root `CHANGELOG.md` and
`docs/backlog/README.md`, those paths lie in no workspace, and `runsPerWorkspace` then falls back
to the whole tree. Nothing stops one branch from changing the platform and an app together.

**Scope of a path:** `apps/<name>/**` belongs to the app `<name>`; every other path belongs to the
**platform** (factory files, `packages/`, `landing/`, `templates/`, `scripts/`, root files). The
backlog index `docs/backlog/README.md` is shared and belongs to no scope.

## Acceptance criteria

- **AC1:** Given a change set inside one app plus markdown outside every workspace (e.g. the
  backlog index, root `CHANGELOG.md`), when the plan is made in `affected` or `publish` mode, then
  `lint`, `typecheck`, `test` and `test:e2e` run only in that app's workspace; the markdown is
  still read by `format:check` and `check:structure`. The change set of run 45416658460 is a test
  case with the hand expectation `apps/minesweeper` (`scripts/affected-checks.test.mjs`).
- **AC2:** Given a diff against the base, when `node scripts/check-scope.mjs --base=<sha>` runs,
  then it exits non-zero and names the scopes when the diff touches more than one scope (two apps,
  or an app and the platform), and passes for one scope plus the shared backlog index (tested in
  `scripts/check-scope.test.mjs` with hand-written path lists).
- **AC3:** Given a pull request, when CI runs, then the scope check runs before the plan and fails
  the run, unless hak set the label `scope:mixed` on the PR. `CLAUDE.md`, the agents and
  `/feature` and `/fix` state the rule: an app change goes to `apps/<name>/CHANGELOG.md` (created
  on its first entry), the root `CHANGELOG.md` is for the platform and factory only, and a change
  that needs both is split into a platform story first and an app story after.

## Out of scope

- Splitting CI into one job per app (one job with the right scope is enough and keeps one install).
- Moving the existing root CHANGELOG entries into per-app files (that change would touch every app).
- The data-file rule of story 025 (a writer commit still runs the full plan).
- A platform change still runs every app, since every app uses the platform (ADR 0006).

## Open questions

- none

## Decision log

_Every answer or correction from hak and every scope decision, so the story can be
rebuilt without the chat. Append only._

- 2026-12-13 — Q: how strict is the separation? — A: a hard CI check; a PR that touches two scopes
  is red (hak).
- 2026-12-13 — orchestrator: the escape for a change that really must move both is the PR label
  `scope:mixed`, which only hak sets; the root `CHANGELOG.md` stays where it is, so this story does
  not itself touch three apps.
- 2026-12-13 — gate 1: hak approved the story ("Ja, beide frei").

<!-- Sections below are filled in by later roles. Don't delete headings. -->

## UX design

_No UI._

## Technical design

_Orchestrator (light mode):_ in `affected-checks.mjs`, `runsPerWorkspace` ignores changed paths that
only the whole-tree markdown checks read (`.md` outside `apps/` and `packages/`, not under
`templates/`). New `scripts/check-scope.mjs` with a pure `scopesOf(paths)` and a thin CLI that reads
`git diff --name-only <base>...HEAD`. `ci.yml` runs it on `pull_request` before the plan step.

## Implementation notes

## Test report

| AC  | Test(s) | Result |
| --- | ------- | ------ |

## Review

## Explanation

## Retrospective
