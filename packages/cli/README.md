# dolphinpm

Adds [Dolphin](https://github.com/ynsmrtpc/dolphin-project-manager) project status
tracking to a git repository. AI agents keep `.dolphin.yml` up to date, and Dolphin shows
the project's progress from it.

```bash
npx dolphinpm init
```

Run it anywhere inside the repository. It writes these files to the repository root:

| File | What happens |
| --- | --- |
| `.dolphin.yml` | Created empty. An existing file is never touched. |
| `.claude/skills/dolphin/SKILL.md`, `.agents/skills/dolphin/SKILL.md` | Created, or updated to the current version |
| `AGENTS.md`, `CLAUDE.md` | A short marked reminder is added. The rest of the file is kept. |

Nothing is committed or sent anywhere. Use `--dry-run` to see the changes first.

Then ask your agent: *Use the dolphin skill to fill in .dolphin.yml*. Commit the files and
push them to your default branch.
