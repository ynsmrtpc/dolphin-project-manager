import { describe, expect, it } from "vitest";

import {
  isBlank,
  overviewOf,
  parseDolphinFile,
  sortTasks,
  taskProgress,
} from "@/lib/dolphin/format";
import {
  SKILL_FILE,
  STARTER_FILE,
  importsAgentsFile,
  withAgentsBlock,
} from "@/lib/dolphin/templates";

function issuesOf(source: string) {
  const result = parseDolphinFile(source);
  return result.ok ? [] : result.issues.map((issue) => `${issue.path}:${issue.code}`);
}

describe("parseDolphinFile", () => {
  it("eksik alanlara varsayılan verir ve sayısal id'yi metne çevirir", () => {
    const result = parseDolphinFile("version: 1\ntasks:\n  - id: 1\n    title: Giriş\n");

    expect(result.ok && result.document.status).toBe("active");
    expect(result.ok && result.document.tasks).toEqual([
      {
        id: "1",
        title: "Giriş",
        status: "todo",
        priority: "normal",
        milestone: null,
        blockedBy: null,
        note: null,
      },
    ]);
  });

  it("bütün hataları yerleriyle birlikte bildirir", () => {
    const source = `
version: 1
updated_at: dün
summary: [a]
tasks:
  - id: t1
    title: Bir
    status: bitti
  - id: t1
    title: İki
    milestone: m9
  - title: Kimliksiz
  - düz metin
risks: yok
`;
    expect(issuesOf(source).sort()).toEqual(
      [
        "updated_at:date",
        "summary:text",
        "tasks[0].status:enum",
        "tasks[1].id:duplicate",
        "tasks[1].milestone:unknownMilestone",
        "tasks[2].id:required",
        "tasks[3]:notMapping",
        "risks:list",
      ].sort(),
    );
  });

  it("bozuk, boş ve farklı sürümlü dosyayı reddeder", () => {
    expect(issuesOf("version: 1\ntasks: [")).toEqual([".dolphin.yml:syntax"]);
    expect(issuesOf("")).toEqual([".dolphin.yml:notMapping"]);
    expect(issuesOf("version: 2")).toEqual(["version:version"]);
    expect(issuesOf(`version: 1\nsummary: ${"a".repeat(300_000)}`)).toEqual([
      ".dolphin.yml:tooLarge",
    ]);
  });

  it("alias bombasını hata olarak döner", () => {
    const row = (name: string, ref: string) =>
      `${name}: &${name} [${Array(9).fill(`*${ref}`).join(", ")}]`;
    const bomb = ["version: 1", "a: &a [x, x]", row("b", "a"), row("c", "b"), row("d", "c")];
    expect(issuesOf(bomb.join("\n"))).toEqual([".dolphin.yml:syntax"]);
  });

  it("takvimde olmayan günü ve saat dilimsiz zamanı reddeder", () => {
    expect(issuesOf("version: 1\nupdated_at: 2026-02-31")).toEqual(["updated_at:date"]);
    expect(issuesOf("version: 1\nupdated_at: 2026-02-01T10:00:00")).toEqual([
      "updated_at:date",
    ]);
    expect(issuesOf("version: 1\nupdated_at: 2026-02-01T01:00:00+03:00")).toEqual([]);
  });
});

describe("taskProgress", () => {
  it("bitmemiş iş varken %100 göstermez", () => {
    const tasks = Array.from({ length: 200 }, (_, i) => ({
      status: i === 0 ? ("todo" as const) : ("done" as const),
    }));
    expect(taskProgress(tasks)).toEqual({ done: 199, total: 200, percent: 99 });
    expect(taskProgress([]).percent).toBe(0);
  });
});

describe("görev özeti", () => {
  const result = parseDolphinFile(`version: 1
focus: Odak
tasks:
  - { id: a, title: a, status: done }
  - { id: b, title: b, priority: low }
  - { id: c, title: c, priority: high }
  - { id: d, title: d, status: blocked }
  - { id: e, title: e, status: in_progress }
`);
  if (!result.ok) throw new Error("örnek geçersiz");
  const { document } = result;

  it("süren ve engelli işleri öne, bitenleri sona alır; eşitlikte önceliğe bakar", () => {
    expect(sortTasks(document.tasks).map((task) => task.id)).toEqual([
      "e",
      "d",
      "c",
      "b",
      "a",
    ]);
  });

  it("pano özetinde engelli iş de açık sayılır", () => {
    expect(overviewOf(document)).toEqual({
      focus: "Odak",
      done: 1,
      total: 5,
      percent: 20,
      open: 4,
      blocked: 1,
    });
  });
});

describe("şablonlar", () => {
  it("başlangıç dosyası geçerli ve boş sayılır", () => {
    const result = parseDolphinFile(STARTER_FILE);
    expect(result.ok && isBlank(result.document)).toBe(true);
  });

  /** Skill ile ayristirici birbirinden koparsa agent gecersiz dosya yazar. */
  it("skill'deki örnek ayrıştırıcıdan geçer", () => {
    const example = SKILL_FILE.match(/```yaml\n([\s\S]*?)```/)?.[1] ?? "";
    const result = parseDolphinFile(example);

    expect(result.ok).toBe(true);
    expect(result.ok && result.document.tasks[1].blockedBy).toBe(
      "Waiting for SMTP credentials",
    );
  });

  it("skill başlığı geçerli YAML", async () => {
    const { parse } = await import("yaml");
    const header = parse(SKILL_FILE.split("---\n")[1]);
    expect(header.name).toBe("dolphin");
    expect(header.description.length).toBeLessThan(1024);
  });

  it("AGENTS bloğunu bir kez ekler, içeriği ve satır sonlarını korur", () => {
    const once = withAgentsBlock("# Kurallar\r\n");
    expect(once.startsWith("# Kurallar\r\n\r\n<!-- dolphin:start -->\r\n")).toBe(true);
    expect(once.replaceAll("\r\n", "")).not.toContain("\n");
    expect(withAgentsBlock(once)).toBe(once);
  });

  it("eski bloğu yerinde yeniler", () => {
    const next = withAgentsBlock(
      "önce\n<!-- dolphin:start -->\neski\n<!-- dolphin:end -->\nsonra\n",
    );
    expect(next).not.toContain("eski");
    expect(next.startsWith("önce\n")).toBe(true);
    expect(next.endsWith("\nsonra\n")).toBe(true);
  });

  it("@AGENTS.md satırını tanır", () => {
    expect(importsAgentsFile("@AGENTS.md\r\n")).toBe(true);
    expect(importsAgentsFile("AGENTS.md dosyasına bak")).toBe(false);
  });
});
