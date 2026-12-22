import { db, type RepoRow } from "@/lib/db";
import {
  DOLPHIN_FILE,
  parseDolphinFile,
  type DolphinDocument,
  type DolphinIssue,
} from "@/lib/dolphin/format";
import { env } from "@/lib/env";
import { fetchFile, fetchRepo } from "@/lib/github";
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
    save(repo.id, null, []);
    return;
  }

  const result = parseDolphinFile(source);
  if (result.ok) {
    save(repo.id, JSON.stringify(result.document), []);
  } else {
    save(repo.id, undefined, result.issues);
  }
}

/** `data` undefined ise son gecerli icerige dokunulmaz. */
function save(repoId: number, data: string | null | undefined, issues: DolphinIssue[]) {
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
