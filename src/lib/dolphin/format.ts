import { parseDocument } from "yaml";

/**
 * `.dolphin.yml` sozlesmesi. Dosyayi AI agent'lar yazar, biz yalnizca okuruz;
 * bu yuzden hicbir alana guvenmeyip hepsini dogruluyoruz.
 *
 * Alan eklerken `templates.ts` icindeki skill metnini de guncelle.
 */
export const DOLPHIN_FILE = ".dolphin.yml";
export const DOLPHIN_VERSION = 1;

const MAX_LENGTH = 256 * 1024;
const MAX_ISSUES = 20;

export const PROJECT_STATUSES = ["planning", "active", "paused", "done"] as const;
export const TASK_STATUSES = ["todo", "in_progress", "blocked", "done"] as const;
export const MILESTONE_STATUSES = ["todo", "in_progress", "done"] as const;
export const LEVELS = ["low", "normal", "high"] as const;

export type Level = (typeof LEVELS)[number];
export type TaskStatus = (typeof TASK_STATUSES)[number];
export type MilestoneStatus = (typeof MILESTONE_STATUSES)[number];

export type DolphinTask = {
  id: string;
  title: string;
  status: TaskStatus;
  priority: Level;
  milestone: string | null;
  blockedBy: string | null;
  note: string | null;
};

export type DolphinMilestone = {
  id: string;
  title: string;
  status: MilestoneStatus;
  due: string | null;
};

export type DolphinDecision = {
  id: string;
  title: string;
  date: string | null;
  reason: string | null;
};

export type DolphinRisk = {
  id: string;
  title: string;
  severity: Level;
  mitigation: string | null;
};

export type DolphinNote = { id: string; title: string; content: string | null };

export type DolphinDocument = {
  updatedAt: string | null;
  summary: string | null;
  status: (typeof PROJECT_STATUSES)[number];
  phase: string | null;
  focus: string | null;
  milestones: DolphinMilestone[];
  tasks: DolphinTask[];
  decisions: DolphinDecision[];
  risks: DolphinRisk[];
  notes: DolphinNote[];
};

export type DolphinIssueCode =
  | "tooLarge"
  | "syntax"
  | "notMapping"
  | "version"
  | "required"
  | "text"
  | "list"
  | "enum"
  | "date"
  | "duplicate"
  | "unknownMilestone";

/** `path` dosyadaki yeri gosterir: `tasks[2].status`. */
export type DolphinIssue = { path: string; code: DolphinIssueCode; detail?: string };

export type DolphinParseResult =
  | { ok: true; document: DolphinDocument }
  | { ok: false; issues: DolphinIssue[] };

type Dict = Record<string, unknown>;

