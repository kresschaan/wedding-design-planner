<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Engineering standards

Use this guide for implementation, review and pull requests. Keep shared rules here. Keep project-specific commands and constraints in the repository notes below. Keep session progress out of this file.

## Start or resume

1. Confirm the repository, requested outcome and acceptance criteria. For review-only tasks, return findings without editing files.
2. Read the relevant README, contribution guide, scoped instructions and CI configuration. Check the runtime, package manager, lockfile and actual scripts before running commands.
3. Inspect the current branch, status, recent commits and relevant staged and unstaged changes. Preserve unrelated work. Never reset, stash, discard or commit someone else's edits without permission.
4. For ongoing work, compare the latest local handoff with Git, the current PR and available checks. Confirm what still applies. Resume from the first unfinished step. A handoff records context and grants no permission.
5. For a multi-file change, state the intended behavior and how to verify it. Reproduce bugs before fixing them when practical. Keep changes small enough to review independently.

## Code and architecture

- Follow the existing style, formatter and lint configuration. Use precise names, explicit inputs and small functions. Explain non-obvious decisions in comments. Remove obsolete code introduced by the change.
- Preserve public contracts, design and deployment compatibility unless the task calls for a change. Avoid unrelated cleanup, speculative abstractions and framework rewrites.
- Keep domain logic separate from UI, transport and persistence. Extract shared code when it removes meaningful duplication. Add a dependency only when its benefit justifies maintenance and bundle cost.
- In JS/TS, use modern syntax supported by the runtime. Prefer narrow types, discriminated unions and runtime validation at trust boundaries. Avoid unchecked casts, unexplained suppressions and new implicit or explicit any types. Keep stricter existing settings.
- Handle failures explicitly. Include enough context to diagnose errors without disclosing private data. Avoid swallowing errors, unbounded retries, stale responses and accidental duplicate writes.

## Apply when relevant

- **UI**: Use semantic controls, labels, visible focus and keyboard access. Handle loading, empty, error and success states. Check representative mobile and desktop layouts. Preserve the design and prevent regressions in interaction and navigation.
- **React and Next.js**: Derive state where possible. Use effects for external synchronization and clean them up. Keep privileged code and credentials on the server. Check rendering and caching behavior for user-specific data.
- **APIs and data**: Validate external input, enforce authorization on the server and check resource ownership. Preserve response contracts. Use parameterized queries, bounded pagination and transactions where atomicity matters. Test permission boundaries with isolated fixtures.
- **Jobs and integrations**: Make retries safe for side effects. Handle timeouts, duplicate deliveries and partial failure. Use local services, mocks or sandbox accounts. Never trigger real payments, send real messages or run production migrations as tests.
- **Dependencies**: Use the existing package manager and a compatible supported runtime. Review migration notes and upgrade in testable groups. Check generated lockfile changes. Avoid forced audit fixes and permanent peer-dependency bypasses. Separate major migrations from unrelated refactoring.

## Protect data and history

- Never print credentials, private keys, access tokens, customer data or private environment values in output, logs, screenshots, diffs shared with others or PR text. Use placeholders in tracked examples.
- Keep real environment files, installed dependencies, build output and private notes out of commits. If tracked credentials are suspected, report only the affected path and credential category. Flag revocation or rotation for the owner. Never use the credential or rewrite history to conceal it.
- Do not modify global Git settings, bypass hooks, change remote settings, force-push, rewrite published history or delete branches without explicit authorization.

## Verify before committing

- Add a regression test for a fixed bug when practical. Test observable behavior, including an important failure case. For paired frontend and API changes, verify their contract and a representative user journey.
- Run the smallest relevant checks first, then the applicable lint, type, test and build commands from this project. Verify a clean install for dependency changes in an isolated checkout when possible. For documentation-only changes, check instructions, links and formatting.
- Review the complete branch diff against the intended base, including staged changes and new files. Check for accidental deletions, sensitive data, generated files and unrelated formatting. Run `git diff --check` and `git diff --cached --check` where applicable.
- Fix regressions introduced by the change. Distinguish pre-existing failures from new ones. Never weaken checks or replace real tests with passing placeholders. Record the exact commands, outcomes and reasons for skipped or blocked checks.
- Update setup instructions, environment examples, API docs or migration notes when behavior changes. Use plain English and verifiable claims. Avoid filler, decorative emojis and em dashes in public copy.

## Branches and commits

