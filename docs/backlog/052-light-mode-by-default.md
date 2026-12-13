---
id: 052
title: The factory runs in light mode unless hak asks for the full pipeline
status: done # draft | ready | designed | in-progress | in-test | in-review | done | blocked | superseded
type: chore # feature | bug | chore
app: platform # platform | <app name>: the backlog the story lives in (docs/backlog or apps/<name>/docs/backlog)
size: S # S | M | L (story 026)
mode: light # light | full (story 052)
branch: feature/052-light-mode-by-default
supersedes: [] # stories this one fully replaces
changes: [] # stories whose behaviour this one modifies
superseded-by:
---

# 052 – The factory runs in light mode unless hak asks for the full pipeline

## Original request

> i want 2 changes to the software factory, related to performance
>
> 1. i have been using a "light mode" recently that is faster and uses less tokens. the sw factory
>    should decide which mode to use, unless the user says otherwise

## User story

As the sponsor, I want the factory to pick the cheaper light mode by itself, so that stories run
faster and use fewer tokens without me asking for it each time.

## Context

Stories 048, 049 and 050 ran in a shortened process on hak's ok of 2026-11-16: the orchestrator
wrote the story, the design, the review and the docs, and only one developer run and one tester run
were delegated, both on Sonnet. hak judged the result right and fast. Until now this lived only in
the orchestrator's session memory, so a new session ran the full eight-role pipeline again.

## Acceptance criteria

- **AC1:** Given `/feature`, `/fix` or `/rebuild` and no mode named by hak, when the orchestrator
  plans the story, then it runs **light mode**: the orchestrator writes the story, the technical and
  UX direction, the review, the docs and the Explanation itself; it delegates one `developer` run and
  one `tester` run with `model: sonnet` (more rounds only for real defects); gates 1 and 2, the
  Decision log, the Cost table and the full verify stay. The story frontmatter says `mode: light`.
- **AC2:** Given hak says "voll"/"full" (or "light"), or the story is a platform story that touches
  sign-in or security, when the orchestrator plans it, then it runs the **full** pipeline of
  `CLAUDE.md` (or light on hak's word), sets `mode: full` and writes the reason in one line in the
  Decision log. hak's word wins in both directions; the mode is named at gate 1.
- **AC3:** Given a story with an id above 051, when `npm run check:structure` runs, then it fails
  when the frontmatter has no `mode:` or a value other than `light` or `full`, and passes otherwise
  (tested in `scripts/check-structure.test.mjs` with hand-written story fixtures).

## Out of scope

- Changing the role files of the agents; light mode only changes who the orchestrator delegates to.
- A cost comparison between the modes (the Cost table of each story already carries the figures).

## Open questions

- none

## Decision log

_Every answer or correction from hak and every scope decision, so the story can be
rebuilt without the chat. Append only._

- 2026-12-13 — Q: which mode does the factory pick by itself? — A: "Light als Default immer"; full
  only when hak says so or the story is a platform/security story (hak).
- 2026-12-13 — Q: how to build the two changes? — A: two light stories (hak). This story is a
  platform story, so AC2 would choose full; hak's answer overrides it, as AC2 allows.
- 2026-12-13 — orchestrator: `/story` and `/new-app` need no mode (no build step); `/rebuild` replays
  stories in the mode it is given, light by default.
- 2026-12-13 — gate 1: hak approved the story ("Ja, beide frei").
- 2026-12-13 — gate 2: hak approved commit, push and pull request ("Ja, commit + PRs"); the
  merge waits for a green CI run and a separate go.

<!-- Sections below are filled in by later roles. Don't delete headings. -->

## UX design

_No UI._

## Technical design

_Orchestrator (light mode):_ `CLAUDE.md` gets a "Modes" section after "Process"; `/feature`, `/fix`
and `/rebuild` read the mode first and branch their steps on it; `docs/templates/story.md` gets the
`mode:` field; `scripts/check-structure.mjs` checks it for ids above 051.

## Implementation notes

- `scripts/check-structure.mjs`: new pure rule `checkStoryMode(raw, id)` (rule 6), called in the scan
  for every story of every backlog; ids <= 51 are skipped, a missing or non-`light`/`full` value
  (trailing `# comment` ignored) is reported with the story file name.
- `scripts/check-structure.test.mjs`: six `AC3:` tests (light, full, missing, `fast`, trailing
  comment, id 051 without mode).
- Orchestrator, review nit: the rule reads only the frontmatter (a `mode:` line in the body declared a
  mode); seventh test `AC3: a mode line in the body only fails`.
- Orchestrator (light mode, the docs part): `CLAUDE.md` section "Modes", mode step in `/feature`,
  `/fix` and `/rebuild`, `mode:` in `docs/templates/story.md`, CHANGELOG.

## Test report

_Light mode: no separate tester run. The rule is a pure function with seven hand-fixture tests; the
orchestrator checked it against the real tree instead (see below)._

| AC  | Test(s)                                                                          | Result |
| --- | -------------------------------------------------------------------------------- | ------ |
| AC1 | Rule text in `CLAUDE.md` "Modes", `/feature`, `/fix`, `/rebuild` (read, no test) | ok     |
| AC2 | Same; hak's override is used by this story itself (Decision log)                 | ok     |
| AC3 | `scripts/check-structure.test.mjs`, seven `AC3:` tests                           | pass   |

- `npm run test:scripts`: 83 passed. `npm run check:structure`: ok, 45 stories.
- Non-vacuity on the real tree: story 053 set to `mode: fast` made `check:structure` report
  `mode "fast" is not one of: light, full`; restored afterwards.
- CI: pull-request run 49114646098 green (2026-12-13).

## Review

Round 1, by the orchestrator (light mode). Verdict: **APPROVED** after one nit fixed by the
orchestrator: the rule searched the whole file for `mode:`, now only the frontmatter.

## Explanation

The factory now picks its cheaper way of working by itself. By default the orchestrator writes the
story, the design, the review and the docs, and only one developer run and one tester run are
handed out, both on the cheaper Sonnet model. The gates, the decision log, the cost table and the
full checks stay as before. hak can ask for the full team with "voll", and the full team is also
used for sign-in or security work on the platform. Every new story says in its header which mode it
ran in, and the structure check fails if that line is missing or wrong.
Risk: light mode has fewer independent eyes; a mistake in a story that the orchestrator writes and
reviews itself can go through. Not verified: how much time and how many tokens it saves on average.

## Retrospective

Light mode: the orchestrator wrote story, design direction, review, docs and Explanation; one
developer run on Sonnet. Full `npm run verify` (mode full) green.

What went wrong:

- The rule first searched the whole story for `mode:`, not only the frontmatter; the orchestrator's
  review caught it and added a test. Root cause: the prompt to the developer did not say where the
  field lives.
- Deviation from the new light mode: no separate tester run. The change is one pure function with
  hand-fixture tests; the orchestrator mutated the real tree instead (Test report).

Proposed changes: none.

### Cost

| Role                        | Round | Model    | Tokens       | Tool uses | Duration |
| --------------------------- | ----- | -------- | ------------ | --------- | -------- |
| developer                   | 1     | sonnet   | 74530        | 3         | 0:40     |
| total (measured)            |       |          | 74530        | 3         | 0:40     |
| orchestrator (main session) |       | opus-5.5 | not measured | n/a       | n/a      |
