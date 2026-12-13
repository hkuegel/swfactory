# Software Factory

This repo is a **software factory**: TypeScript/React apps built by a team of
specialised Claude Code subagents (`.claude/agents/`), each owning one role in the
development process. The factory (this file, `.claude/`, `docs/templates/`) and the shared
**platform** (`packages/platform/`: sign-in, app shell, design tokens) are kept apart from
the **apps** (`apps/<name>/`) built with them (ADR 0006). The main Claude session acts as
the **orchestrator** — it hands work from one agent to the next via files in `docs/`, and in light
mode (the default, see "Modes") it covers most roles itself.

The human (hak) is the **sponsor**: approves scope, answers open questions and
approves merges.

## Roles

| Agent           | Role                        | Owns / writes                                                                                       |
| --------------- | --------------------------- | --------------------------------------------------------------------------------------------------- |
| `product-owner` | Requirements, user stories  | `docs/backlog/*.md`, `apps/*/docs/backlog/*.md` (story, acceptance criteria)                        |
| `architect`     | Technical design, decisions | "Technical design" section of the story, `docs/adr/*.md`, `apps/*/docs/adr/*.md`                    |
| `ux-designer`   | UI structure, states, a11y  | "UX design" section of the story                                                                    |
| `developer`     | Implementation + unit tests | `packages/platform/src/**`, `apps/*/src/**`                                                         |
| `tester`        | Verification against ACs    | `**/*.test.ts(x)`, `**/e2e/**`, "Test report" section                                               |
| `reviewer`      | Code + security review      | "Review" section of the story (read-only on code)                                                   |
| `devops`        | Build, CI/CD, tooling       | `package.json` scripts, configs, `scripts/`, `templates/app/`, `.github/workflows/`                 |
| `tech-writer`   | User/dev documentation      | `README.md`, `apps/*/README.md`, `CHANGELOG.md`, `apps/*/CHANGELOG.md`, `docs/**`, `apps/*/docs/**` |

Subagents cannot call each other — only the orchestrator delegates. Pass each agent
the story file path; the story file is the single source of truth for a feature.

**Factory files** (`CLAUDE.md`, `.claude/agents`, `.claude/skills`, `docs/templates`)
change only through hak-approved retro proposals or an approved story AC. The orchestrator
assigns such edits (normally to `devops`) and reviews the diff before gate 2. A step that
can't be split into green steps may be given to one agent across roles; it's recorded in
the story's Implementation notes.

## Process

```
idea ─▶ product-owner ─▶ [GATE 1: hak approves story → story committed on main]
     ─▶ architect (+ ux-designer if UI) ─▶ developer ─▶ tester
     ─▶ reviewer ──CHANGES_REQUESTED──▶ developer (max 3 rounds, then escalate to hak)
              └─APPROVED─▶ tech-writer ─▶ explanation ─▶ retro ─▶ [GATE 2: hak approves retro proposals + commit]
```

Story status (frontmatter `status:`) moves through:
`draft → ready → designed → in-progress → in-test → in-review → done`
(`blocked` at any point, with the reason in "Open questions"; `superseded` when a
newer story replaces it).

## Modes

Every story runs in one of two modes, written in its frontmatter (`mode: light | full`, checked by
`npm run check:structure` for ids above 051, story 052):

