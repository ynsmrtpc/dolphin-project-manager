import { isDeepStrictEqual } from "node:util";
import { isMap, isScalar, isSeq, parseDocument, type YAMLMap } from "yaml";

import { parseDolphinFile, type DolphinDocument } from "@/lib/dolphin/format";

export type CompleteResult =
  | { status: "changed"; source: string; document: DolphinDocument }
  | { status: "alreadyDone"; document: DolphinDocument }
  | { status: "notFound" | "invalid" | "unsupported" };

type Edit = { start: number; end: number; text: string };

/**
 * Bir gorevi dosya metninde `done` yapar ve `updated_at` degerini yeniler.
 *
 * YAML'i bastan yazdirmiyoruz: yorumlar, tirnaklar ve satir sonlari korunsun,
 * commit yalnizca degisen satirlari gostersin. Sonuc yeniden okunup beklenen
 * belgeyle karsilastirilir; en ufak fark varsa dosyaya dokunulmaz.
 */
export function completeTask(source: string, taskId: string, now: string): CompleteResult {
  const before = parseDolphinFile(source);
  if (!before.ok) return { status: "invalid" };

  const index = before.document.tasks.findIndex((task) => task.id === taskId);
  if (index === -1) return { status: "notFound" };
  if (before.document.tasks[index].status === "done") {
    return { status: "alreadyDone", document: before.document };
  }

  const root = parseDocument(source).contents;
  const tasks = isMap(root) ? root.get("tasks", true) : null;
  const task = isSeq(tasks) ? tasks.items[index] : null;
  if (!isMap(root) || !isMap(task)) return { status: "unsupported" };

  const status = replaceValue(task, "status", "done") ?? insertFirst(source, task, "status: done");
  if (!status) return { status: "unsupported" };

  const updatedAt = before.document.updatedAt
    ? replaceValue(root, "updated_at", now)
    : null;

  const edits = [status, updatedAt].filter((edit) => edit !== null);
  // Sondan basa: onceki degisiklik sonrakinin konumunu kaydirmasin.
  const next = edits
    .sort((a, b) => b.start - a.start)
    .reduce((text, edit) => text.slice(0, edit.start) + edit.text + text.slice(edit.end), source);

  const expected: DolphinDocument = {
    ...before.document,
    updatedAt: updatedAt ? now : before.document.updatedAt,
    tasks: before.document.tasks.map((item, i) =>
      i === index ? { ...item, status: "done" } : item,
    ),
  };
  const after = parseDolphinFile(next);
  if (!after.ok || !isDeepStrictEqual(after.document, expected)) {
    return { status: "unsupported" };
  }

  return { status: "changed", source: next, document: after.document };
}

function replaceValue(map: YAMLMap, key: string, text: string): Edit | null {
  const node = map.get(key, true);
  // Bos deger (`status:`) metinde yer kaplamaz; yerine yazinca bosluk eksik kalir.
  if (!isScalar(node) || !node.range || node.range[0] === node.range[1]) return null;
  return { start: node.range[0], end: node.range[1], text };
}

/** `status` hic yazilmamissa gorevin ilk alani olarak eklenir. */
function insertFirst(source: string, map: YAMLMap, text: string): Edit | null {
  const key = map.items[0]?.key;
  if (map.has("status") || !isScalar(key) || !key.range) return null;

  const start = key.range[0];
  if (map.flow) return { start, end: start, text: `${text}, ` };

  const lineStart = source.lastIndexOf("\n", start - 1) + 1;
  const newline = source[lineStart - 2] === "\r" ? "\r\n" : "\n";
  return { start, end: start, text: text + newline + " ".repeat(start - lineStart) };
}
