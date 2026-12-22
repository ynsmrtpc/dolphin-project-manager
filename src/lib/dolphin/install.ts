import { DOLPHIN_FILE } from "@/lib/dolphin/format";
import {
  SKILL_FILE,
  SKILL_PATHS,
  STARTER_FILE,
  importsAgentsFile,
  withAgentsBlock,
} from "@/lib/dolphin/templates";
import {
  createBranchWithFiles,
  createPull,
  deleteBranch,
  fetchBranchHead,
  fetchFile,
  fetchOpenPulls,
  fetchRepo,
  fetchRootEntries,
} from "@/lib/github";

const BRANCH_PREFIX = "dolphin/setup-";

export type InstallResult =
  | { status: "created" | "alreadyOpen"; url: string; number: number }
  | { status: "upToDate" | "noPermission" | "emptyRepo" };

type RepoFiles = {
  /** Yol -> icerik; dosya yoksa null. */
  files: Record<string, string | null>;
  /** Kok dizindeki sembolik baglantilar. */
  symlinks: Set<string>;
};

const READ_PATHS = [DOLPHIN_FILE, "AGENTS.md", "CLAUDE.md", ...SKILL_PATHS];

/** Hangi dosyalarin yazilacagini hesaplar; degismeyecek olani listeye koymaz. */
export function planInstall({ files, symlinks }: RepoFiles) {
  const wanted: Record<string, string> = {};

  // Doldurulmus bir durum dosyasinin ustune asla yazma.
  if (files[DOLPHIN_FILE] === null) wanted[DOLPHIN_FILE] = STARTER_FILE;
  for (const path of SKILL_PATHS) wanted[path] = SKILL_FILE;

  /**
   * Bu iki dosya siklikla birbirine sembolik baglidir. Baglantiya yazmak onu
   * normal dosyaya cevirirdi; blok zaten hedef dosyaya ekleniyor.
   */
  if (!symlinks.has("AGENTS.md")) {
    wanted["AGENTS.md"] = withAgentsBlock(files["AGENTS.md"]);
  }
  if (!symlinks.has("CLAUDE.md")) {
    const claude = files["CLAUDE.md"];
    if (claude === null) wanted["CLAUDE.md"] = "@AGENTS.md\n";
    else if (symlinks.has("AGENTS.md") || !importsAgentsFile(claude)) {
      wanted["CLAUDE.md"] = withAgentsBlock(claude);
    }
  }

  return Object.entries(wanted)
    .filter(([path, content]) => files[path] !== content)
    .map(([path, content]) => ({ path, content }));
}

/**
 * Dolphin dosyalarini yeni bir dala yazip pull request acar.
 * Varsayilan dala dogrudan yazmaz; birlestirme karari kullanicinindir.
 */
export async function installDolphin(
  token: string,
  fullName: string,
  text: { title: string; body: string },
): Promise<InstallResult> {
  const repo = await fetchRepo(token, fullName);
  if (repo.archived || !repo.permissions?.push) return { status: "noPermission" };

  const pulls = await fetchOpenPulls(token, repo.full_name);
  const open = pulls.find(
    (pull) =>
      pull.head.ref.startsWith(BRANCH_PREFIX) &&
      pull.head.repo?.full_name === repo.full_name,
  );
  if (open) return { status: "alreadyOpen", url: open.html_url, number: open.number };

  const head = await fetchBranchHead(token, repo.full_name, repo.default_branch);
  if (!head) return { status: "emptyRepo" };

  // Hepsi ayni commit'ten okunuyor; arada gelen bir push karisik bir PR uretmesin.
  const [entries, ...contents] = await Promise.all([
    fetchRootEntries(token, repo.full_name, head.treeSha),
    ...READ_PATHS.map((path) =>
      fetchFile(token, repo.full_name, `${path}?ref=${head.commitSha}`),
    ),
  ]);

  const changes = planInstall({
    files: Object.fromEntries(READ_PATHS.map((path, i) => [path, contents[i]])),
    symlinks: new Set(
      entries.filter((entry) => entry.mode === "120000").map((entry) => entry.path),
    ),
  });
  if (changes.length === 0) return { status: "upToDate" };

  const branch = `${BRANCH_PREFIX}${Date.now().toString(36)}`;
  await createBranchWithFiles(token, repo.full_name, {
    branch,
    head,
    message: text.title,
    files: changes,
  });

  try {
    const pull = await createPull(token, repo.full_name, {
      ...text,
      head: branch,
      base: repo.default_branch,
    });
    return { status: "created", url: pull.html_url, number: pull.number };
  } catch (error) {
    // PR acilamadiysa az once actigimiz dali ortada birakma.
    await deleteBranch(token, repo.full_name, branch).catch(() => {});
    throw error;
  }
}