- **light (default):** the orchestrator writes the story, the technical and UX direction, the review,
  the docs, the Explanation and a short retro itself. It delegates one `developer` run and one
  `tester` run, both with `model: sonnet`; a further round only for a real defect. Gates 1 and 2, the
  Decision log, the Cost table, the hand oracle and a full `npm run verify` stay. Stories 048-050 ran
  this way (hak's ok of 2026-11-16).
- **full:** the pipeline below, every role delegated. Used when hak says "voll"/"full", or for a
  platform story that touches sign-in or security.

The orchestrator names the mode at gate 1. hak's word wins in both directions ("light", "voll"); a
mode other than the default gets one line with the reason in the Decision log.

Workflow entry points (skills in `.claude/skills/`):

- `/feature <idea>` — full pipeline for a new feature (platform or an app)
- `/story <idea>` — only refine an idea into a story (no implementation)
- `/fix <description>` — reproduce with a failing test, fix, verify, review
- `/new-app <name> [title]` — create a new app from the skeleton in `templates/app/`
- `/rebuild <app> [up-to NNN]` — regenerate one app from its backlog on a fresh branch,
  starting from the app skeleton and the current platform

## Baseline

The baseline is the **platform plus the toolchain**: the factory, `packages/platform/`
(Google and guest sign-in, e2e sign-in fake, app shell, design tokens, shared helpers), the
tests, CI, the dist check and the app skeleton `templates/app/` — no domain code. Apps
are everything under `apps/`. `/rebuild <app>` regenerates one app from the skeleton and the
current platform and replays only that app's done stories. The git tag **`base`** is
unchanged and marks the **pre-split** baseline (single-app layout, stories 001 and 004 as
the technical login); it is no longer a rebuild start. Move the tag only on hak's
explicit decision.

## Traceability

The backlog must be enough to rebuild the app without any chat history:

- **Original request** — hak's words, verbatim, in every story.
- **Decision log** — every answer and correction from hak, and every scope decision of
  the orchestrator (e.g. dropping a designed element), appended at once, never edited.
- **Links** — `supersedes:` / `superseded-by:` when a story replaces another,
  `changes: [NNN/ACx]` when it modifies parts of one. A rebuild replays an app's done
  stories in id order and skips `superseded` ones. When a story adds an option that changes
  earlier behaviour only while enabled, `changes:` lists every earlier AC that is false in
  the enabled state, and those ACs are annotated "holds while <option> is off".
- **Commit early** — the approved story is committed on `main` at gate 1, before any code.
- **Public repository** — names of clients, their internal tools and other confidential terms
  never appear in plain text in a tracked file (stories, Decision-log quotes, tests, comments,
  memory): quotes are shortened with `[… withheld]`, checks keep such words as hashes. Before
  the first push of a story branch the orchestrator searches the branch for the terms hak
  named as confidential.
- **Tests as oracle** — e2e tests named after ACs verify that a rebuild behaves the same.

## Learning

- **Agent memory** — each agent has `memory: project` and keeps its own lessons in
  `.claude/agent-memory/<agent>/MEMORY.md` (in git, so every lesson is reviewable
  and revertable). Role-specific lessons only. Before handing over, an agent checks its new
  memory lines against the story's recorded deviations; a recipe the story disproved is reworded.
- **Team knowledge** — lessons that apply to everyone go into this file or an ADR,
  never into one agent's memory. Agents propose them as "Suggested for CLAUDE.md".
- **Retro** — after each story the orchestrator analyses what went wrong and proposes
  concrete edits to agents, this file or the templates. Only hak-approved proposals
  are applied; agents never rewrite their own role files.
- **Proposal numbers (P27, hak 2026-11-14):** numbered once across the backlog and never reused, so an
  approved rule can be named unambiguously. A proposal pending approval is named by its number, and the
  number is not given to another rule while it is open.

## Conventions

- **Decide, don't ask:** when there is one clearly correct answer, the orchestrator decides it
  and records it in the Decision log. It asks only for genuinely open questions or for a
  decision that is costly to reverse (story 026).
- **Progress in the chat:** the orchestrator writes the progress in the chat while the pipeline
  runs — one short line per step (what ran, what it answered, what it decided), not a wall of
  text, so hak can follow without opening the story (story 026, R7).
- **A look is chosen, not described (P51, hak 2026-11-21):** for a story whose goal is a look
  ("spektakulär", "schön"), the orchestrator shows hak two or three concrete style directions at
  gate 1, and the developer delivers screenshots for hak before the tester runs (story 050).
- **Small stories:** stories stay small, one checkable behaviour each, so progress is trackable. `size: S`
  (at most three ACs, only the Explanation record) is the default; `M` needs a reason and `L` is for
  several behaviours that must move together (story 026, R8). A smaller story also gives a shorter Test
  report and a cheaper gate 2.
- **One question message:** all open questions are asked in one message at gate 1; after that the
  pipeline runs to gate 2 without stopping, unless a step is really blocked (story 026, R2).
- **Proportionate path (P6, hak 2026-11-13):** a story whose ACs are only measurable design bounds
  (no logic, no data flow, no new file) skips the architect section, needs no ADR, and gets one
  review round: the ux-designer states the values, the tester measures them. The oracle, the word
  caps and the accessibility checks stay.
- **Stories:** `NNN-short-slug.md`, created from `docs/templates/story.md`, in
  `docs/backlog/` (platform) or `apps/<name>/docs/backlog/` (an app; frontmatter
  `app: platform | <name>`). Numbers are global across all backlogs; the root
  `docs/backlog/README.md` lists every story. Acceptance criteria are numbered
  `AC1, AC2, …` in Given/When/Then form; tests reference them in their names (e.g. `it('AC2: shows an error when …')`).
  After changing a status in `docs/backlog/README.md`, run `npx prettier --write docs/backlog/README.md`
  (the column width follows the longest status).
- **Story record:** from story 013 on, a done story has a `### Cost` table in its
  Retrospective (one row per agent run, orchestrator row "not measured" or "estimate", row labels plain text
  without `*` or `_` so every reader counts the same rows), a
  Review section that lists every item of the versioned `.claude/agents/reviewer-checklist.md`
  with its result, and a non-empty "Explanation" section (at most 15 lines of at most 120 characters, plain language;
  shown in German at gate 2). `npm run check:structure` enforces the Cost table and the
  Explanation for `status: done` stories with an id above 012.
- **ADRs:** `docs/adr/NNNN-title.md` (platform) or `apps/<name>/docs/adr/NNNN-title.md`
  (an app; numbers global) from `docs/templates/adr.md`, for any decision
  that's costly to reverse (new dependency, state management, API contract, …).
- **One scope per change (story 053):** a branch touches one scope: one app (`apps/<name>/**`) or
  the platform (everything else: factory files, `packages/`, `landing/`, `templates/`, `scripts/`,
  root files). The backlog index `docs/backlog/README.md` is shared. An app's changelog entries go
  to `apps/<name>/CHANGELOG.md` (created on its first entry); the root `CHANGELOG.md` is for the
  platform and the factory. A change that needs both is split: a platform story that keeps the apps
  working first, then the app story. CI fails a pull request that touches two scopes
  (`npm run check:scope -- --base=<sha>`) unless hak set the label `scope:mixed`; markdown outside
  the workspaces does not widen what CI tests, so an app change runs only that app's checks.
- **Branches:** one per story, `feature/NNN-slug` or `fix/NNN-slug`. Agents never
  commit, push or merge unless hak says so. Agents use only read-only git commands and
  `git mv`; they never stage, unstage, commit or reset. Throw-away diagnostic commits
  (`chore(diag) … drop me`) are squashed or dropped before merge; temporary workflows and
  their runs are removed.
- **Git identity:** before the first commit on a machine, the orchestrator asks hak for the
  identity and sets it in the repository (`git config --local`), never globally.
- **Definition of Done:** all ACs covered by passing tests, `npm run verify` green,
  reviewer verdict APPROVED, README/CHANGELOG updated where user-visible, and a green CI
  run of the story branch on GitHub (run id in the Test report). While a push doesn't
  start CI, the orchestrator starts it with `gh workflow run CI --ref <branch>`.
- **Measurement scripts:** a script that measures or checks something (fps, sizes, …)
  first verifies that its scenario is non-vacuous (e.g. the game keeps running, something
  animates) before it reports a number.

## Tech stack

- React 19 + TypeScript (strict), built with Vite
- npm workspaces: `packages/platform` (shared code, consumed as source, never built) and
  `apps/*` (ADR 0006)
- Vitest + Testing Library (unit/component), Playwright (e2e)
- ESLint (flat config, typescript-eslint) + Prettier
- Styling: CSS Modules. No UI framework or state library without an ADR.

## Code layout

```
packages/platform/      shared code, imported as `@swfactory/platform` (ADR 0006)
  src/auth/             Google + guest sign-in, e2e sign-in fake
  src/shell/            app shell (title + children)
  src/components/       shared, generic UI components
  src/lib/              framework-agnostic helpers
  src/styles/           generic design tokens (tokens.css), base.css
  src/test/             test setup, shared token rules
  config/               createAppViteConfig(), createAppPlaywrightConfig()
  e2e/                  sign-in specs (smoke, auth, auth-guest); every app runs them
  dist-check.json       dev-only strings that no production build may contain
apps/<name>/            one app
  src/main.tsx          composes AuthProvider + AppShell title="…" + the app
  src/features/<name>/  feature-sliced code: components, hooks, api, tests colocated
  src/tokens.css        app-specific design tokens (extend the platform's)
  e2e/                  the app's Playwright specs
  e2e/pages/            checks of the published build (npm run test:pages)
  docs/backlog, docs/adr  the app's stories and ADRs
  dist-check.json       the app's own dev-only strings and budgets (optional)
landing/                factory page at the site root: own workspace, rendered to HTML at build time, ADR 0011
  e2e/pages/            checks of the published root page (npm run test:pages)
templates/app/          app skeleton, copied by /new-app (scripts/new-app.mjs)
_site/                  deploy output of `npm run build:pages` (gitignored): root page + one directory per app
scripts/                check-dist.mjs, check-structure.mjs, new-app.mjs, build-pages.mjs, serve-pages.mjs
```

Platform code never names or imports an app (`npm run check:structure` fails on it). A
workspace's `src/` follows the same layout rules (feature-sliced, `components/`, `lib/`).

- Function components and hooks only; named exports; one component per file.
- Tests live next to the code: `Foo.tsx` + `Foo.test.tsx`.
- Query UI by role/label in tests (`getByRole`), not by test IDs or classes.
- **Test proportionality:** one test per AC at the cheapest level that shows it — usually
  one e2e test per AC (or per group of related ACs), which is also the `/rebuild` oracle.
  Unit tests only for logic with branches (reducers, mappings, parsing, timeouts); no
  component test that repeats what an e2e test already shows. Probes beyond the ACs are
  kept as tests only if they found a defect or cover a real risk (security, races);
  otherwise they're listed in the Test report as "checked, OK". The architect names the
  minimal test set in the Technical design; if a design has separate rules for the first and
  the last item (row, year), it includes the case where both are the same item (N = 1). e2e
  specs assert an AC's intent, never design values (exact colours, pixel sizes) — those live in the tokens and their test.
  Counters and state prove that code ran, not that pixels changed: every check of a visual
  effect includes at least one pixel or frame comparison, and logic that depends on real
  frame timing gets one real-loop test that proves the effect plays, not only that it ends.
  A pixel-diff tolerance is backed by the measured maximum noise (stated in a comment),
  measured on every platform the tests run on, not only the CI runner; a bound that is
  loosened must show a non-vacuity measurement in the Test report.
  A flash or rate limit in an AC is tested on the luminance of rendered frames, never on a probe
  counter of effects started (P52, hak 2026-11-21, story 050).
  Tests never write into DOM the app renders (e.g. live regions); they reset state through
  the UI or the clock. When existing cases are rerun for a new option, or a rule is
  mutation-checked, at least one case must actually move the result (a strict difference);
  inputs at a cap hide changes.
  **Non-vacuity:** a test may not compare its subject with the same source it reads (the page
  against the file the test also reads cannot be falsified) — pin a hand value as well; and a
  negative assertion must be triggered by text that differs from the value already shown, since
  filling a field with its own text fires no change handler. Assert values from a hand oracle,
  not values the code under test computes. A test that asserts a network request must name the
  mode it is measured in (dev server or built site); against the built site, assert the values,
  not the request. A test comment that says a wording is not asserted must not assert it, and a
  formatter must not print a value the user did not enter (a day inside a month-only label). The
  mutation runner restores inside a `finally`, so an interrupted run cannot leave a mutation in the
  tree, and it says where the composition of a count cannot be read from the printed refs instead
  of claiming it (story 047, P46, hak's approval of 2026-11-16; the second half of P38, which
  covers the backup, so hak may fold it into P38). A case that says a rule cannot bind on an
  asserted number is checked against that number first, because a control the rule caps is a
  falsifier of that rule; the case is named as what it pins, not as a falsifier of one rule
  alone (story 047, nit 10, the tester's lesson, not a numbered rule).
- **Independent tests:** tests of one feature don't depend on another feature's layout or
  tab order — e.g. an auth test asserts that focus left the auth controls, not which game
  control it landed on. No counted Tab sequences and no raw coordinates of elements that
  may move: focus by role or Tab until the target has focus, and call
  `scrollIntoViewIfNeeded()` before raw input. Views with continuous motion are paused via
  their dev-only probe (or reduced motion) before any `click()`; click by coordinates only
  when the live motion itself is under test. e2e specs look up table cells by their column
  header (header index or accessible name), never by position (`last()`, a fixed `nth`,
  `$`-anchored text), because later stories add columns. e2e helpers that find values by
  label (`dt` text, region name) are scoped to their region; `getByRole` matches `name` as a
  case-insensitive substring unless `exact: true` is set, and later stories add blocks with
  the same labels.
- **Runner environment:** e2e runs on the Ubuntu runner with DejaVu fonts only; headless
  Chromium renders WebGL with SwiftShader on every machine. Layout checks at narrow widths
  must hold with wider fonts; pixel comparisons across systems leave text out and compare
  it as DOM/text; computed styles are read only after transitions ended (`getAnimations()`
  empty); software-GL specs run with one worker on CI. Playwright `testIgnore`/`testMatch` globs
  are matched against absolute paths and are anchored (e.g. `**/e2e/pages/**`).
- **Sum lines stay readable on a small screen:** the sum lines of a table wider than the
  viewport are paragraphs outside the scrolling wrapper, not cells inside it; a test that reads
  them as a table row fails at 320 px (story 047, P43, hak's approval of 2026-11-16).
- **A wide table names its addends:** a table with more than about ten columns needs one line
  below it that names the columns the reader adds to reach the printed total, so the total can
  be checked without counting columns by hand (story 047, P44, hak's approval of 2026-11-16).
- **Hand oracle:** the expected number is written by hand in the test, never read from the same table,
  parser or fixture the code uses to answer; a fix of a parser is tested through its caller, not only
  through the exported function (story 026, R3 and nit 6). A hand value for a sum line adds up the
  figures the app shows, because the last part of a reading order is derived from its total and may
  differ from its own rounding (story 047, P45, hak's approval of 2026-11-16). Every product and
  every sum inside a hand comment adds to the total that comment names, and the comment names its
  unit, Cent or micro-euro, next to the figures it counts (story 047, P45, nits 8 and 9).
- **Which checks run:** `npm run verify` runs the checks a change can affect; durations are reported,
  never asserted. A run that publishes to `main` is always a full run, and the gate 2 full run is the
  oracle for what the mapping could have missed (story 026, R4). Call the full run as
  `node scripts/verify.mjs --mode=full --no-record`, not as `npm run verify --mode=full`: npm eats the flags
  as npm config, the script falls back to the affected mode, and a recorded run reports "nothing to run"
  (story 045, P36, hak's approval of 2026-11-15).
- **No live request, no repository read** in a test, and the mode is named in every call; a script that
  a test imports runs its scan only when it is executed directly (story 026).
- **Markdown prose lines:** written within 100 characters by the writer. Prettier with
  `proseWrap: preserve` (this repo's config) only re-pads tables, it does not reflow prose, so
  a long prose line is a writing miss, not a formatting miss (story 047, P48, hak's approval
  of 2026-11-16).
- **Cost table carries data:** a row is measured or says `not measured` with the reason; a table that
  is `n/a` in every row is ceremony (story 026, R5).
- **No-script pages:** a page that must work without scripts is checked on the built site
  (`npm run test:pages`), never on the dev server.
- **Shared e2e helpers:** an app's shared e2e helpers live in one `e2e/<app>.helpers.ts`
  that every spec imports; never copy them. Helpers that read pixels or resolve colours share
  one resolver; values are resolved outside `page.evaluate` and passed in, never re-resolved per
  helper.
- **Time and randomness** never inside reducers: pass `now` or a seed in the action. e2e
  tests control time with Playwright `page.clock`; a dev-only hook only if that doesn't
  work.
- No `any`, no non-null `!` without a comment explaining why.
- **Generated code:** code that is copied or generated (e.g. `templates/app`) is exercised
  by `npm run verify`. Shared test helpers reject inputs that would make a test pass
  vacuously (blank names, empty lists).
- **Render loops:** inline styles written from a render loop are also written when the
  loop doesn't run (forced colours, reduced motion, inactive scene) and on every
  re-attach.
- Optional props that receive CSS-module classes or refs are typed `prop?: T | undefined`
  (required under `exactOptionalPropertyTypes` + `noUncheckedIndexedAccess`).
- **Text inputs with negatives:** an input whose allowed range includes negative values uses
  `inputMode="text"`; iOS numeric/decimal keypads have no minus key.
- **Money:** integer cents at module boundaries and string-based parsing of user input (no
  `parseFloat`); round only where the story's convention says, and derive the last part of a
  "parts sum to total" breakdown instead of rounding it separately. When the reading order that
  gives that derived part crosses two tables, one module owns it, so the per-table rounding
  functions do not derive their own last part (story 047, P47, hak's approval of 2026-11-16).
  The base that owns the derived part is the shown total of the whole order, not the per-part
  base of one table (story 047, gate 2).
- **Network timeouts:** every network call that keeps the UI in a progress state needs a
  timeout (AbortController + named constant) that ends in the error state — no UI state
  may stay pending forever. Only interactive steps (e.g. a provider popup) are exempt.
- **Dev-only code** must never reach a production build (checked per app):
  - test fakes (e.g. the e2e sign-in fake) via
    `import.meta.env.DEV && import.meta.env.MODE === '<mode>'`; never shipped, whatever
    build setting is on;
  - dev-only features via `import.meta.env.DEV`;
  - one exception, guest sign-in (ADR 0010): available in development or when the public
    build setting `VITE_GUEST_ONLY` is `'true'`, via
    `import.meta.env.DEV || import.meta.env.VITE_GUEST_ONLY === 'true'`; Google sign-in is
    then left out via `import.meta.env.VITE_GUEST_ONLY !== 'true'`. Only the GitHub Pages
    deploy build (`npm run build:pages`) sets it; never put it in `.env.local`;
  - in every case written out literally at every use site — never a shared constant or
    runtime flag — so Vite drops the code (a `VITE_*` setting is replaced by a literal at
    build time; a value read at runtime is not);
  - their identifying strings are added to `dist-check.json` (`forbidden` for every build;
    `standard` / `guestOnly` for strings that depend on the build setting) of the
    workspace that owns the code (`packages/platform/` for platform code, else the app) in
    the same change; `npm run verify` fails if they appear in an app's `dist/` or in the
    deploy output `_site/` (`scripts/check-dist.mjs`). The platform's strings cover every app, new ones included;
  - helpers used only by dev-only code (lookup tables, counters) live inside the guarded
    function, never at module level, because they survive tree-shaking and `check-dist`
    can't see them.
- **Styling:** colours, radii, type sizes and durations come from the generic tokens in
  `packages/platform/src/styles/tokens.css` and the app's own `apps/<name>/src/tokens.css`
  (ADR 0004, 0006); a token belongs to the platform iff a platform module reads it. No
  colour literals or `font-family` in CSS modules; dark mode only in the token files;
  every `transition` uses `var(--duration)`. Every state cue also exists as a
  border, outline or glyph, so it survives forced colours. A chart series may be a plain
  colour in the normal view when a token test enforces its contrast against the surface and
  against every other series; the non-colour cue then lives in the forced-colours block. A
  paint that differs by media query is chosen in CSS; a value only React knows (`url(#useId)`)
  is passed as an inline custom property, never as the `fill` attribute. The token test of the
  platform and of every app (`src/tokens.test.ts`, shared rules in
  `@swfactory/platform/test/tokenRules`) enforces this over the CSS, with the contrast pairs
  the modules actually paint. Values derived from tokens are `calc()` over the token, never a hand-rounded number. Variant
  selectors (e.g. `[data-view]`) wrap their scoping part in `:where()`, so forced-colours
  and other override blocks still win. In rendered scenes (canvas, WebGL), contrast is
  checked on rendered pixels in e2e; passing token pairs are necessary, not sufficient. Code that
  reads CSS values at run time accepts every notation a minifier may produce (e.g. a three-digit
  colour), and an app with such code checks it on the published build in its own
  `apps/<name>/e2e/pages/*.pages.spec.ts`.
- **Config:** `VITE_*` values are public (inlined into the bundle) — never put secrets
  there. Per-developer values go in `.env.local` in the repo root (gitignored, shared by
  all apps), documented in `.env.example`. `VITE_GUEST_ONLY` is set only by `npm run build:pages`;
  never in `.env.local`.
- **CI deploys:** a CI deploy uses a workflow-level concurrency group per ref, so runs on `main`
  are serialised and an older run never deploys after a newer one.
- **Workspace tooling:** `prettier --check` inside a workspace needs
  `--ignore-path ../../.prettierignore` (it reads only the `.prettierignore` of its working
  directory, so it would check `dist/`); an app's `tsconfig.app.json` includes
  `../../packages/platform/src/vite-env.d.ts` (the `ImportMetaEnv` of `VITE_GOOGLE_CLIENT_ID`;
  a triple-slash reference in the platform fails lint).

## Commands

```bash
npm run dev         # dev server of the default app (root package.json) (http://localhost:5173 — part of the Google OAuth origins)
npm run dev -w apps/<name>          # dev server of one app (one at a time: port 5173)
npm run dev -w landing              # dev server of the landing page (client-only; the static form exists only in _site)
npm run typecheck   # tsc --build, every workspace
npm run lint        # eslint (whole repo)
npm run format      # prettier --write
npm test            # vitest (single run), every workspace
npm run test:scripts  # vitest tests of scripts/ (not a workspace: vitest.scripts.config.ts)
npm run test:e2e    # playwright for every app: app in mode e2e on port 5174 with the fake sign-in, never real Google
npm run test:e2e -w apps/<name>     # one app's specs plus the platform's sign-in specs
npm run build:pages  # every app guest-only under /swfactory/<app>/ into _site/, checked (part of verify)
npm run test:pages   # Playwright test of _site/ (run build:pages first): smoke test under /swfactory/ + app checks in apps/*/e2e/pages
npm run check:dist  # dev-only strings and budgets in every app's dist/ (after build)
npm run check:structure  # no app names in factory files/platform, no dead markdown links, every story listed once, index status = story status
npm run check:template   # unit tests + typecheck of the app skeleton templates/app (not a workspace)
npm run verify      # scripts/verify.mjs: the checks that can see the change, run in levels
npm run verify --mode=full   # every check; a full run records itself in .tmp/last-full-run.json
npm run verify --plan-only   # the plan only, run nothing; CI reads --format=github-output
npm run verify -w apps/<name>       # that app plus the platform it uses
```

The runner reports the plan, the levels and the duration of each check; a duration is
reported, never asserted.