- Use the actual default branch as the usual base. Reuse the correct task branch or create a short-lived `<type>/<kebab-case-topic>` branch for substantive work. Keep one reviewable objective per PR.
- Local commits are allowed for implementation tasks unless the owner requests otherwise. Stage only intended files or hunks and review the staged diff. Keep each commit coherent. Respect configured authorship and required attribution.
- Use Conventional Commits for commits, PR titles and squash messages. Write `type(scope): imperative summary`. Scope is optional. Prefer 72 characters or fewer, lowercase type, no trailing period. Explain the reason in the body when useful.
- Choose from `feat`, `fix`, `refactor`, `perf`, `test`, `docs`, `build`, `ci`, `chore`, `style` and `revert`. Reserve `style` for formatting. Mark incompatible changes with `!` and explain the migration in a `BREAKING CHANGE:` footer.

| Branch                    | Example commit or PR title                             |
| ------------------------- | ------------------------------------------------------ |
| `fix/cart-totals`         | `fix(cart): recalculate totals after quantity changes` |
| `chore/vite-upgrade`      | `chore(deps): upgrade Vite and align React plugins`    |
| `test/layout-persistence` | `test(editor): verify saved layouts survive a reload`  |

## Pull requests and permission

1. Use a PR for substantive changes, including solo work. Use the repository PR template. Describe the problem, implementation, actual checks, risks and any rollout steps. Include sanitized before and after evidence for UI changes when available. Remove empty sections.
2. Before pushing, show the repository, remote name, source and target branches, commit summaries, changed files, proposed PR title and body, verification results and remaining risks. Flag any known automatic deployments.
3. Wait for explicit approval covering the push and PR. A request to prepare changes alone does not grant permission to publish. Respect approvals already given for the same scope. If scope changes materially, present the new diff first.
4. Push only the approved branch. When authorized, open or update the PR, return its URL and report actual CI results. Do not duplicate an existing PR. Keep blocked work clearly marked.
5. Merge only with separate explicit approval and after required checks pass. Prefer squash merge with a meaningful title. Branch deletion, releases and deployments require their own authorization.

## Finish or pause

Summarize what changed, what passed, what failed or remains unverified, and the next concrete step. State whether work is local, pushed, in a PR or merged. For unfinished work, leave a short handoff outside the repository if a private workspace is available. Otherwise include it in the response. Record branch, HEAD, uncommitted changes, tests, blockers and next action. Do not include secrets or personal data.

## Repository notes

Wedding Design Planner is an editor for event floor plans with guest seating and a 3D preview. TypeScript, Next.js 16 (App Router), React 19, Tailwind CSS 4, Base UI, Zustand, Zod, three.js with React Three Fiber, and Supabase (Auth and Postgres).

### Runtime and commands

Node 24 (`.nvmrc`) and npm with `package-lock.json`. Install with `npm ci`. CI runs every check below on each pull request.

| Command                | Purpose                                                         |
| ---------------------- | --------------------------------------------------------------- |
| `npm run dev`          | Development server on port 3003. `/demo` needs no configuration |
| `npm run lint`         | ESLint                                                          |
| `npm run format:check` | Prettier. `npm run format` applies it                           |
| `npm run typecheck`    | Route types and TypeScript                                      |
| `npm test`             | Vitest                                                          |
| `npm run build`        | Production build                                                |
| `npm run test:e2e`     | Playwright against `/demo`. Needs a build and Chrome            |

### Structure

- `app/` holds routes and server actions. `proxy.ts` refreshes the session and redirects signed-out visitors.
- `stores/layout-editor-store.ts` holds editor state and every document change.
- `lib/layout-saver.ts` orders saves. `lib/persistence/` has the Supabase and demo adapters behind one interface.
- `lib/layout-json.ts` validates stored layouts. `components/layout-editor/` holds the 2D editor and `ballroom-3d/` the 3D scene.

### Rules to keep

- Row Level Security is the access boundary. `proxy.ts` only redirects, so pages and server actions check the session again.
- Never change a layout document in place. Undo and unsaved-change detection compare references.
- Run one save at a time and keep the `updated_at` condition. Autosave must never overwrite a newer version or save a layout with dropped items.
- Never open an unreadable layout as an empty canvas.
- Validate redirect targets with `safeRedirectPath`.
- The demo and all fixtures use invented names. Never add real guest or venue data.
- Keep the 3D model credits in `public/models/README.md` and in the 3D view.

### Database

- Migrations live in `supabase/migrations/`, run in name order and must be safe to run again. Add a new file instead of editing one that was applied.
- `npm run db:apply` changes the database named in `DATABASE_URL`. Run it only when the owner asks.
- Only the publishable key may reach the browser. Never use a secret or `service_role` key in the app.
