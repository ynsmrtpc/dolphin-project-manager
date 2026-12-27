import { existsSync, lstatSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { dirname, join, sep } from "node:path";

import { READ_PATHS, planInstall } from "@/lib/dolphin/plan";
import { SKILL_PATHS } from "@/lib/dolphin/templates";

export type InitResult = {
  root: string;
  created: string[];
  updated: string[];
  /** Deponun disina cikan bir baglantinin arkasinda kaldigi icin yazilmayanlar. */
  skipped: string[];
};

/** `.git` bir worktree veya submodule icinde klasor degil dosyadir; ikisi de olur. */
export function findRepoRoot(from: string): string | null {
  for (let dir = realpathSync(from); ; dir = dirname(dir)) {
    if (existsSync(join(dir, ".git"))) return dir;
    if (dir === dirname(dir)) return null;
  }
}

function stat(path: string) {
  return lstatSync(path, { throwIfNoEntry: false });
}

function read(root: string, path: string): string | null {
  const full = join(root, path);
  if (!existsSync(full)) return null;
  try {
    // UTF-8 olmayan bir dosyayi sessizce bozup geri yazmaktansa dur.
    const text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(
      readFileSync(full),
    );
    // Windows'ta git satir sonlarini cevirir; skill bu yuzden degismis sayilmasin.
    return SKILL_PATHS.includes(path) ? text.replaceAll("\r\n", "\n") : text;
  } catch (error) {
    throw new Error(`Could not read ${path}: ${(error as Error).message}`);
  }
}

/** Yolun var olan en derin parcasi, baglantilar cozuldugunde depoda mi kaliyor? */
function staysInside(root: string, path: string) {
  let current = join(root, path);
  while (!stat(current)) current = dirname(current);
  try {
    const real = realpathSync(current);
    return real === root || real.startsWith(root.endsWith(sep) ? root : root + sep);
  } catch {
    return false; // Hedefi olmayan baglanti.
  }
}

/** Dolphin dosyalarini calisma dizinine yazar; commit atmaz. */
export function init(cwd: string, { dryRun = false } = {}): InitResult | null {
  const root = findRepoRoot(cwd);
  if (!root) return null;

  const changes = planInstall({
    files: Object.fromEntries(READ_PATHS.map((path) => [path, read(root, path)])),
    symlinks: new Set(
      ["AGENTS.md", "CLAUDE.md"].filter((path) => stat(join(root, path))?.isSymbolicLink()),
    ),
  });

  const result: InitResult = { root, created: [], updated: [], skipped: [] };
  for (const { path, content } of changes) {
    if (!staysInside(root, path)) {
      result.skipped.push(path);
      continue;
    }
    const full = join(root, path);
    (existsSync(full) ? result.updated : result.created).push(path);
    if (dryRun) continue;
    mkdirSync(dirname(full), { recursive: true });
    writeFileSync(full, content);
  }
  return result;
}
