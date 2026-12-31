<div align="center">

<img src="public/logo.svg" alt="DolphinPM logo" width="112" height="112">

# DolphinPM

**The self-hosted project manager for your GitHub repositories.**

Pick the repositories you care about and see their progress, tasks, notes, pull requests and commits on one board.<br>
Your AI agents keep the progress up to date.

[![npm](https://img.shields.io/npm/v/dolphinpm?style=flat-square&label=npx%20dolphinpm&color=0e7490)](https://www.npmjs.com/package/dolphinpm)
[![License: MIT](https://img.shields.io/badge/license-MIT-0e7490?style=flat-square)](LICENSE)
![Next.js 16](https://img.shields.io/badge/Next.js_16-000000?style=flat-square&logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-003B57?style=flat-square&logo=sqlite&logoColor=white)
![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS_4-0F172A?style=flat-square&logo=tailwindcss&logoColor=38BDF8)

**English** · [Türkçe](README.tr.md)

[Website](https://yunusemretopcu.com/dolphinpm) · [Features](#features) · [AI agents](#progress-tracking-with-ai-agents) · [Quick start](#quick-start) · [Docker](#docker) · [Development](docs/DEVELOPMENT.md)

<br>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/en/dashboard-dark.webp">
  <img src="docs/screenshots/en/dashboard.webp" alt="DolphinPM board listing repositories with their progress, current focus, open tasks and notes" width="900">
</picture>

</div>

## Why DolphinPM?

When you work on several repositories, the code is on GitHub but the rest is scattered: what you were doing, what is blocked, why you made a decision. DolphinPM puts that next to each repository.

- **One board for all your projects.** Progress, current focus, blocked work and open tasks at a glance.
- **Status that writes itself.** AI agents record progress in a file in your repository, and DolphinPM reads it.
- **Your data stays with you.** It runs on your own machine or server and stores everything in a single SQLite file.

## Features

<table>
<tr>
<td width="50%" valign="top">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/en/todos-dark.webp">
  <img src="docs/screenshots/en/todos.webp" alt="Tasks tab with project tasks on the left and personal tasks on the right">
</picture>
<h3>Tasks</h3>
Project tasks from your agent on one side, your own prioritised tasks on the other. Complete a project task from the board, edit your own in bulk, or turn one into a GitHub issue.
</td>
<td width="50%" valign="top">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/en/notes-dark.webp">
  <img src="docs/screenshots/en/notes.webp" alt="Notes tab with a pinned Markdown note">
</picture>
<h3>Notes</h3>
Markdown notes with tables, lists and code blocks, kept with the repository they belong to. Pin the important ones.
</td>
</tr>
<tr>
<td width="50%" valign="top">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/en/history-dark.webp">
  <img src="docs/screenshots/en/history.webp" alt="History tab listing commits of the main branch">
</picture>
<h3>Commit history</h3>
Browse commits branch by branch. Open one to see its full message, stats and per-file diff.
</td>
<td width="50%" valign="top">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/en/palette-dark.webp">
  <img src="docs/screenshots/en/palette.webp" alt="Command palette showing notes, issues and tasks that match a search">
</picture>
<h3>Command palette</h3>
Press <kbd>Ctrl</kbd>/<kbd>⌘</kbd> + <kbd>K</kbd> to search projects, notes, tasks, issues and pull requests together.
</td>
</tr>
</table>

**Also included**

- **What needs your attention.** Blocked tasks, overdue milestones and outdated status files from all projects, at the top of the board
- **Clone URLs** (HTTPS and SSH) one click away on the project page
- **Pull requests and issues** with labels, comment counts and an open/closed filter
- **Public and private repositories**, including those of your organisations
- **Safe archiving.** A repository you deselect goes to the archive with its notes and tasks, and comes back with them. Permanent deletion asks you to type the repository name.
- **Light and dark themes**, English and Turkish interface
- **Installable as an app** (PWA)

## Progress tracking with AI agents

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/en/progress-dark.webp">
  <img src="docs/screenshots/en/progress.webp" alt="Progress tab with completion percentage, next tasks, milestones, risks and decisions">
</picture>

Your agent writes the project status to `.dolphin.yml` in the repository. DolphinPM reads it from the default branch and shows the completion percentage, next steps, blockers, milestones, risks and decisions.

**1. Add it to a repository.** Run this inside the project:

```bash
npx dolphinpm init            # writes the files, commits nothing
npx dolphinpm init --dry-run  # only shows what would change
```

Or click **Install Dolphin in this repository** on the Progress tab. That opens a pull request and never writes to your main branch directly.

**2. Ask your agent to fill it in:**

> Use the dolphin skill to fill in .dolphin.yml

**3. Commit and push to the default branch.** The status appears the next time you open the project.

After that, a short reminder in `AGENTS.md` and `CLAUDE.md` tells the agent to update the file whenever it finishes work. The setup adds a skill for Claude Code (`.claude/skills`) and for agents that read the shared `.agents/skills` folder.

<details>
<summary>Example <code>.dolphin.yml</code></summary>

```yaml
version: 1
updated_at: 2026-01-15T10:00:00Z
status: active
phase: MVP
focus: Email notifications
milestones:
  - id: m1
    title: First release
    status: in_progress
    due: 2026-02-01
tasks:
  - id: t1
    title: Sign-in screen
    status: done
    milestone: m1
  - id: t2
    title: Email notifications
    status: blocked
    milestone: m1
    blocked_by: Waiting for SMTP credentials
decisions:
  - id: d1
    title: Use SQLite
    reason: Single server, simple backups
```

The full format is in the [skill file](.agents/skills/dolphin/SKILL.md).
</details>

## Quick start

You need [Node.js](https://nodejs.org) 22 or later and a GitHub account.

**1. Get the code**

```bash
git clone https://github.com/ynsmrtpc/dolphin-project-manager.git
cd dolphin-project-manager
npm install
cp .env.example .env
```

> If `npm install` stops with a `node-gyp` error because no C++ compiler is installed, run `npm install --ignore-scripts`. Ready-made SQLite binaries for Windows, macOS and Linux (x64 and arm64) come with the package.

**2. Create a GitHub OAuth App** at [github.com/settings/developers](https://github.com/settings/developers) → **New OAuth App**:

| Field | Value |
| --- | --- |
| Application name | DolphinPM |
| Homepage URL | `http://localhost:3000` |
| Authorization callback URL | `http://localhost:3000/api/auth/callback` |

Put the client ID and a new client secret in `.env` as `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET`.

**3. Build and start**

```bash
npm run build
npm run start
```

Open <http://localhost:3000>, sign in with GitHub and choose your repositories. The database is created on first run.

## Docker

The repository includes a `Dockerfile`. Fill in `.env` as above, then:

```bash
docker build -t dolphinpm .
docker run -d --name dolphinpm -p 3000:3000 --env-file .env -v dolphinpm-data:/app/data dolphinpm
```

Keep the `/app/data` volume: it holds your database and, if you did not set `ENCRYPTION_KEY`, the generated key.

On a public domain, set `APP_URL` to its `https://` address and use the same address in the OAuth App's callback URL.

## Configuration

All settings are in `.env`.

| Variable | Default | Description |
| --- | --- | --- |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | none | OAuth App credentials. Required. |
| `APP_URL` | `http://localhost:3000` | Public address of the app. Must match the OAuth callback URL. |
| `PORT` | `3000` | Port used by `npm run dev` and `npm run start` |
| `DATABASE_PATH` | `./data/dolphin.db` | SQLite file |
| `ENCRYPTION_KEY` | generated | Key that encrypts GitHub tokens. If you change it, everyone has to sign in again. |
| `DOLPHIN_SYNC_TTL_MINUTES` | `10` | How long a `.dolphin.yml` that was read stays fresh |
| `ISSUE_SYNC_TTL_MINUTES` | `360` | How long the issue and pull request cache stays fresh |
| `REPO_SYNC_TTL_MINUTES` | `720` | How long repository details (stars, description, last push) stay fresh |
| `ARCHIVE_RETENTION_DAYS` | `30` | Days until an archived repository is permanently deleted with its notes and tasks. `0` turns this off. |

There are no background jobs. Data is refreshed when you open a page and the cache is out of date, or when you click **Refresh**.

## Security and privacy

- Notes, tasks and cached GitHub data are stored in your own SQLite file.
- GitHub access tokens are encrypted with AES-256-GCM. For production, set `ENCRYPTION_KEY` so the key is not stored next to the database.
- DolphinPM requests the `repo`, `read:user` and `read:org` scopes. GitHub has no read-only scope for private repositories in OAuth Apps, so `repo` also grants write access. The app writes to GitHub only when you confirm it: opening an issue, opening a setup pull request, or completing a project task, which commits to `.dolphin.yml` on the default branch.
- Anyone with a GitHub account can sign in to an instance they can reach, and each user sees only their own data. If yours is for private use, restrict access at your network or reverse proxy.

## Development

```bash
npm run dev    # development server
npm test       # tests
npm run lint   # ESLint
```

The architecture, data model, tests and brand assets are described in [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md). Bug reports and ideas are welcome in [Issues](https://github.com/ynsmrtpc/dolphin-project-manager/issues).

## License

[MIT](LICENSE)

<sub>Screenshots show sample data. DolphinPM is an independent project and is not affiliated with GitHub.</sub>
