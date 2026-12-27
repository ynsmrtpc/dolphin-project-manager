import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { init } from "@/cli/init";
import { READ_PATHS } from "@/lib/dolphin/plan";
import { SKILL_FILE, SKILL_PATHS, STARTER_FILE } from "@/lib/dolphin/templates";

describe("dolphinpm init", () => {
  let base: string;
  let repo: string;
  const text = (path: string) => readFileSync(join(repo, path), "utf8");
  const write = (path: string, content: string | Buffer) =>
    writeFileSync(join(repo, path), content);

  beforeEach(() => {
    base = realpathSync(mkdtempSync(join(tmpdir(), "dolphin-cli-")));
    repo = join(base, "repo");
    mkdirSync(join(repo, ".git"), { recursive: true });
  });
  afterEach(() => rmSync(base, { recursive: true, force: true }));

  it("alt klasörden çalışınca dosyaları depo köküne yazar, ikincisinde değişiklik yapmaz", () => {
    mkdirSync(join(repo, "src/deep"), { recursive: true });

    const first = init(join(repo, "src/deep"));
    expect(first?.root).toBe(repo);
    expect(first?.created.sort()).toEqual([...READ_PATHS].sort());
    expect(text(".dolphin.yml")).toBe(STARTER_FILE);
    expect(text(SKILL_PATHS[0])).toBe(SKILL_FILE);

    expect(init(repo)).toEqual({ root: repo, created: [], updated: [], skipped: [] });
  });

  it("dolu durum dosyasını ve mevcut AGENTS.md içeriğini korur", () => {
    write(".dolphin.yml", "version: 1\n");
    write("AGENTS.md", "# Kurallar\n");

    expect(init(repo)?.updated).toEqual(["AGENTS.md"]);
    expect(text(".dolphin.yml")).toBe("version: 1\n");
    expect(text("AGENTS.md")).toMatch(/^# Kurallar\n\n<!-- dolphin:start -->/);
  });

  it("dry-run hiçbir şey yazmaz", () => {
    expect(init(repo, { dryRun: true })?.created).toHaveLength(READ_PATHS.length);
    expect(readdirSync(repo)).toEqual([".git"]);
  });

  it("git deposu değilse yazmadan null döner", () => {
    const plain = join(base, "plain");
    mkdirSync(plain);
    expect(init(plain)).toBeNull();
    expect(readdirSync(plain)).toEqual([]);
  });

  it("CRLF'e çevrilmiş skill dosyasını değişmiş saymaz", () => {
    init(repo);
    write(SKILL_PATHS[0], SKILL_FILE.replaceAll("\n", "\r\n"));
    expect(init(repo)?.updated).toEqual([]);
  });

  it("UTF-8 olmayan dosyayı bozmak yerine durur", () => {
    const original = Buffer.from([0xff, 0xfe, 0x41, 0x00]);
    write("AGENTS.md", original);
    expect(() => init(repo)).toThrow("AGENTS.md");
    expect(readFileSync(join(repo, "AGENTS.md"))).toEqual(original);
    expect(existsSync(join(repo, ".dolphin.yml"))).toBe(false);
  });

  it.skipIf(process.platform === "win32")("depo dışına çıkan bağlantıların ardına yazmaz", () => {
    const outside = join(base, "outside");
    mkdirSync(outside);
    symlinkSync(outside, join(repo, ".claude"));
    symlinkSync(join(base, "yok.yml"), join(repo, ".dolphin.yml"));

    expect(init(repo)?.skipped.sort()).toEqual([SKILL_PATHS[0], ".dolphin.yml"].sort());
    expect(readdirSync(outside)).toEqual([]);
    expect(existsSync(join(base, "yok.yml"))).toBe(false);
  });
});
