import { DolphinPanel } from "@/components/project/DolphinPanel";
import type { RepoRow } from "@/lib/db";
import { isDolphinStale, readDolphin, syncDolphin } from "@/lib/dolphin/sync";
import { githubErrorMessage } from "@/lib/github";
import { getT } from "@/lib/i18n/server";

/** Onbellek bayatsa .dolphin.yml dosyasini okur, sonra kayitli durumu gosterir. */
export async function DolphinSection({ token, repo }: { token: string; repo: RepoRow }) {
  const t = await getT();
  let warning: string | null = null;

  if (isDolphinStale(repo)) {
    try {
      await syncDolphin(token, repo);
    } catch (error) {
      warning = githubErrorMessage(
        t,
        error,
        repo.dolphin_synced_at ? t("dolphin.staleWarning") : t("dolphin.loadError"),
      );
    }
  }

  return (
    <DolphinPanel
      repoId={repo.id}
      repoFullName={repo.full_name}
      repoIsPrivate={Boolean(repo.is_private)}
      state={readDolphin(repo.id)}
      warning={warning}
    />
  );
}
