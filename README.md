# Software Factory

**Live: https://hkuegel.github.io/swfactory/** — the factory page, with links to every
published app:

- [Minesweeper](https://hkuegel.github.io/swfactory/minesweeper/)
- [Altersvorsorgedepot calculator](https://hkuegel.github.io/swfactory/avd/)
- [Bond ladder calculator](https://hkuegel.github.io/swfactory/laz/)

A software factory: TypeScript/React apps built by a team of Claude Code agents. Each agent
owns one role (product owner, architect, UX designer, developer, tester, reviewer, DevOps,
tech writer), and the main Claude Code session orchestrates them. [CLAUDE.md](CLAUDE.md) holds
the process and conventions, [`.claude/agents/`](.claude/agents/) the role definitions.

## How to use the factory

Open Claude Code in the repo folder and describe what you want with one of these commands:

| Command                      | What happens                                                 |
| ---------------------------- | ------------------------------------------------------------ |
| `/feature <idea>`            | Full pipeline: story → design → build → test → review → docs |
| `/story <idea>`              | Only the story with acceptance criteria, no code             |
| `/fix <description>`         | Reproduce with a failing test → fix → verify → review        |
| `/new-app <name> [title]`    | Create a new app from the skeleton in `templates/app/`       |
| `/rebuild <app> [up-to NNN]` | Regenerate one app from its backlog and the current platform |

A typical feature:

1. **You describe the idea**, e.g. `/feature minesweeper: show the remaining mines`.
2. **Gate 1:** the factory writes a story (`docs/backlog/NNN-*.md` or
   `apps/<name>/docs/backlog/`) with acceptance criteria, names the mode (light or full) and
   asks its open questions in one message. You approve it; the story is committed.
3. The agents design, implement, test and review it on a branch, without stopping.
4. **Gate 2:** you get a short explanation (how it works, risks, what was not verified) and
   approve the commit, the pull request and the merge.

### Light and full mode

Every story runs in one of two modes, set in its frontmatter (`mode: light | full`):

|                  | Light (default)                                               | Full                                         |
| ---------------- | ------------------------------------------------------------- | -------------------------------------------- |
| Who does what    | The orchestrator writes story, design, review and docs itself | Every role runs as its own agent             |
| Delegated agents | One developer and one tester run, on a cheaper model (Sonnet) | Product owner, architect, UX, developer, …   |
| When             | Always, unless said otherwise                                 | You say "full" / "voll", or sign-in/security |
| Cost             | Faster, far fewer tokens                                      | Slower, more tokens, more independent eyes   |

Both modes keep the two gates, the decision log, the cost table and the full `npm run verify`.
The factory proposes the mode at gate 1; your word wins in both directions ("light", "full").

### Other rules worth knowing

- **One scope per change.** A change touches either one app (`apps/<name>/**`) or the
  platform (everything else), never both. CI enforces it on pull requests, and then runs only
  the checks of that app.
- **Everything is traceable.** Each story file keeps your original request, the acceptance
  criteria, a log of your decisions, the design, the test report, the review and a cost
  table of the agent runs.
- **The agents learn.** Each agent keeps its lessons in `.claude/agent-memory/<agent>/MEMORY.md`,
  in git, so you can review and revert them.
- You can also talk to a role directly, e.g. "ask the architect how we should handle
  routing".

## Getting started

Requires Node.js 20+ (see `.nvmrc`).

```bash
npm install
```

```bash
npx playwright install chromium
```

```bash
npm run dev
```

`npm run dev` starts Minesweeper on http://localhost:5173. To start another app:

```bash
npm run dev -w apps/<name>
```

All apps use port 5173, so run one dev server at a time. Use **Sign in as guest** on the
login screen; no setup is needed.

## How the repo is organised

The repo has three parts, kept strictly apart
([ADR 0006](docs/adr/0006-monorepo-npm-workspaces-platform-as-source.md)):

- **The factory** is the way of working: agents, skills and templates in `.claude/`,
  `docs/templates/` and `templates/`, plus `CLAUDE.md`. It knows no app.
- **The platform** (`packages/platform/`) is the code every app shares: sign-in, app shell,
  design tokens, shared components and helpers. It never imports an app.
- **The apps** (`apps/<name>/`) are the products, each with its own code, tests, stories,
  ADRs and changelog: [Minesweeper](apps/minesweeper/README.md),
  [Altersvorsorgedepot calculator](apps/avd/README.md) (`avd`) and
  [Bond ladder calculator](apps/laz/README.md) (`laz`).

```
.claude/agents/        role definitions (one subagent per role)
.claude/agent-memory/  lessons each agent learned, per role
.claude/skills/        /feature, /story, /fix, /new-app, /rebuild
docs/backlog/          platform stories and the index of all stories
docs/adr/              platform architecture decision records
docs/templates/        story and ADR templates
packages/platform/     the shared platform (@swfactory/platform)
apps/<name>/           one app: src/, e2e/, docs/backlog/, docs/adr/, CHANGELOG.md
templates/app/         the app skeleton that /new-app copies
landing/               the factory page at the site root (@swfactory/landing)
scripts/               verify, affected checks, structure and scope checks, new-app
```

Story numbers are global; the index of all stories is
[`docs/backlog/README.md`](docs/backlog/README.md).

## Creating an app

In Claude Code:

```text
/new-app <name> [title]
```

It copies `templates/app/` to `apps/<name>/`, runs `npm install`, `verify` and the e2e tests.
Without Claude Code:

```bash
node scripts/new-app.mjs <name> --title "<Title>"
```

```bash
npm install && npm run verify -w apps/<name>
```

The name starts with a lowercase letter and has only lowercase letters, digits and hyphens.
Pick a distinctive name: `check:structure` rejects an app name as a whole word in the factory
files, so a common word like "todo" causes false alarms. Reserved: `app`, `apps`, `platform`,
`package`, `packages`, `template`, `templates`.

The new app works at once: sign-in, page shell, design tokens and all checks. Replace the
placeholder in `src/Content.tsx` with your app and put its own tokens in `src/tokens.css`.
It is published on its first merge to `main`, and the factory page links to it on the same
deploy.

## Checks and CI

| Command                   | Purpose                                      |
| ------------------------- | -------------------------------------------- |
| `npm run verify`          | Run the checks the change can affect         |
| `npm test`                | Unit tests of every workspace (Vitest)       |
| `npm run test:scripts`    | Unit tests of `scripts/`                     |
| `npm run test:e2e`        | End-to-end tests of every app (Playwright)   |
| `npm run typecheck`       | Typecheck every workspace                    |
| `npm run lint`            | ESLint over the whole repo                   |
| `npm run format`          | Format all files with Prettier               |
| `npm run check:structure` | Structure, link and story-format guard       |
| `npm run check:scope`     | Fail if a branch touches more than one scope |
| `npm run check:dist`      | Fail if dev-only code is in an app's `dist/` |
| `npm run build:pages`     | Build the GitHub Pages site into `_site/`    |
| `npm run test:pages`      | Test the built Pages site in Chromium        |

Add `-w apps/<name>` to run a command for one app only.

`npm run verify` asks `scripts/affected-checks.mjs` which checks the change can affect and
runs only those, in parallel where possible. `--mode=full` runs everything, `--plan-only`
prints the plan. A change in one app runs that app's checks; a change in the platform or in
`scripts/` runs everything.

CI (`.github/workflows/ci.yml`) does the same on pull requests. A run on `main`, or a manual
**Run workflow** on `main`, is always a full run and is the only one that publishes to GitHub
Pages.

## Styling

Colours, radii, type sizes and durations come only from design tokens: generic ones in
`packages/platform/src/styles/tokens.css`, app ones in `apps/<name>/src/tokens.css`. Light
values sit in `:root`, dark values in one `prefers-color-scheme: dark` block
([ADR 0004](docs/adr/0004-design-tokens-css-custom-properties.md)). A token test checks the
contrast of every text and icon pair in both schemes and fails on hard-coded colours.

## Factory landing page

The page at the site root is the `landing/` workspace: React rendered to plain HTML at build
time, then hydrated ([ADR 0011](docs/adr/0011-landing-page-workspace-prerendered-react.md)).
Its app links come from the folders in `apps/`, so a new app needs no change there. It makes
no third-party request, sets no cookie and stores nothing.

```bash
npm run dev -w landing
```

## Sign-in (experimental)

The platform ships a sign-in screen with Google and guest sign-in. It is not central to the
apps today and may change.

- **Guest:** the **Sign in as guest** button works locally and is the only sign-in on GitHub
  Pages. Nothing is stored; a reload signs you out. Production builds outside Pages do not
  contain it, and `npm run verify` checks that.
- **Google (local only):** create a Web OAuth client in the
  [Google Auth Platform](https://console.cloud.google.com/auth/clients) with the origins
  `http://localhost:5173` and `http://localhost`, add your account as a test user, then:

  ```bash
  cp .env.example .env.local
  ```

  Set `VITE_GOOGLE_CLIENT_ID=<id>.apps.googleusercontent.com` in `.env.local` and restart the
  dev server. A client ID is not a secret, but never put a secret into a `VITE_` variable.
  Without a client ID the app still runs; Google sign-in just fails with a message.

- The e2e tests use a fake Google sign-in and need no client ID.
