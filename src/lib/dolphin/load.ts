import { cache } from "react";

import type { RepoRow } from "@/lib/db";
import {
  isDolphinStale,
  readDolphin,
  syncDolphin,
  type DolphinState,
} from "@/lib/dolphin/sync";
import { githubErrorMessage } from "@/lib/github";
import { getT } from "@/lib/i18n/server";

/**
 * Onbellek bayatsa .dolphin.yml dosyasini okur, sonra kayitli durumu doner.
 * `cache`: ayni istekte sekme sayaci ve icerik tek GitHub istegini paylassin.
 */
export const loadDolphin = cache(
  async (
    token: string,
    repo: RepoRow,
  ): Promise<{ state: DolphinState; warning: string | null }> => {
    let warning: string | null = null;

    if (isDolphinStale(repo)) {
      try {
        await syncDolphin(token, repo);
      } catch (error) {
        const t = await getT();
        warning = githubErrorMessage(
          t,
          error,
          repo.dolphin_synced_at ? t("dolphin.staleWarning") : t("dolphin.loadError"),
        );
      }
    }

    return { state: readDolphin(repo.id), warning };
  },
);
