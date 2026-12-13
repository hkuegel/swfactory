# Software Factory

**What a software factory is, explained: https://hkuegel.github.io/swfactory/**

That page explains the idea behind this repository: how a team of AI agents builds software,
step by step. The apps the factory has built so far are live too:

- [Minesweeper](https://hkuegel.github.io/swfactory/minesweeper/)
- [Altersvorsorgedepot calculator](https://hkuegel.github.io/swfactory/avd/)
- [Bond ladder calculator](https://hkuegel.github.io/swfactory/laz/)

## What is this?

A team of AI coding agents that builds web apps (TypeScript + React) the way a small software
team would. You describe an idea in plain words. The agents turn it into a written story,
design it, build it, test it and review it. You only step in twice: to approve the story and
to approve the result.

Every agent has one role, like product owner, developer or tester. One main session, the
**orchestrator**, hands out the work and talks to you.

**Which tool?** The factory is built for and works best with **Claude Code**: the roles,
commands and rules live in [`.claude/`](.claude/) and [CLAUDE.md](CLAUDE.md). Other platforms
may work as well, with less comfort and less tested:

- **OpenCode**, also with a local LLM: it reads the same roles through
  [`.opencode/agents/`](.opencode/agents/). The [harness note](docs/factory/opencode-harness.md)
  lists what differs there.
- **Codex** or other coding agents: point them at [CLAUDE.md](CLAUDE.md).

## How to use it

Open Claude Code in the repository folder and type one of these commands:

| Command                      | What it does                                              |
| ---------------------------- | --------------------------------------------------------- |
| `/new-app <name> [title]`    | Creates a new, working app                                |
| `/feature <idea>`            | Builds a feature from idea to merged code                 |
| `/fix <description>`         | Fixes a bug, starting with a test that shows the bug      |
| `/story <idea>`              | Only writes the story, no code yet                        |
| `/rebuild <app> [up-to NNN]` | Rebuilds an app from its stories, on the current platform |

### Create a new app

```text
/new-app recipes "Recipe Box"
```

The factory copies the app skeleton to `apps/recipes/`, installs it and runs all checks. The
new app works right away: page shell, sign-in, design tokens and tests. Then add features to
it with `/feature`. On its first merge to `main` it goes live at
`https://hkuegel.github.io/swfactory/recipes/`, and the factory page links to it.

Name rules: lowercase letters, digits and hyphens, starting with a letter. Pick a distinctive
name, because a common word like "todo" trips the structure check. Reserved names: `app`,
`apps`, `platform`, `package`, `packages`, `template`, `templates`.

Without Claude Code:

```bash
node scripts/new-app.mjs recipes --title "Recipe Box"
```

```bash
npm install && npm run verify -w apps/recipes
```

### Build a feature

```text
/feature recipes: let me add a photo to a recipe
```

What happens next:

1. **The factory writes a story:** what you asked for, acceptance criteria ("Given … when …
   then …") and its open questions, all in one message. It also says which mode it will use
   (see below).
2. **Gate 1 — you approve the story.** Answer the questions, then say yes. The story is
   saved in git.
3. **The agents work on their own:** design, code, tests and review, on a separate branch.
4. **Gate 2 — you approve the result.** You get a short explanation: how it works, the risks
   and what was not checked. Then you approve the commit, the pull request and the merge.

Every story is a Markdown file, in `docs/backlog/` (platform) or `apps/<name>/docs/backlog/`
(one app). It keeps your original words, every decision, the test report, the review and
what the agent runs cost. The index of all stories is
[`docs/backlog/README.md`](docs/backlog/README.md).

### Light mode and full mode

Every agent run costs tokens and time. A new agent starts with an empty head: it must read
the story, the rules and the code again before it can do anything. So the fewer agents a
story uses, the cheaper and faster it is. That is why the factory has two modes.

**Light mode (the default)** — for almost all stories.

- The orchestrator does the thinking work itself: story, design, review, docs and the
  explanation. It already knows the context, so nothing is read twice.
- Only two agents are started, both on a cheaper model (Sonnet):
  - `developer` — writes the code and the unit tests,
  - `tester` — checks the result against the acceptance criteria.
- A further round only happens for a real defect.

**Full mode** — when a second, independent pair of eyes is worth the price.

- Every role runs as its own agent, one after the other:

  | Agent           | Job                                                     |
  | --------------- | ------------------------------------------------------- |
  | `product-owner` | Writes the story and its acceptance criteria            |
  | `architect`     | Technical design, architecture decisions (ADRs)         |
  | `ux-designer`   | Screens, states and accessibility (only for UI stories) |
  | `developer`     | Code and unit tests                                     |
  | `tester`        | Tests against the acceptance criteria                   |
  | `reviewer`      | Code and security review, sends work back if needed     |
  | `devops`        | Build, CI and tooling changes (when needed)             |
  | `tech-writer`   | README and changelog                                    |

- Used when you say "full" (or "voll"), and always for platform stories that touch sign-in
  or security.

**What stays the same in both modes:** the two gates, the story file with its decision log
and cost table, and the full test run before every merge. Light mode saves agent runs, not
quality checks.

The factory proposes the mode at gate 1. Your word always wins: say "light" or "full".

### Good to know

- **One app per change.** A change touches either one app or the shared platform, never
  both. CI enforces this on pull requests, and then tests only that app, which keeps CI
  fast.
- **Ask a role directly**, e.g. "ask the architect how we should handle routing".
- **The agents learn.** Each one keeps its lessons in
  `.claude/agent-memory/<agent>/MEMORY.md`. It is in git, so you can read and undo them.

## Run it on your machine

You need Node.js 20 or newer (see `.nvmrc`).

```bash
npm install
```

```bash
npx playwright install chromium
```

```bash
npm run dev
```

This starts Minesweeper on http://localhost:5173. Start another app with:

```bash
npm run dev -w apps/<name>
```

All apps use port 5173, so run one at a time. On the login screen, click **Sign in as
guest**; no setup is needed.

## How the repository is organised

There are three parts, kept strictly apart
([ADR 0006](docs/adr/0006-monorepo-npm-workspaces-platform-as-source.md)):

| Part             | Where                                                    | What it is                                                          |
| ---------------- | -------------------------------------------------------- | ------------------------------------------------------------------- |
| **The factory**  | `.claude/`, `docs/templates/`, `templates/`, `CLAUDE.md` | The way of working: roles, commands, templates. Knows no app.       |
| **The platform** | `packages/platform/`                                     | Code every app shares: shell, sign-in, design tokens, UI.           |
| **The apps**     | `apps/<name>/`                                           | The products, each with its own code, tests, stories and changelog. |

Today's apps: [Minesweeper](apps/minesweeper/README.md),
[Altersvorsorgedepot calculator](apps/avd/README.md) (`avd`) and
[Bond ladder calculator](apps/laz/README.md) (`laz`).

```
.claude/agents/        the roles, one file per agent
.claude/agent-memory/  what each agent has learned
.claude/skills/        the commands: /feature, /story, /fix, /new-app, /rebuild
docs/backlog/          platform stories and the index of all stories
docs/adr/              platform architecture decisions
packages/platform/     the shared platform (@swfactory/platform)
apps/<name>/           one app: src/, e2e/, docs/backlog/, docs/adr/, CHANGELOG.md
templates/app/         the skeleton that /new-app copies
landing/               the factory page at the site root
scripts/               checks: verify, affected checks, structure, scope
```

## Checks and CI

The most important command is:

```bash
npm run verify
```

It works out which checks your change can affect and runs only those, in parallel where
possible. A change in one app runs that app's checks; a change in the platform or in
`scripts/` runs everything. `--mode=full` runs everything, `--plan-only` only shows the plan.

| Command                   | What it does                                    |
| ------------------------- | ----------------------------------------------- |
| `npm test`                | Unit tests (Vitest)                             |
| `npm run test:e2e`        | Browser tests (Playwright)                      |
| `npm run typecheck`       | TypeScript check                                |
| `npm run lint`            | ESLint                                          |
| `npm run format`          | Format all files with Prettier                  |
| `npm run check:structure` | Checks structure, links and story files         |
| `npm run check:scope`     | Fails if a branch touches more than one scope   |
| `npm run check:dist`      | Fails if dev-only code is in a production build |
| `npm run build:pages`     | Builds the GitHub Pages site into `_site/`      |
| `npm run test:pages`      | Tests the built Pages site                      |

Add `-w apps/<name>` to run a command for one app only.

CI ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) runs the same checks on pull
requests. Every run on `main` is a full run, and only such a run publishes to GitHub Pages.

## Styling

Colours, sizes and durations come only from design tokens: shared ones in
`packages/platform/src/styles/tokens.css`, app ones in `apps/<name>/src/tokens.css`. Each
file has light values in `:root` and dark values in one `prefers-color-scheme: dark` block
([ADR 0004](docs/adr/0004-design-tokens-css-custom-properties.md)). A test checks the
contrast in both schemes and fails on hard-coded colours.

## The factory page

The page at the site root is the `landing/` workspace: React, rendered to plain HTML at build
time ([ADR 0011](docs/adr/0011-landing-page-workspace-prerendered-react.md)). It finds the
apps in `apps/` by itself, so a new app needs no change there. It sets no cookies and calls no
third party. Work on it with `npm run dev -w landing`.

## Sign-in (experimental)

The platform has a sign-in screen with Google and guest sign-in. It is not important for the
apps today and may change.

- **Guest:** works locally and is the only sign-in on GitHub Pages. Nothing is stored; a
  reload signs you out.
- **Google (local only):** create a Web OAuth client in the
  [Google Auth Platform](https://console.cloud.google.com/auth/clients) with the origins
  `http://localhost:5173` and `http://localhost`, and add your account as a test user. Then
  copy the example file and put your client ID into `.env.local` as
  `VITE_GOOGLE_CLIENT_ID`:

  ```bash
  cp .env.example .env.local
  ```

  A client ID is not a secret, but never put a real secret into a `VITE_` variable.

- The browser tests use a fake Google sign-in and need no client ID.
