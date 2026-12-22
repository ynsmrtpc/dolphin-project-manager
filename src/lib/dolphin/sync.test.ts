import { beforeEach, describe, expect, it, vi } from "vitest";

import type { RepoRow } from "@/lib/db";
import { reset, seedRepo, seedUser } from "@/test/support";

const gh = vi.hoisted(() => ({ file: null as string | null, repoGone: false }));

vi.mock("@/lib/github", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/github")>();
  return {
    ...actual,
    fetchFile: async () => gh.file,
    fetchRepo: async () => {
      if (gh.repoGone) throw new actual.GithubError(404, "yok");
      return {};
    },
  };
});

const { db } = await import("@/lib/db");
const { isDolphinStale, readDolphin, syncDolphin } = await import("@/lib/dolphin/sync");

let repoId: number;
const row = () => db.prepare(`SELECT * FROM repos WHERE id = ?`).get(repoId) as RepoRow;
const sync = () => syncDolphin("token", row());

beforeEach(() => {
  reset(db);
  repoId = seedRepo(db, seedUser(db).id).id;
  gh.file = "version: 1\nsummary: Merhaba\n";
  gh.repoGone = false;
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
