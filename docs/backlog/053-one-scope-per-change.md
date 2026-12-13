---
id: 053
title: A change touches one app or the platform, and CI checks only what it touched
status: done # draft | ready | designed | in-progress | in-test | in-review | done | blocked | superseded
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
- 2026-12-13 — gate 2: hak approved commit, push and pull request ("Ja, commit + PRs"); the
  merge waits for a green CI run and a separate go.

<!-- Sections below are filled in by later roles. Don't delete headings. -->

## UX design

_No UI._

## Technical design

_Orchestrator (light mode):_ in `affected-checks.mjs`, `runsPerWorkspace` ignores changed paths that
only the whole-tree markdown checks read (`.md` outside `apps/` and `packages/`, not under
`templates/`). New `scripts/check-scope.mjs` with a pure `scopesOf(paths)` and a thin CLI that reads
`git diff --name-only <base>...HEAD`. `ci.yml` runs it on `pull_request` before the plan step.

## Implementation notes

- `affected-checks.mjs`: new `isRootMarkdown`; `runsPerWorkspace` drops such paths from the "inside a
  workspace" test only for the four `SCOPING_STEPS` (if nothing else is left it still answers false).
  `format:check` and the other whole-tree steps keep the root command, so the markdown is still read.
- New `scripts/check-scope.mjs` (`scopesOf`, `checkScope`, CLI with `--base=`), npm script
  `check:scope`; tests in `check-scope.test.mjs`. `ci.yml`: step `scope` on `pull_request` before
  `plan`, skipped by the label `scope:mixed`.
- Two old tests encoded the old behaviour and were updated: story 029 "a changed path in no
  workspace" (app + `docs/backlog/README.md` now scopes `test`) and story 034 AC3 planted violation
  (the planted file is now `docs/x.json`).
- Orchestrator (light mode, the docs part): the rule "One scope per change" in `CLAUDE.md`, the
  tech-writer writes an app's changelog to `apps/<name>/CHANGELOG.md`, `/feature` and `/fix` run
  `check:scope` before the first push, CHANGELOG.

## Test report

_Light mode: no separate tester run; the orchestrator checked the mapping on the real history._

| AC  | Test(s)                                                                               | Result |
| --- | ------------------------------------------------------------------------------------- | ------ |
| AC1 | `scripts/affected-checks.test.mjs`, `AC1:` tests (run 45416658460 set, two negatives) | pass   |
| AC2 | `scripts/check-scope.test.mjs`, five `AC2:` tests                                     | pass   |
| AC3 | `ci.yml` step `scope` (read); rule text in `CLAUDE.md`, skills, tech-writer           | ok     |

- `npm run test:scripts`: 85 passed. `npm run check:structure`: ok.
- Real history: with the new mapping on commit 701a60c, the change set of run 45416658460 gives the
  workspaces `apps/minesweeper` only, and `test:e2e`, `test`, `lint`, `typecheck` run per workspace
  (`format:check` stays whole tree). Before: whole tree, 1063 s of `test:e2e`.
- `checkScope` on this branch: `platform`; with an added `apps/laz/CHANGELOG.md`: fails with
  `laz, platform`.
- Not verified until the first PR: the CI step itself (label skip, the base SHA of a PR).
- CI: pull-request run 49114648995 green (2026-12-13).

## Review

Round 1, by the orchestrator (light mode). Verdict: **APPROVED**, no findings. Checked: root
markdown is ignored only for the four scoping steps, a root non-markdown file and `templates/` still
widen the scope, the scope CLI diffs against the merge base (`fetch-depth: 0` is set).

## Explanation

A change now belongs either to one app or to the shared platform, never to both. CI had tested every
app even after a change to a single app, because each story also touched the shared changelog and
the story list, and those files belong to no app. They no longer widen the test run: a change to
one app runs only that app's tests (for the last minesweeper fix that is about 18 minutes of other
apps' browser tests saved). A new check makes a pull request red when it touches two apps, or an app
and the platform; hak can allow an exception with a label. Each app now gets its own changelog.
Risk: a platform change that needs an app adapted must now be split into two stories.
Not verified: the new CI step on a real pull request (it runs on the first PR of this branch).

## Retrospective

Light mode: the orchestrator wrote story, design direction, review, docs and Explanation; one
developer run on Sonnet. Full `npm run verify` (mode full) green.

What went wrong:

- Nothing went wrong in the build. Two old tests encoded the old fallback and were updated on
  purpose (Implementation notes).
- Deviation from the new light mode: no separate tester run; the orchestrator checked the mapping on
  the real change set of run 45416658460 instead (Test report).
- Stories 052 and 053 edit the same lines of `CLAUDE.md`, the skills and `CHANGELOG.md`; the second
  merge needs a small conflict resolution.

Proposed changes: none.

### Cost

| Role                        | Round | Model    | Tokens       | Tool uses | Duration |
| --------------------------- | ----- | -------- | ------------ | --------- | -------- |
| developer                   | 1     | sonnet   | 81198        | 7         | 1:15     |
| total (measured)            |       |          | 81198        | 7         | 1:15     |
| orchestrator (main session) |       | opus-5.5 | not measured | n/a       | n/a      |
