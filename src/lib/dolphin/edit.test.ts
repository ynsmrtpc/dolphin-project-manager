import { describe, expect, it } from "vitest";

import { completeTask } from "@/lib/dolphin/edit";

const NOW = "2026-03-01T12:00:00.000Z";

const FILE = `# Durum dosyası
version: 1
updated_at: 2026-01-15T10:00:00Z # son güncelleme
summary: |
  status: todo yazan bir özet
tasks:
  - id: t1
    title: "Giriş: ekranı"
    status: in_progress   # sürüyor
    note: >-
      uzun
      not
  - id: t2
    title: Durumu yazılmamış
  - { id: t3, title: Tek satır }
  - id: t4
    title: Biten
    status: done
risks: []
`;

function changed(source: string, id: string) {
  const result = completeTask(source, id, NOW);
  if (result.status !== "changed") throw new Error(result.status);
  return result;
}

/** Metinde farkli olan satirlar. */
const diff = (before: string, after: string) => {
  const old = before.split("\n");
  return after.split("\n").filter((line) => !old.includes(line));
};

describe("completeTask", () => {
  it("yalnızca görevin durumunu ve güncelleme zamanını değiştirir", () => {
    const { source, document } = changed(FILE, "t1");
    expect(diff(FILE, source)).toEqual([
      `updated_at: ${NOW} # son güncelleme`,
      "    status: done   # sürüyor",
    ]);
    expect(document.tasks[0].status).toBe("done");
  });

  it("durumu yazılmamış göreve alanı ekler", () => {
    const { source } = changed(FILE, "t2");
    expect(source).toContain("  - status: done\n    id: t2\n    title: Durumu yazılmamış\n");
  });

  it("tek satırlık yazımı destekler", () => {
    expect(changed(FILE, "t3").source).toContain(
      "- { status: done, id: t3, title: Tek satır }",
    );
  });

  it("Windows satır sonlarını korur", () => {
    const windows = FILE.replaceAll("\n", "\r\n");
    for (const id of ["t1", "t2"]) {
      expect(changed(windows, id).source.replaceAll("\r\n", "")).not.toMatch(/[\r\n]/);
    }
  });

  it("updated_at yoksa eklemez", () => {
    const source = "version: 1\ntasks:\n- id: 1\n  title: a\n  status: 'todo'\n";
    expect(changed(source, "1").source).toBe(
      "version: 1\ntasks:\n- id: 1\n  title: a\n  status: done\n",
    );
  });

  it("biten, olmayan ve hatalı dosyadaki görevi değiştirmez", () => {
    expect(completeTask(FILE, "t4", NOW).status).toBe("alreadyDone");
    expect(completeTask(FILE, "t9", NOW).status).toBe("notFound");
    expect(completeTask("version: 1\nstatus: bitti\n", "t1", NOW).status).toBe("invalid");
  });

  it("başka görevi de etkileyecek yazımı reddeder", () => {
    const shared = `version: 1
tasks:
  - id: t1
    title: a
    status: &s todo
  - id: t2
    title: b
    status: *s
`;
    expect(completeTask(shared, "t1", NOW).status).toBe("unsupported");
  });
});
