import { DOLPHIN_FILE } from "@/lib/dolphin/format";

/**
 * Kullanicinin deposuna kurulan dosyalar.
 * Skill'i yazan farkli agent'lar okuyacagi icin metinler Ingilizce;
 * icerigin dilini projenin kendi dili belirler.
 */

/** Claude Code ilkini, diger agent'lar ortak `.agents` dizinini okur. */
export const SKILL_PATHS = [
  ".claude/skills/dolphin/SKILL.md",
  ".agents/skills/dolphin/SKILL.md",
];

export const STARTER_FILE = `# Project status, read by Dolphin. Maintained by AI agents using the "dolphin" skill.
# To fill it in, ask your agent: "Use the dolphin skill to fill in ${DOLPHIN_FILE}".
version: 1
status: planning
milestones: []
tasks: []
decisions: []
risks: []
notes: []
`;

export const SKILL_FILE = `---
name: dolphin
description: Create or update ${DOLPHIN_FILE}, the project status file that Dolphin reads. Use when asked to fill in, update or sync Dolphin or the project status, and after finishing work that completes, adds, blocks or changes a task, milestone, decision or risk.
---

# Dolphin project status

Dolphin is a project dashboard. It reads \`${DOLPHIN_FILE}\` from the root of the
repository's default branch and shows the project's progress from it. Your job is
to keep that file true.

## First fill

Do this when the file is missing or its \`tasks\` list is empty.

1. Read the README, the docs, any TODO or roadmap file, and the recent git log.
2. Look at the code to check what is really finished. A plan that says "done" is
   not evidence.
3. Write the summary, current phase and focus, milestones, finished tasks and
   remaining tasks. Group small commits into tasks a project owner would recognise;
   do not list every commit.

## Update

1. Read the current file first. The owner can complete tasks in Dolphin, which commits
   to this file on the default branch: if the remote has newer commits, pull them before
   you edit.
2. Change only what your work changed: set task statuses, add tasks you discovered,
   record decisions, and refresh \`focus\`.
3. Set \`updated_at\` to the current UTC time. Get it from the system clock.
4. Include the file in the same commit as the work, when you are asked to commit.
   Do not commit or push only because of this skill.

## Format

\`\`\`yaml
version: 1
updated_at: 2026-01-15T10:00:00Z
summary: |
  What the project does and who it is for. Markdown is allowed.
status: active
phase: MVP
focus: What is being worked on right now
milestones:
  - id: m1
    title: First release
    status: in_progress
    due: 2026-02-01
tasks:
  - id: t1
    title: Sign-in screen
    status: done
    priority: high
    milestone: m1
  - id: t2
    title: Email notifications
    status: blocked
    milestone: m1
    blocked_by: Waiting for SMTP credentials
    note: Templates are ready
decisions:
  - id: d1
    title: Use SQLite
    date: 2026-01-10
    reason: Single server, simple backups
risks:
  - id: r1
    title: API rate limit may be too low
    severity: high
    mitigation: Cache responses
notes:
  - id: n1
    title: Deployment
    content: Runs in Docker on port 3000
\`\`\`

| Field | Allowed values |
| --- | --- |
| \`version\` | Always \`1\`. Required. |
| \`status\` (project) | \`planning\`, \`active\`, \`paused\`, \`done\` |
| \`status\` (milestone) | \`todo\`, \`in_progress\`, \`done\` |
| \`status\` (task) | \`todo\`, \`in_progress\`, \`blocked\`, \`done\` |
| \`priority\`, \`severity\` | \`low\`, \`normal\`, \`high\` |
| \`updated_at\`, \`due\`, \`date\` | \`YYYY-MM-DD\`, or full ISO-8601 with a time zone |

Every list item needs \`id\` and \`title\`. Other fields are optional: leave out what
you do not know.

## Rules

- **Never change or reuse an \`id\`.** Dolphin tracks items by id. Rename the title
  freely, and give new items the next unused number.
- **Keep finished tasks.** Set them to \`done\` instead of deleting them; progress is
  counted from them. Do not write a percentage yourself.
- **Mark \`done\` only when the work is finished and checked.** Otherwise use
  \`in_progress\`, or \`blocked\` with \`blocked_by\`.
- **Do not invent** dates, tasks, decisions or risks.
- **Never write secrets or private data**: no passwords, tokens, keys, connection
  strings, customer names or personal details. Anyone who can read the repository
  can read this file.
- Write the text in the language the project's own documents use. Keep field names
  and allowed values in English, exactly as above.
- Put a value in double quotes if it contains \`: \` or \` #\`, or starts with a
  special character such as \`@\`, \`*\`, \`[\` or a backtick. The whole file is rejected
  if the YAML is invalid.
- A task's \`milestone\` must be the \`id\` of an existing milestone.
`;

const BLOCK_START = "<!-- dolphin:start -->";
const BLOCK_END = "<!-- dolphin:end -->";

const AGENTS_BLOCK = `${BLOCK_START}
## Project status (Dolphin)

\`${DOLPHIN_FILE}\` is the project status file. When you finish work that completes, adds,
blocks or changes a task, milestone, decision or risk, update it before you report back.
Follow \`${SKILL_PATHS[1]}\` for the format. Never put secrets in it.
${BLOCK_END}`;

/** Isaretli blogu ekler ya da yerinde yeniler; dosyanin geri kalanina dokunmaz. */
export function withAgentsBlock(current: string | null) {
  if (!current?.trim()) return `${AGENTS_BLOCK}\n`;

  const eol = current.includes("\r\n") ? "\r\n" : "\n";
  const block = AGENTS_BLOCK.replaceAll("\n", eol);

  const start = current.indexOf(BLOCK_START);
  const end = current.indexOf(BLOCK_END, start);
  if (start !== -1 && end !== -1) {
    return current.slice(0, start) + block + current.slice(end + BLOCK_END.length);
  }

  return `${current.trimEnd()}${eol}${eol}${block}${eol}`;
}

/** Claude Code `@AGENTS.md` satirini gorunce o dosyayi da yukler. */
export function importsAgentsFile(claudeFile: string) {
  return /^\s*@(\.\/)?AGENTS\.md\s*$/m.test(claudeFile);
}
