import type { DolphinDocument } from "@/lib/dolphin/format";

/** Onem sirasiyla: once sorunlar, sonra siradaki isler. */
export const ATTENTION_KINDS = [
  "invalid",
  "overdue",
  "blocked",
  "dueSoon",
  "stale",
  "inProgress",
  "highPriority",
] as const;

export type AttentionKind = (typeof ATTENTION_KINDS)[number];

export type AttentionItem = {
  key: string;
  kind: AttentionKind;
  repoId: number;
  repoName: string;
  /** Gorev veya kilometre tasi adi; projenin kendisiyle ilgiliyse null. */
  title: string | null;
  /** Engel nedeni, hedef tarih ya da dosyanin son guncellenme ani. */
  detail: string | null;
};

export type AttentionSource = {
  id: number;
  name: string;
  pushedAt: string | null;
  document: DolphinDocument | null;
  hasErrors: boolean;
  /** Kullanicinin kendi ekledigi, acik ve yuksek oncelikli gorevler. */
  todos: { id: number; title: string }[];
};

const DAY = 24 * 60 * 60 * 1000;
const DUE_SOON_DAYS = 7;
/** Agent dosyayi push'tan once yazar; kisa farklar eskime sayilmaz. */
const STALE_DAYS = 3;

/** Butun projelerden, kullanicinin bakmasi gereken seyleri toplar. */
export function collectAttention(
  sources: AttentionSource[],
  now = new Date(),
): AttentionItem[] {
  return sources
    .flatMap((source) => itemsOf(source, now))
    .sort((a, b) => ATTENTION_KINDS.indexOf(a.kind) - ATTENTION_KINDS.indexOf(b.kind));
}

function itemsOf(source: AttentionSource, now: Date): AttentionItem[] {
  const items: AttentionItem[] = [];
  const add = (
    kind: AttentionKind,
    ref: string,
    title: string | null = null,
    detail: string | null = null,
  ) =>
    items.push({
      key: `${source.id}:${ref}`,
      kind,
      repoId: source.id,
      repoName: source.name,
      title,
      detail,
    });

  if (source.hasErrors) add("invalid", "file");

  const { document } = source;
  // Duraklatilan ve biten projeler dikkat istemez.
  if (document && document.status !== "paused" && document.status !== "done") {
    const today = now.toISOString().slice(0, 10);
    const soon = new Date(now.getTime() + DUE_SOON_DAYS * DAY).toISOString().slice(0, 10);

    for (const milestone of document.milestones) {
      const due = milestone.due?.slice(0, 10);
      if (!due || milestone.status === "done" || due > soon) continue;
      add(due < today ? "overdue" : "dueSoon", `m:${milestone.id}`, milestone.title, due);
    }

    for (const task of document.tasks) {
      if (task.status === "done") continue;
      const ref = `t:${task.id}`;
      if (task.status === "blocked") add("blocked", ref, task.title, task.blockedBy);
      else if (task.status === "in_progress") add("inProgress", ref, task.title);
      else if (task.priority === "high") add("highPriority", ref, task.title);
    }

    // Dosya zaten hataliysa "eskimis" demek ayni sorunu ikinci kez soylemek olur.
    if (!source.hasErrors && isOutdated(source.pushedAt, document.updatedAt)) {
      add("stale", "file", null, document.updatedAt);
    }
  }

  for (const todo of source.todos) add("highPriority", `own:${todo.id}`, todo.title);

  return items;
}

function isOutdated(pushedAt: string | null, updatedAt: string | null) {
  if (!pushedAt || !updatedAt) return false;
  return Date.parse(pushedAt) - Date.parse(updatedAt) > STALE_DAYS * DAY;
}
