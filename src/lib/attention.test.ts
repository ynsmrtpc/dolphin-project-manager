import { describe, expect, it } from "vitest";

import { collectAttention, type AttentionSource } from "@/lib/attention";
import { parseDolphinFile } from "@/lib/dolphin/format";

const NOW = new Date("2026-03-10T12:00:00Z");

function source(yaml: string | null, overrides: Partial<AttentionSource> = {}): AttentionSource {
  const parsed = yaml === null ? null : parseDolphinFile(`version: 1\n${yaml}`);
  if (parsed && !parsed.ok) throw new Error(JSON.stringify(parsed.issues));
  return {
    id: 1,
    name: "ana",
    pushedAt: null,
    document: parsed?.document ?? null,
    hasErrors: false,
    todos: [],
    ...overrides,
  };
}

const kinds = (...sources: AttentionSource[]) =>
  collectAttention(sources, NOW).map((item) => `${item.kind}:${item.title ?? ""}`);

const TASKS = `tasks:
  - { id: t1, title: yüksek, priority: high }
  - { id: t2, title: sürüyor, status: in_progress, priority: high }
  - { id: t3, title: engelli, status: blocked, blocked_by: anahtar }
  - { id: t4, title: sıradan }
  - { id: t5, title: biten, status: done, priority: high }
`;

describe("collectAttention", () => {
  it("görevleri önem sırasıyla, her birini bir kez listeler", () => {
    expect(kinds(source(TASKS))).toEqual([
      "blocked:engelli",
      "inProgress:sürüyor",
      "highPriority:yüksek",
    ]);
    expect(collectAttention([source(TASKS)], NOW)[0].detail).toBe("anahtar");
  });

  it("sorunları projeler arasında da öne alır", () => {
    const own = source(null, { todos: [{ id: 5, title: "kendi" }] });
    expect(kinds(own, source(null, { id: 2, hasErrors: true }))).toEqual([
      "invalid:",
      "highPriority:kendi",
    ]);
  });

  it("geciken ve bir hafta içindeki kilometre taşlarını gösterir", () => {
    const milestone = (id: string, due: string, status = "todo") =>
      `  - { id: ${id}, title: ${id}, due: ${due}, status: ${status} }\n`;
    const yaml =
      "milestones:\n" +
      milestone("dün", "2026-03-09") +
      milestone("bugün", "2026-03-10") +
      milestone("hafta", "2026-03-17") +
      milestone("uzak", "2026-03-18") +
      milestone("bitti", "2026-03-01", "done");
    expect(kinds(source(yaml))).toEqual(["overdue:dün", "dueSoon:bugün", "dueSoon:hafta"]);
  });

  it("durum dosyası push'lardan üç günden fazla gerideyse uyarır", () => {
    const yaml = "updated_at: 2026-03-01T00:00:00Z\n";
    expect(kinds(source(yaml, { pushedAt: "2026-03-03T00:00:00Z" }))).toEqual([]);
    expect(kinds(source(yaml, { pushedAt: "2026-03-05T00:00:00Z" }))).toEqual(["stale:"]);
    expect(
      kinds(source(yaml, { pushedAt: "2026-03-05T00:00:00Z", hasErrors: true })),
    ).toEqual(["invalid:"]);
  });

  it("duraklatılan ve biten projelerin görevlerini saymaz, kendi görevlerini sayar", () => {
    const todos = [{ id: 1, title: "kendi" }];
    for (const status of ["paused", "done"]) {
      expect(kinds(source(`status: ${status}\n${TASKS}`, { todos }))).toEqual([
        "highPriority:kendi",
      ]);
    }
  });

  it("gösterecek bir şey yoksa boş döner", () => {
    expect(collectAttention([source(null)], NOW)).toEqual([]);
  });
});
