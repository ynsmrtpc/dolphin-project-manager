"use client";

import Link from "next/link";
import { ChevronDown } from "lucide-react";

import { useCompleteTask } from "@/components/project/CompleteTaskDialog";
import { DolphinRefresh } from "@/components/project/DolphinRefresh";
import { TaskList } from "@/components/project/DolphinRow";
import { STATUS_ORDER, sortTasks } from "@/lib/dolphin/format";
import type { DolphinState } from "@/lib/dolphin/sync";
import { useT } from "@/lib/i18n/client";

/** `.dolphin.yml` dosyasindaki gorevler. Dosyayi agent yazar; buradan yalnizca tamamlanabilir. */
export function DolphinTasks({
  repoId,
  repoFullName,
  branch,
  state,
  warning,
}: {
  repoId: number;
  repoFullName: string;
  branch: string;
  state: DolphinState;
  warning: string | null;
}) {
  const t = useT();
  const { ask, dialog } = useCompleteTask({ repoId, repoFullName, branch });
  const { document, issues, syncedAt } = state;
  const tasks = sortTasks(document?.tasks ?? []);
  const milestones = new Map(document?.milestones.map((item) => [item.id, item.title]));
  const unreadable = issues.length > 0 || (!document && syncedAt === null);

  return (
    <section className="flex min-w-0 flex-col gap-4">
      <div className="flex min-h-6 flex-wrap items-center gap-x-3 gap-y-1">
        <h2 className="text-[13px] font-medium">{t("dolphin.tasksTitle")}</h2>
        <DolphinRefresh repoId={repoId} state={state} warning={warning} />
      </div>

      {unreadable && !warning ? (
        <p className="text-[12.5px] text-warning">{t("dolphin.tasksUnavailable")}</p>
      ) : null}

      {tasks.length === 0 ? (
        unreadable ? null : (
          <div className="flex flex-col items-center gap-3 rounded-box border border-dashed border-base-300 px-4 py-8 text-center text-[13px] text-base-content/55">
            <p>{document ? t("dolphin.noTasks") : t("dolphin.tasksMissing")}</p>
            <Link
              href={`/projects/${repoId}?tab=progress`}
              scroll={false}
              className="btn btn-xs font-normal"
            >
              {t("dolphin.openProgress")}
            </Link>
          </div>
        )
      ) : (
        <div className="divide-y divide-base-300 rounded-box border border-base-300 bg-base-100">
          {STATUS_ORDER.map((status) => {
            const group = tasks.filter((task) => task.status === status);
            if (group.length === 0) return null;

            return (
              <details key={status} open={status !== "done"} className="group">
                <summary className="flex list-none items-center gap-2 px-4 py-2.5 text-[12.5px] font-medium text-base-content/60 [&::-webkit-details-marker]:hidden">
                  {t(`dolphin.taskStatus.${status}`)}
                  <span className="tabular text-base-content/40">{group.length}</span>
                  <ChevronDown
                    className="ml-auto size-3.5 text-base-content/40 transition-transform group-open:rotate-180"
                    aria-hidden="true"
                  />
                </summary>
                <div className="border-t border-base-300">
                  <TaskList
                    tasks={group}
                    milestones={milestones}
                    onComplete={status === "done" || unreadable ? undefined : ask}
                  />
                </div>
              </details>
            );
          })}
        </div>
      )}

      {tasks.length > 0 ? (
        <p className="text-[11.5px] text-base-content/45">{t("dolphin.tasksHint")}</p>
      ) : null}

      {dialog}
    </section>
  );
}
