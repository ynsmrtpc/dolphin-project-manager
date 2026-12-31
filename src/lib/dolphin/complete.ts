import type { RepoRow } from "@/lib/db";
import { completeTask } from "@/lib/dolphin/edit";
import { DOLPHIN_FILE } from "@/lib/dolphin/format";
import { saveDolphin } from "@/lib/dolphin/sync";
import { GithubError, fetchFileVersion, updateFile } from "@/lib/github";
import { nowIso } from "@/lib/time";

export type CompleteOutcome =
  | "completed"
  | "alreadyDone"
  | "notFound"
  | "invalid"
  | "unsupported"
  | "conflict"
  | "protected";

const ATTEMPTS = 3;

/**
 * Gorevi depodaki `.dolphin.yml` dosyasinda tamamlandi yapar ve varsayilan dala
 * commit atar. Kayitli kopyayi degil dosyanin guncel halini degistirir; GitHub
 * arada baska biri yazdiysa 409 doner, o zaman yeni hali okuyup tekrar deneriz.
 */
export async function completeDolphinTask(
  token: string,
  repo: Pick<RepoRow, "id" | "full_name">,
  taskId: string,
  message: string,
): Promise<CompleteOutcome> {
  let rejectedSha: string | null = null;

  for (let attempt = 0; attempt < ATTEMPTS; attempt += 1) {
    const file = await fetchFileVersion(token, repo.full_name, DOLPHIN_FILE);
    if (!file) return "notFound";
    // Dosya degismedigi halde reddedildiyse sebep cakisma degil, dal kuralidir.
    if (file.sha === rejectedSha) return "protected";

    const now = nowIso();
    const result = completeTask(file.content, taskId, now);
    if (result.status === "alreadyDone") {
      saveDolphin(repo.id, JSON.stringify(result.document), []);
      return "alreadyDone";
    }
    if (result.status !== "changed") return result.status;

    try {
      await updateFile(token, repo.full_name, {
        path: DOLPHIN_FILE,
        content: result.source,
        sha: file.sha,
        message,
      });
    } catch (error) {
      if (!(error instanceof GithubError) || error.status !== 409) throw error;
      rejectedSha = file.sha;
      continue;
    }

    saveDolphin(repo.id, JSON.stringify(result.document), []);
    return "completed";
  }

  return "conflict";
}
