# Development

Technical notes for working on DolphinPM. For installation and configuration, see the [README](../README.md).

## Commands

```bash
npm run dev            # development server
npm run build          # production build
npm run start          # production server
npm test               # tests
npm run test:coverage  # coverage report
npm run lint           # ESLint
npm run build:cli      # builds the npx dolphinpm package
```

## Stack

- **Next.js 16** with the App Router and Server Actions
- **SQLite** through `better-sqlite3`
- **Tailwind CSS 4 + daisyUI 5** with two custom themes, `dolphin-light` and `dolphin-dark`. The choice is stored in `localStorage`.
- **Motion** for page transitions and list animations. It respects `prefers-reduced-motion`.
- **Inter**, self-hosted through `next/font`, and **Lucide** icons
- **Vitest**

## Project structure

```
src/
  app/
    api/auth/{login,callback,logout}/route.ts   GitHub OAuth flow
    api/search/route.ts                         command palette search
    login/page.tsx                              sign-in screen
    repos/page.tsx                              repository picker
    projects/[id]/page.tsx                      project page (progress, tasks, notes, PRs & issues, history)
    page.tsx                                    board
  components/
    ui/        shared page header
    shell/     app shell: top bar, theme switch, command palette
    home/      attention list, project list
    repos/     repository picker, archive, missing repositories
    project/   tabs of the project page
    motion/    shared animation presets
  cli/         the `npx dolphinpm init` command
  lib/
    db.ts        SQLite connection and schema migrations
    crypto.ts    token encryption (AES-256-GCM)
    session.ts   sessions
    github.ts    GitHub REST calls and error classification
    issues.ts    issue and pull request cache
    dolphin/     .dolphin.yml format, skill templates, installation, reading and completing tasks
    attention.ts items that need attention across all projects
    repos.ts     repository metadata sync
    time.ts      single timestamp format
    actions.ts   server actions
    i18n/        translations
packages/cli/              the dolphinpm npm package
scripts/run-next.mjs       starts Next.js on the PORT from .env
```

## Data model

| Table | Contents |
| --- | --- |
| `users` | GitHub profile and encrypted access token |
| `sessions` | Session key stored in the cookie (30 days) |
| `repos` | Repositories the user put on the board (`is_archived`, `missing_since`) |
| `notes` | Notes per repository |
| `todos` | The user's own tasks per repository (`issue_number` / `issue_url` once an issue is opened) |
| `issues` | GitHub issue and pull request cache (`repos.issues_synced_at` marks its age) |

The `summary`, `summary_source` and `summary_updated_at` columns on `repos` hold the summary panel. The schema is created and migrated automatically on first access.

Timestamps are written as ISO-8601 in UTC (`lib/time.ts`). Older rows in the `datetime('now')` format are still read correctly.

### Archiving and deletion

- Deselecting a repository that has notes or tasks sets `is_archived`; nothing is deleted. Selecting it again brings its data back.
- Archived repositories are permanently deleted after `ARCHIVE_RETENTION_DAYS`. The cleanup runs when pages are opened, not on a schedule. Restoring a repository resets its counter.
- A repository that disappears from the GitHub list (deleted, transferred or access removed) is marked with `missing_since`. It is never deleted automatically. If GitHub returns an empty list, or the list reaches the page limit, nothing is marked, so a temporary API error cannot make every repository look deleted.
- Permanent deletion requires typing the full name (`owner/repo`). The server checks the match too. Notes and tasks go with the repository through `ON DELETE CASCADE`; the repository on GitHub is not touched.

## Project status file

- The format and its validation are in `src/lib/dolphin/format.ts`, and the installed texts are in `src/lib/dolphin/templates.ts`. Change them together: a test runs the example in the skill through the parser.
- The install button and the `npx` command both use `src/lib/dolphin/plan.ts` to decide which files to write.
- If the file is invalid, the last valid status is kept and the errors are listed with their location.
- Repositories without the file are checked again from the board only after a new push.
- Reading `.dolphin.yml` does not affect the user's own notes and tasks.
- The only change DolphinPM makes to the file is completing a task, after the user confirms. `edit.ts` replaces just the `status` and `updated_at` values, so comments and formatting survive, and refuses the edit if the re-parsed result differs in any other way. `complete.ts` commits it to the default branch with the version (`sha`) it read; if the file changed in between, it reads again and retries.
- `src/lib/attention.ts` builds the "Needs your attention" list on the board from saved data only, without GitHub requests.

## Tests

The suite has two layers:

- **Pure logic:** `.dolphin.yml` parsing, date formatting, token encryption, translations and GitHub error classification.
- **Logic that uses the database:** server actions, migrations, the issue cache, repository sync and sessions. These run on **real SQLite**. `src/test/setup.ts` opens a temporary database for each test file and mocks GitHub and `next/*`, so archiving, ownership checks (`WHERE user_id = ?`) and the deletion chain are really executed.

Coverage targets the server logic in `src/lib`. UI components are not part of the suite.

## Translations

The interface language is chosen in this order:

1. The language the user picked in the footer (`dolphin-locale` cookie)
2. The browser language (`Accept-Language`)
3. English

Texts are in `src/lib/i18n/messages/`. `en.ts` must have the same keys as `tr.ts`; the type system and a test both enforce this. URLs have no language prefix.

## Brand and icons

The source logo is `public/logo.svg`. All icons are generated from it:

```bash
node scripts/clean-logo.mjs      # reduces fills to the three brand colours and runs svgo
node scripts/generate-icons.mjs  # favicon, apple-icon, PWA icons and the tight variant
```

Run `clean-logo.mjs` only when the logo changes. `generate-icons.mjs` also writes `public/logo-mark.svg`, a version without margins that stays readable at 16–32 px.

Brand colours: ink `#1D1D1F`, surface `#F5F5F7`, spark `#21CAE7`. In the interface, `primary` is the neutral ink and `accent` is the cyan spark.

README screenshots are in `docs/screenshots/` and use sample data. `docs/social-preview.png` is the image for the repository's social preview.
