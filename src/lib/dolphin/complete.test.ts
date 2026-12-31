import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { db } from "@/lib/db";
import { completeDolphinTask } from "@/lib/dolphin/complete";
import { readDolphin } from "@/lib/dolphin/sync";
import { reset, seedRepo, seedUser } from "@/test/support";

const FILE = "version: 1\ntasks:\n  - id: t1\n    title: Görev ğüş\n    status: todo\n";
const URL = "https://api.github.com/repos/tester/ana/contents/.dolphin.yml";

let repoId: number;
let remote: { content: string; sha: string } | null;
let onPut: () => Response | null;
let puts: { message: string; content: string; sha: string; branch?: string }[];

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const run = () =>
  completeDolphinTask("token", { id: repoId, full_name: "tester/ana" }, "t1", "mesaj");
const saved = () => readDolphin(repoId).document?.tasks[0].status;

beforeEach(() => {
  reset(db);
  repoId = seedRepo(db, seedUser(db).id, { name: "ana" }).id;
  remote = { content: FILE, sha: "s1" };
  onPut = () => null;
  puts = [];

  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    expect(url).toBe(URL);
    if (init?.method !== "PUT") {
      if (!remote) return json({}, 404);
      // GitHub base64 metnini satirlara boler.
      const encoded = Buffer.from(remote.content).toString("base64").replace(/.{60}/g, "$&\n");
      return json({ content: encoded, sha: remote.sha });
    }
    puts.push(JSON.parse(String(init.body)));
    return onPut() ?? json({});
  });
});

afterEach(() => vi.unstubAllGlobals());

describe("completeDolphinTask", () => {
  it("dosyayı okuduğu sürümün üstüne yazar ve sonucu saklar", async () => {
    expect(await run()).toBe("completed");
    expect(puts).toHaveLength(1);
    expect(puts[0]).toMatchObject({ message: "mesaj", sha: "s1" });
    expect(Buffer.from(puts[0].content, "base64").toString("utf8")).toBe(
      FILE.replace("todo", "done"),
    );
    expect(saved()).toBe("done");
  });

  it("arada gelen değişikliği ezmeden yeni sürümle tekrar dener", async () => {
    onPut = () => {
      if (puts.length > 1) return null;
      remote = { content: `${FILE}summary: Yeni\n`, sha: "s2" };
      return json({ message: "does not match" }, 409);
    };
    expect(await run()).toBe("completed");
    expect(puts[1].sha).toBe("s2");
    expect(Buffer.from(puts[1].content, "base64").toString("utf8")).toContain("summary: Yeni");
  });

  it("dosya sürekli değişiyorsa vazgeçer", async () => {
    onPut = () => {
      remote = { content: FILE, sha: `s${puts.length + 1}` };
      return json({}, 409);
    };
    expect(await run()).toBe("conflict");
    expect(saved()).toBeUndefined();
  });

  it("korumalı dalı çakışmadan ayırır", async () => {
    onPut = () => json({ message: "Repository rule violations found" }, 409);
    expect(await run()).toBe("protected");
    expect(puts).toHaveLength(1);
  });

  it("depoda zaten bitmişse commit atmaz, kayıtlı durumu tazeler", async () => {
    remote = { content: FILE.replace("todo", "done"), sha: "s1" };
    expect(await run()).toBe("alreadyDone");
    expect(puts).toHaveLength(0);
    expect(saved()).toBe("done");
  });

  it("dosya yoksa yazmaz, yetki hatasını iletir", async () => {
    onPut = () => json({}, 403);
    await expect(run()).rejects.toMatchObject({ status: 403 });
    expect(saved()).toBeUndefined();

    remote = null;
    expect(await run()).toBe("notFound");
  });
});
