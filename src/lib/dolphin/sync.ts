import { db, type RepoRow, type UserRow } from "@/lib/db";
import {
  DOLPHIN_FILE,
  parseDolphinFile,
  type DolphinDocument,
  type DolphinIssue,
} from "@/lib/dolphin/format";
import { env } from "@/lib/env";
import { GithubError, fetchFile, fetchRepo } from "@/lib/github";
import { nowIso } from "@/lib/time";

export type DolphinState = {
  /** Son gecerli icerik; dosya sonradan bozulsa bile korunur. */
  document: DolphinDocument | null;
  /** Depodaki guncel dosyanin hatalari; bossa dosya gecerli ya da yok. */
  issues: DolphinIssue[];
  syncedAt: string | null;
};

export function isDolphinStale(repo: RepoRow) {
  if (!repo.dolphin_synced_at) return true;
  const age = Date.now() - new Date(repo.dolphin_synced_at).getTime();
  return !Number.isFinite(age) || age > env.dolphinSyncTtlMinutes * 60 * 1000;
}

/** Dosyayi varsayilan daldan okuyup sonucu saklar. */
export async function syncDolphin(token: string, repo: RepoRow) {
  const source = await fetchFile(token, repo.full_name, DOLPHIN_FILE);

  if (source === null) {
    // GitHub erisim kalkinca da 404 doner. Depo gorunmuyorsa burasi firlatir ve veri korunur.
    if (repo.dolphin_data) await fetchRepo(token, repo.full_name);
    saveDolphin(repo.id, null, []);
    return;
  }

  const result = parseDolphinFile(source);
  if (result.ok) {
    saveDolphin(repo.id, JSON.stringify(result.document), []);
  } else {
    saveDolphin(repo.id, undefined, result.issues);
  }
}

/** Panoda ayni anda acik kalacak en fazla GitHub istegi. */
const BOARD_CONCURRENCY = 5;

/**
 * Panoda durum dosyasi yeniden okunmasi gereken depolar. Dosya yalnizca push ile
 * degisir. `pushed_at` seyrek tazelendigi icin Dolphin kurulu depolar ayrica sureyle
 * yoklanir; kurulu olmayanlara yeni push gorulmedikce istek atilmaz.
 */
export function staleBoardRepos(userId: number): RepoRow[] {
  const repos = db
    .prepare(
      `SELECT * FROM repos
        WHERE user_id = ? AND is_archived = 0 AND missing_since IS NULL
        ORDER BY pushed_at DESC NULLS LAST`,
    )
    .all(userId) as RepoRow[];

  return repos.filter((repo) => {
    if (!repo.dolphin_synced_at) return true;
    const pushed =
      repo.pushed_at !== null &&
      Date.parse(repo.pushed_at) > Date.parse(repo.dolphin_synced_at);
    const installed = Boolean(repo.dolphin_data || repo.dolphin_errors);
    return pushed || (installed && isDolphinStale(repo));
  });
}

/** Panodaki eskimis durumlari tazeler; tek bir deponun hatasi digerlerini durdurmaz. */
export async function syncDolphinBoard(user: Pick<UserRow, "id" | "access_token">) {
  const queue = staleBoardRepos(user.id);

  async function work() {
    for (let repo = queue.shift(); repo; repo = queue.shift()) {
      try {
        await syncDolphin(user.access_token, repo);
      } catch (error) {
        // Kota bittiyse ya da oturum gecersizse kalan istekler de basarisiz olur.
        if (error instanceof GithubError && (error.rateLimited || error.status === 401)) {
          queue.length = 0;
        }
      }
    }
  }

  await Promise.all(Array.from({ length: BOARD_CONCURRENCY }, work));
}

/** `data` undefined ise son gecerli icerige dokunulmaz. */
export function saveDolphin(repoId: number, data: string | null | undefined, issues: DolphinIssue[]) {
  const errors = issues.length > 0 ? JSON.stringify(issues) : null;

  if (data === undefined) {
    db.prepare(
      `UPDATE repos SET dolphin_errors = ?, dolphin_synced_at = ? WHERE id = ?`,
    ).run(errors, nowIso(), repoId);
    return;
  }

  db.prepare(
    `UPDATE repos
        SET dolphin_data = ?, dolphin_errors = ?, dolphin_synced_at = ?
      WHERE id = ?`,
  ).run(data, errors, nowIso(), repoId);
}

export function readDolphin(repoId: number): DolphinState {
  const row = db
    .prepare(
      `SELECT dolphin_data, dolphin_errors, dolphin_synced_at FROM repos WHERE id = ?`,
    )
    .get(repoId) as
    | Pick<RepoRow, "dolphin_data" | "dolphin_errors" | "dolphin_synced_at">
    | undefined;

  return {
    document: row?.dolphin_data ? JSON.parse(row.dolphin_data) : null,
    issues: row?.dolphin_errors ? JSON.parse(row.dolphin_errors) : [],
    syncedAt: row?.dolphin_synced_at ?? null,
  };
}
