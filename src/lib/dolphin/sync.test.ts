import { beforeEach, describe, expect, it, vi } from "vitest";

import type { RepoRow } from "@/lib/db";
import { reset, seedRepo, seedUser } from "@/test/support";

const gh = vi.hoisted(() => ({
  file: null as string | null,
  repoGone: false,
  /** Istek atilan depolar ve depo bazinda firlatilacak hatalar. */
  asked: [] as string[],
  fails: new Map<string, Error>(),
}));

vi.mock("@/lib/github", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/github")>();
  return {
    ...actual,
    fetchFile: async (_token: string, fullName: string) => {
      gh.asked.push(fullName);
      const error = gh.fails.get(fullName);
      if (error) throw error;
      return gh.file;
    },
    fetchRepo: async () => {
      if (gh.repoGone) throw new actual.GithubError(404, "yok");
      return {};
    },
  };
});

const { db } = await import("@/lib/db");
const { isDolphinStale, readDolphin, staleBoardRepos, syncDolphin, syncDolphinBoard } =
  await import("@/lib/dolphin/sync");
const { GithubError } = await import("@/lib/github");

let userId: number;
let repoId: number;
const row = () => db.prepare(`SELECT * FROM repos WHERE id = ?`).get(repoId) as RepoRow;
const sync = () => syncDolphin("token", row());

beforeEach(() => {
  reset(db);
  userId = seedUser(db).id;
  repoId = seedRepo(db, userId, { name: "ana" }).id;
  gh.file = "version: 1\nsummary: Merhaba\n";
  gh.repoGone = false;
  gh.asked = [];
  gh.fails.clear();
});

describe("syncDolphin", () => {
  it("geçerli dosyayı saklar ve tazelik damgası basar", async () => {
    expect(isDolphinStale(row())).toBe(true);
    await sync();

    expect(readDolphin(repoId).document?.summary).toBe("Merhaba");
    expect(isDolphinStale(row())).toBe(false);
  });

  it("dosya bozulursa son geçerli durumu korur, düzelince hatayı temizler", async () => {
    await sync();
    gh.file = "version: 1\nstatus: bitti\n";
    await sync();

    expect(readDolphin(repoId).document?.summary).toBe("Merhaba");
    expect(readDolphin(repoId).issues).toHaveLength(1);

    gh.file = "version: 1\nsummary: Yeni\n";
    await sync();
    expect(readDolphin(repoId)).toMatchObject({ document: { summary: "Yeni" }, issues: [] });
  });

  it("dosya silinince durumu temizler", async () => {
    await sync();
    gh.file = null;
    await sync();
    expect(readDolphin(repoId).document).toBeNull();
  });

  it("depoya erişim kalktıysa durumu silmez", async () => {
    await sync();
    gh.file = null;
    gh.repoGone = true;

    await expect(sync()).rejects.toMatchObject({ status: 404 });
    expect(readDolphin(repoId).document?.summary).toBe("Merhaba");
  });
});

describe("pano tazelemesi", () => {
  const minutesAgo = (minutes: number) =>
    new Date(Date.now() - minutes * 60 * 1000).toISOString();
  const stamp = (id: number, syncedAt: string, pushedAt: string) =>
    db
      .prepare(`UPDATE repos SET dolphin_synced_at = ?, pushed_at = ? WHERE id = ?`)
      .run(syncedAt, pushedAt, id);
  const stale = () => staleBoardRepos(userId).map((repo) => repo.id);
  const board = () => syncDolphinBoard({ id: userId, access_token: "token" });

  it("hiç okunmamış depoyu okur, sonra tekrar sormaz", async () => {
    expect(stale()).toEqual([repoId]);
    await board();
    expect(readDolphin(repoId).document?.summary).toBe("Merhaba");
    expect(stale()).toEqual([]);
  });

  it("Dolphin kurulu olmayan depoya yalnızca yeni push gelince sorar", () => {
    stamp(repoId, minutesAgo(600), minutesAgo(700));
    expect(stale()).toEqual([]);
    stamp(repoId, minutesAgo(600), minutesAgo(5));
    expect(stale()).toEqual([repoId]);
  });

  it("Dolphin kurulu depoyu süre dolunca ya da yeni push gelince okur", async () => {
    await board();
    stamp(repoId, minutesAgo(1), minutesAgo(700));
    expect(stale()).toEqual([]);
    stamp(repoId, minutesAgo(600), minutesAgo(700));
    expect(stale()).toEqual([repoId]);
    stamp(repoId, minutesAgo(1), minutesAgo(0));
    expect(stale()).toEqual([repoId]);
  });

  it("arşivdeki, kayıp ve başkasına ait depoları atlar", () => {
    seedRepo(db, userId, { archived: true });
    seedRepo(db, seedUser(db, { login: "other" }).id);
    const missing = seedRepo(db, userId).id;
    db.prepare(`UPDATE repos SET missing_since = ? WHERE id = ?`).run(minutesAgo(1), missing);
    expect(stale()).toEqual([repoId]);
  });

  it("bir deponun hatası diğerlerini durdurmaz", async () => {
    const second = seedRepo(db, userId, { name: "ikinci" }).id;
    gh.fails.set("tester/ana", new GithubError(500, "boom"));
    await board();
    expect(readDolphin(repoId).syncedAt).toBeNull();
    expect(readDolphin(second).document?.summary).toBe("Merhaba");
  });

  it("kota bitince kalan depoları sormayı bırakır", async () => {
    for (let index = 0; index < 20; index += 1) {
      const { fullName } = seedRepo(db, userId, { name: `depo-${index}` });
      gh.fails.set(fullName, new GithubError(403, "kota", { rateLimited: true }));
    }
    gh.fails.set("tester/ana", new GithubError(403, "kota", { rateLimited: true }));
    await board();
    expect(gh.asked.length).toBeLessThanOrEqual(5);
  });
});
