import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { installDolphin } from "@/lib/dolphin/install";
import { planInstall } from "@/lib/dolphin/plan";
import { SKILL_FILE, SKILL_PATHS } from "@/lib/dolphin/templates";

const empty = {
  ".dolphin.yml": null,
  "AGENTS.md": null,
  "CLAUDE.md": null,
  [SKILL_PATHS[0]]: null,
  [SKILL_PATHS[1]]: null,
};
const paths = (changes: { path: string }[]) => changes.map((item) => item.path).sort();

describe("planInstall", () => {
  it("boş depoda bütün dosyaları ekler, CLAUDE.md AGENTS.md'yi çağırır", () => {
    const changes = planInstall({ files: empty, symlinks: new Set() });
    expect(paths(changes)).toEqual(Object.keys(empty).sort());
    expect(changes.find((item) => item.path === "CLAUDE.md")?.content).toBe("@AGENTS.md\n");
  });

  it("dolu durum dosyasına dokunmaz ve ikinci kurulumda değişiklik üretmez", () => {
    const files: Record<string, string | null> = { ...empty, ".dolphin.yml": "dolu" };
    const changes = planInstall({ files, symlinks: new Set() });
    expect(paths(changes)).not.toContain(".dolphin.yml");

    for (const change of changes) files[change.path] = change.content;
    expect(planInstall({ files, symlinks: new Set() })).toEqual([]);
  });

  it("sembolik bağlantıyı ezmez", () => {
    const files = { ...empty, "AGENTS.md": "kural", "CLAUDE.md": "kural" };
    expect(paths(planInstall({ files, symlinks: new Set(["CLAUDE.md"]) }))).not.toContain(
      "CLAUDE.md",
    );

    const reversed = paths(planInstall({ files, symlinks: new Set(["AGENTS.md"]) }));
    expect(reversed).toContain("CLAUDE.md");
    expect(reversed).not.toContain("AGENTS.md");
  });
});

describe("installDolphin", () => {
  type Call = { method: string; path: string; body: Record<string, unknown> | null };
  let calls: Call[];
  let repo: Record<string, unknown>;
  let overrides: Record<string, () => Response>;

  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
  const writes = () => calls.filter((call) => call.method !== "GET");
  const run = () => installDolphin("token", "tester/repo", { title: "başlık", body: "gövde" });

  beforeEach(() => {
    calls = [];
    overrides = {};
    repo = {
      full_name: "tester/repo",
      default_branch: "main",
      archived: false,
      permissions: { push: true },
    };

    vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
      const method = init?.method ?? "GET";
      const path = String(url).replace("https://api.github.com/repos/tester/repo", "");
      calls.push({ method, path, body: init?.body ? JSON.parse(String(init.body)) : null });

      const override = overrides[`${method} ${path}`];
      if (override) return override();

      if (method === "DELETE") return new Response(null, { status: 204 });
      if (path === "") return json(repo);
      if (path.startsWith("/contents/")) return json({}, 404);
      if (method === "GET" && path.startsWith("/pulls")) return json([]);
      if (path === "/git/ref/heads/main") return json({ object: { sha: "c0" } });
      if (path === "/git/commits/c0") return json({ tree: { sha: "t0" } });
      if (path === "/git/trees/t0") return json({ tree: [] });
      if (path === "/git/trees") return json({ sha: "t1" });
      if (path === "/git/commits") return json({ sha: "c1" });
      if (path === "/git/refs") return json({});
      if (path === "/pulls") return json({ number: 7, html_url: "https://x/7" });
      throw new Error(`beklenmeyen istek: ${method} ${path}`);
    });
  });

  afterEach(() => vi.unstubAllGlobals());

  it("ana dala dokunmadan yeni dalda PR açar", async () => {
    expect(await run()).toEqual({ status: "created", url: "https://x/7", number: 7 });

    const [tree, commit, ref, pull] = writes();
    expect(tree.body?.base_tree).toBe("t0");
    expect(tree.body?.tree).toContainEqual({
      path: SKILL_PATHS[0],
      content: SKILL_FILE,
      mode: "100644",
      type: "blob",
    });
    expect(commit.body?.parents).toEqual(["c0"]);
    expect(ref.body?.ref).toMatch(/^refs\/heads\/dolphin\/setup-/);
    expect(pull.body?.base).toBe("main");
    expect(ref.body?.ref).toBe(`refs/heads/${pull.body?.head}`);
  });

  it("açık kurulum PR'ı varsa onu döner", async () => {
    overrides["GET /pulls?state=open&per_page=100"] = () =>
      json([
        { number: 1, html_url: "fork", head: { ref: "dolphin/setup-a", repo: null } },
        {
          number: 3,
          html_url: "https://x/3",
          head: { ref: "dolphin/setup-b", repo: { full_name: "tester/repo" } },
        },
      ]);

    expect(await run()).toEqual({ status: "alreadyOpen", url: "https://x/3", number: 3 });
    expect(writes()).toEqual([]);
  });

  it("yetki yoksa veya depo boşsa hiçbir şey yazmaz", async () => {
    repo.permissions = { push: false };
    expect(await run()).toEqual({ status: "noPermission" });

    repo.permissions = { push: true };
    overrides["GET /git/ref/heads/main"] = () => json({}, 409);
    expect(await run()).toEqual({ status: "emptyRepo" });
    expect(writes()).toEqual([]);
  });

  it("PR açılamazsa açtığı dalı siler ve hatayı iletir", async () => {
    overrides["POST /pulls"] = () => json({}, 403);

    await expect(run()).rejects.toMatchObject({ status: 403 });
    expect(writes().at(-1)?.method).toBe("DELETE");
    expect(writes().at(-1)?.path).toMatch(/^\/git\/refs\/heads\/dolphin\/setup-/);
  });
});
