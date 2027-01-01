# Wedding Design Planner

A browser editor for wedding and event floor plans. You drag tables, stages and decor onto a canvas, seat guests around each table, and walk through the same plan in 3D. Plans are stored per
account in Supabase, protected by Postgres Row Level Security.

To try it without an account or any setup, run the app and open `/demo`. The demo uses fictional
guests and saves only in your browser.

![Floor plan editor with a fictional reception, the object library and the guest panel](docs/images/editor-2d.jpg)

![The same plan in the 3D preview](docs/images/preview-3d.jpg)

## Features

- **Floor plan editor**: drag, resize, rotate, group, lock, copy, paste and duplicate, with grid
  snapping, zoom and 50 steps of undo.
- **Seating**: seat counts and guest names per table, chair rings that follow their table, and seat
  slots that loose chairs snap into.
- **3D preview**: orbit or first-person view of the same data, styled for a ballroom, a church or a
  garden.
- **Keyboard and touch**: items can be added, selected, moved and deleted without a mouse.
- **Protected edits**: manual save, autosave, a local draft of unsaved work, and a warning when the
  layout was changed in another tab.
- **Accounts**: email and password sign-up, confirmation and password reset, with Cloudflare Turnstile
  on the reset form.

## Stack

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, Base UI components in the shadcn style,
Zustand, Zod, React Hook Form, three.js with React Three Fiber, Supabase (Auth and Postgres), Vitest
and Playwright.

## Architecture

```mermaid
flowchart LR
  subgraph Browser
    UI["Editor components<br/>2D canvas, panels, 3D scene"] <--> Store["Zustand store<br/>document, selection, undo"]
    Store --> Saver["Layout saver<br/>one request at a time"]
    Store --> Draft["Draft in localStorage"]
    Saver --> Port{{"LayoutPersistence"}}
    Port -->|/layouts/:id| SB["Supabase adapter"]
    Port -->|/demo| LS["localStorage adapter"]
  end
  Server["Next.js server<br/>pages and server actions"] --> DB[("Postgres with RLS")]
  SB --> DB
```

| Path                                     | Role                                                                  |
| ---------------------------------------- | --------------------------------------------------------------------- |
| `app/`                                   | Routes, server actions for creating, duplicating and deleting layouts |
| `proxy.ts`, `lib/supabase/`              | Session refresh, redirects for signed-out users, Supabase clients     |
| `stores/layout-editor-store.ts`          | Editor state and every document mutation                              |
| `lib/layout-saver.ts`, `lib/persistence` | Save ordering, conflicts, and the two storage adapters                |
| `lib/layout-json.ts`                     | Schema and limits for stored layouts                                  |
| `lib/chair-*`, `lib/table-*`             | Seating geometry, free of React                                       |
| `components/layout-editor/`              | 2D editor; `ballroom-3d/` holds the 3D scene                          |
| `supabase/migrations/`                   | Tables, policies, triggers                                            |

### Access control

The browser talks to Supabase with the publishable key, so the database is what keeps accounts apart.
Row Level Security is enabled on `profiles` and `layouts`. Each policy compares `auth.uid()` with the
owner column, for reading as well as for writing (`using` and `with check`), so a user can neither read
another user's rows nor assign a row to someone else. `proxy.ts` only redirects signed-out visitors for
convenience. Pages and server actions check the session again themselves.

### Decisions

- **The whole plan is one JSON document.** The editor always loads and saves the full plan, and nothing
  queries single objects, so a table per object would add joins without a benefit. The cost is that two
  people cannot edit one plan at the same time.
- **Saves are conditional on `updated_at`.** If another tab saved first, the update matches no row and
  the user decides what to do. Autosave never overwrites a newer version.
- **Undo keeps references, not copies.** Documents are never changed in place, so 50 undo steps share
  all objects that did not change.
- **Stored JSON is validated on load.** Damaged items are dropped and reported, and autosave stays off
  until the user saves. A document that cannot be read at all is never opened as an empty canvas.
- **The demo is the real editor.** Only the storage adapter differs, so the browser tests cover the
  production code path up to that interface.

## Run locally

Requires Node.js 24.

```bash
npm ci
npm run dev
```

Open <http://localhost:3003/demo>. Accounts need a Supabase project:

1. Create a project at [supabase.com](https://supabase.com) and copy `.env.example` to `.env.local`.
2. Apply `supabase/migrations/` in order, either by pasting each file into the SQL Editor or with
   `npm run db:apply`. The script needs `psql` and `DATABASE_URL` (use the Session pooler URI). It shows
   the target and asks before it changes anything.
3. Under Authentication → URL configuration, add your site URL and
   `http://localhost:3003/auth/confirm` (plus the same path on your production domain) to the redirect
   URLs. Sign-up confirmation and password reset both return through that route.

| Variable                               | Required            | Purpose                                                        |
| -------------------------------------- | ------------------- | -------------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`             | for accounts        | Project URL                                                    |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | for accounts        | Publishable key. Never put a secret or `service_role` key here |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY`        | no                  | Older projects without publishable keys                        |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY`       | in production       | Turnstile widget on the forgot-password page                   |
| `TURNSTILE_SECRET_KEY`                 | in production       | Server-side check of the Turnstile token                       |
| `DATABASE_URL`                         | for `db:apply` only | Postgres connection, local use only                            |

In development, empty Turnstile variables fall back to Cloudflare's public test keys.

<details>
<summary>Auth troubleshooting</summary>

- Registered users are listed under Authentication → Users, not in the `public` tables.
- "Email not confirmed": use the emailed link or the resend button on the login page.
- Reset link ends on an error page: check the redirect URLs. The default link must be opened in the
  browser that requested it. To support other devices, use a `token_hash` link in the
  [email template](https://supabase.com/docs/guides/auth/passwords).
- `fetch failed` from the proxy with a local Supabase URL: the proxy falls back to the session cookie
  for its redirects. Pages still verify the user.

</details>

## Scripts and tests

| Command                             | What it does                                                        |
| ----------------------------------- | ------------------------------------------------------------------- |
| `npm run dev`                       | Development server on port 3003                                     |
| `npm run build`, `npm start`        | Production build and server                                         |
| `npm run lint`, `npm run typecheck` | ESLint without warnings, TypeScript                                 |
| `npm run format:check`              | Prettier                                                            |
| `npm test`                          | Unit tests: store, undo, saving, validation, seating, redirects     |
| `npm run test:e2e`                  | Playwright against the demo. Needs `npm run build` first and Chrome |

CI runs all of them on every pull request.

## Known limitations

- One editor at a time. Conflicts are detected, not merged.
- The Row Level Security policies have no automated tests. That would need a local Supabase instance.
- The password-reset limit is counted in memory per server instance, and the reset email itself is
  requested from the browser. The effective protection is Supabase's own email rate limit.
- Text in the editor is not translated, and dragging on a phone works but the layout is meant for larger
  screens.
- The 3D view loads a reflection map from a public CDN. Without it the scene still renders, with flatter
  lighting.

## Credits and license

3D furniture sources and licenses are listed in [public/models/README.md](public/models/README.md). The
leather sofa is CC BY 4.0 and is credited in the 3D view.

Private / personal use for the wedding project.