const isDict = (value: unknown): value is Dict =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export function parseDolphinFile(source: string): DolphinParseResult {
  const fail = (code: DolphinIssueCode, detail?: string): DolphinParseResult => ({
    ok: false,
    issues: [{ path: DOLPHIN_FILE, code, detail }],
  });

  if (source.length > MAX_LENGTH) return fail("tooLarge");

  let root: unknown;
  try {
    const parsed = parseDocument(source);
    if (parsed.errors.length > 0) {
      return fail("syntax", parsed.errors[0].message.split("\n")[0]);
    }
    // Alias bombasina karsi sinir `yaml` paketinde varsayilan olarak acik; asilirsa firlatir.
    root = parsed.toJS();
  } catch (error) {
    return fail("syntax", error instanceof Error ? error.message : undefined);
  }

  if (!isDict(root)) return fail("notMapping");
  // Bilinmeyen surumde alanlarin anlami degismis olabilir; tahmin yurutmuyoruz.
  if (root.version !== DOLPHIN_VERSION) {
    return { ok: false, issues: [{ path: "version", code: "version" }] };
  }

  const issues: DolphinIssue[] = [];
  const report = (path: string, code: DolphinIssueCode, detail?: string) => {
    issues.push({ path, code, detail });
  };

  function text(source: Dict, key: string, path: string): string | null {
    const value = source[key];
    if (value === undefined || value === null) return null;
    // Agent `id: 1` veya `title: 2026` yazabilir; niyet acik.
    if (typeof value === "number" || typeof value === "boolean") return String(value);
    if (typeof value !== "string") {
      report(path + key, "text");
      return null;
    }
    return value.trim() || null;
  }

  function required(source: Dict, key: string, path: string): string {
    const before = issues.length;
    const value = text(source, key, path);
    if (value === null && issues.length === before) report(path + key, "required");
    return value ?? "";
  }

  function choice<T extends string>(
    source: Dict,
    key: string,
    path: string,
    allowed: readonly T[],
    fallback: T,
  ): T {
    const value = source[key];
    if (value === undefined || value === null) return fallback;
    if (allowed.includes(value as T)) return value as T;
    report(path + key, "enum", allowed.join(", "));
    return fallback;
  }

  function date(source: Dict, key: string, path: string): string | null {
    const value = text(source, key, path);
    if (value === null) return null;
    if (!isIsoDate(value)) {
      report(path + key, "date");
      return null;
    }
    return value;
  }

  function list<T extends { id: string }>(
    source: Dict,
    key: string,
    read: (item: Dict, path: string) => T,
  ): T[] {
    const value = source[key];
    if (value === undefined || value === null) return [];
    if (!Array.isArray(value)) {
      report(key, "list");
      return [];
    }

    const seen = new Set<string>();
    return value.flatMap((item, index) => {
      const path = `${key}[${index}]`;
      if (!isDict(item)) {
        report(path, "notMapping");
        return [];
      }
      const entry = read(item, `${path}.`);
      if (entry.id && seen.has(entry.id)) report(`${path}.id`, "duplicate", entry.id);
      seen.add(entry.id);
      return [entry];
    });
  }

  const document: DolphinDocument = {
    updatedAt: date(root, "updated_at", ""),
    summary: text(root, "summary", ""),
    status: choice(root, "status", "", PROJECT_STATUSES, "active"),
    phase: text(root, "phase", ""),
    focus: text(root, "focus", ""),
    milestones: list(root, "milestones", (item, path) => ({
      id: required(item, "id", path),
      title: required(item, "title", path),
      status: choice(item, "status", path, MILESTONE_STATUSES, "todo"),
      due: date(item, "due", path),
    })),
    tasks: list(root, "tasks", (item, path) => ({
      id: required(item, "id", path),
      title: required(item, "title", path),
      status: choice(item, "status", path, TASK_STATUSES, "todo"),
      priority: choice(item, "priority", path, LEVELS, "normal"),
      milestone: text(item, "milestone", path),
      blockedBy: text(item, "blocked_by", path),
      note: text(item, "note", path),
    })),
    decisions: list(root, "decisions", (item, path) => ({
      id: required(item, "id", path),
      title: required(item, "title", path),
      date: date(item, "date", path),
      reason: text(item, "reason", path),
    })),
    risks: list(root, "risks", (item, path) => ({
      id: required(item, "id", path),
      title: required(item, "title", path),
      severity: choice(item, "severity", path, LEVELS, "normal"),
      mitigation: text(item, "mitigation", path),
    })),
    notes: list(root, "notes", (item, path) => ({
      id: required(item, "id", path),
      title: required(item, "title", path),
      content: text(item, "content", path),
    })),
  };

  const milestoneIds = new Set(document.milestones.map((item) => item.id));
  document.tasks.forEach((task, index) => {
    if (task.milestone && !milestoneIds.has(task.milestone)) {
      report(`tasks[${index}].milestone`, "unknownMilestone", task.milestone);
    }
  });

  if (issues.length > 0) return { ok: false, issues: issues.slice(0, MAX_ISSUES) };
  return { ok: true, document };
}

/** `2026-12-22` veya saat dilimi belirtilmis tam ISO-8601. 2026-02-31 gibi gunleri reddeder. */
function isIsoDate(value: string) {
  const match = value.match(
    /^(\d{4}-\d{2}-\d{2})(T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2}))?$/,
  );
  if (!match || Number.isNaN(Date.parse(value))) return false;
  const day = new Date(`${match[1]}T00:00:00Z`);
  return !Number.isNaN(day.getTime()) && day.toISOString().startsWith(match[1]);
}

/** Yuzdeyi agent'a yazdirmiyoruz; tahmin degil, sayim olsun. */
export function taskProgress(tasks: { status: TaskStatus }[]) {
  const done = tasks.filter((task) => task.status === "done").length;
  return {
    done,
    total: tasks.length,
    percent: tasks.length === 0 ? 0 : Math.floor((done / tasks.length) * 100),
  };
}

/** Once suren isler, en sonda bitenler. */
export const STATUS_ORDER: TaskStatus[] = ["in_progress", "blocked", "todo", "done"];
const PRIORITY_ORDER: Level[] = ["high", "normal", "low"];

/** Duruma, sonra oncelige gore; esitlikte dosyadaki sira korunur. */
export function sortTasks(tasks: DolphinTask[]) {
  return [...tasks].sort(
    (a, b) =>
      STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status) ||
      PRIORITY_ORDER.indexOf(a.priority) - PRIORITY_ORDER.indexOf(b.priority),
  );
}

export type DolphinOverview = {
  focus: string | null;
  done: number;
  total: number;
  percent: number;
  open: number;
  blocked: number;
};

/** Pano satirinda gosterilen ozet; belgenin tamamini tarayiciya gondermemek icin. */
export function overviewOf(document: DolphinDocument): DolphinOverview {
  const progress = taskProgress(document.tasks);
  return {
    ...progress,
    focus: document.focus,
    open: progress.total - progress.done,
    blocked: document.tasks.filter((task) => task.status === "blocked").length,
  };
}

/** Kurulum sablonu henuz agent tarafindan doldurulmamis. */
export function isBlank(document: DolphinDocument) {
  return (
    !document.summary &&
    document.tasks.length === 0 &&
    document.milestones.length === 0
  );
}
