"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";

import { refreshDolphin } from "@/lib/actions";
import type { DolphinState } from "@/lib/dolphin/sync";
import { formatRelative } from "@/lib/format";
import { useLocale, useT } from "@/lib/i18n/client";

/** Dosyanin ne kadar guncel oldugu ve elle yenileme dugmesi. */
export function DolphinRefresh({
  repoId,
  state,
  warning,
}: {
  repoId: number;
  state: DolphinState;
  warning: string | null;
}) {
  const router = useRouter();
  const t = useT();
  const locale = useLocale();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const notice = error ?? warning;

  function refresh() {
    startTransition(async () => {
      const result = await refreshDolphin(repoId);
      setError(result.ok ? null : result.message);
      router.refresh();
    });
  }

  return (
    <div className="ml-auto flex flex-wrap items-center justify-end gap-x-3 gap-y-1 text-[11.5px] text-base-content/50">
      {notice ? (
        <span role="status" className="text-warning">
          {notice}
        </span>
      ) : null}
      {state.document?.updatedAt ? (
        <span>
          {t("dolphin.fileUpdatedAt", {
            time: formatRelative(state.document.updatedAt, locale),
          })}
        </span>
      ) : null}
      <button
        type="button"
        className="btn btn-ghost btn-xs font-normal text-base-content/60"
        onClick={refresh}
        disabled={pending}
        title={
          state.syncedAt
            ? `${t("dolphin.refreshTitle")} · ${t("dolphin.syncedAt", {
                time: formatRelative(state.syncedAt, locale),
              })}`
            : t("dolphin.refreshTitle")
        }
      >
        <RefreshCw
          className={`size-3.5 ${pending ? "animate-spin" : ""}`}
          aria-hidden="true"
        />
        {t("common.refresh")}
      </button>
    </div>
  );
}
