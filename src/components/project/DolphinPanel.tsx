"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CircleAlert,
  CircleCheck,
  CircleDashed,
  CircleDot,
  RefreshCw,
} from "lucide-react";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { InstallDolphinDialog } from "@/components/project/InstallDolphinDialog";
import { refreshDolphin } from "@/lib/actions";
import {
  isBlank,
  taskProgress,
  type DolphinDocument,
  type DolphinTask,
  type TaskStatus,
} from "@/lib/dolphin/format";
import type { DolphinState } from "@/lib/dolphin/sync";
import { formatRelative } from "@/lib/format";
import { useLocale, useT } from "@/lib/i18n/client";

/** Once suren isler, en sonda bitenler. */
const STATUS_ORDER: TaskStatus[] = ["in_progress", "blocked", "todo", "done"];

const STATUS_ICON = {
  in_progress: { icon: CircleDot, className: "text-accent" },
  blocked: { icon: CircleAlert, className: "text-warning" },
  todo: { icon: CircleDashed, className: "text-base-content/40" },
  done: { icon: CircleCheck, className: "text-success" },
} as const;

export function DolphinPanel({
  repoId,
  repoFullName,
  repoIsPrivate,
  state,
  warning,
}: {
  repoId: number;
  repoFullName: string;
  repoIsPrivate: boolean;
  state: DolphinState;
  warning: string | null;
}) {
  const router = useRouter();
  const t = useT();
  const locale = useLocale();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const { document, issues, syncedAt } = state;
  const notice = error ?? warning;
  // Dosya hic okunamadiysa "kurulu degil" demek yanlis olur.
  const missing = !document && issues.length === 0 && syncedAt !== null;

  function refresh() {
    startTransition(async () => {
      const result = await refreshDolphin(repoId);
      setError(result.ok ? null : result.message);
      router.refresh();
    });
  }

  return (
    <div className="flex max-w-3xl flex-col gap-5">
      <div className="flex flex-wrap items-center justify-end gap-3 text-[11.5px] text-base-content/50">
        {document?.updatedAt ? (
          <span>
            {t("dolphin.fileUpdatedAt", {
              time: formatRelative(document.updatedAt, locale),
            })}
          </span>
        ) : null}
        {syncedAt ? (
          <span>{t("dolphin.syncedAt", { time: formatRelative(syncedAt, locale) })}</span>
        ) : null}
        <button
          type="button"
          className="btn btn-ghost btn-xs font-normal text-base-content/60"
          onClick={refresh}
          disabled={pending}
          title={t("dolphin.refreshTitle")}
        >
          <RefreshCw
            className={`size-3.5 ${pending ? "animate-spin" : ""}`}
            aria-hidden="true"
          />
          {t("common.refresh")}
        </button>
      </div>

      {notice ? (
        <p role="status" className="text-[12.5px] text-warning">
          {notice}
        </p>
      ) : null}

      {issues.length > 0 ? (
        <div className="rounded-box border border-warning/30 bg-warning/[0.07] px-4 py-3">
          <p className="flex items-center gap-1.5 text-[13px] font-medium text-warning">
            <AlertTriangle className="size-3.5" aria-hidden="true" />
            {t("dolphin.invalidTitle")}
          </p>
          <p className="mt-1.5 text-[12.5px] text-base-content/70">
            {document ? t("dolphin.invalidKept") : t("dolphin.invalidNone")}
          </p>
          <ul className="mt-2 flex flex-col gap-1 text-[12px] text-base-content/70">
            {issues.map((issue, index) => (
              <li key={index} className="break-words">
                <span className="font-mono">{issue.path}</span>
                {" · "}
                {t(`dolphin.issue.${issue.code}`)}
                {issue.detail ? `: ${issue.detail}` : ""}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {missing ? (
        <div className="flex flex-col items-center gap-3 rounded-box border border-dashed border-base-300 px-4 py-12 text-center">
          <h2 className="text-[14px] font-medium">{t("dolphin.missingTitle")}</h2>
          <p className="max-w-md text-[13px] leading-relaxed text-base-content/55">
            {t("dolphin.missingBody")}
          </p>
          <InstallDolphinDialog
            repoId={repoId}
            repoFullName={repoFullName}
            repoIsPrivate={repoIsPrivate}
          />
        </div>
      ) : null}

      {document && isBlank(document) ? (
        <div className="flex flex-col items-center gap-3 rounded-box border border-dashed border-base-300 px-4 py-12 text-center">
          <h2 className="text-[14px] font-medium">{t("dolphin.blankTitle")}</h2>
          <p className="text-[13px] text-base-content/55">{t("dolphin.blankBody")}</p>
          <code className="select-all rounded-field bg-base-content/[0.06] px-3 py-2 text-[12.5px]">
            {t("dolphin.blankPrompt")}
          </code>
        </div>
      ) : null}

      {document && !isBlank(document) ? <Status document={document} /> : null}
    </div>
  );
}

function Status({ document }: { document: DolphinDocument }) {
  const t = useT();
  const locale = useLocale();
  const progress = taskProgress(document.tasks);
  const milestoneTitles = new Map(
    document.milestones.map((item) => [item.id, item.title]),
  );

  return (
    <>
      <section className="flex flex-col gap-3 rounded-box border border-base-300 bg-base-100 p-4 text-[13px]">
        <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1.5">
          <p className="font-medium">{t(`dolphin.projectStatus.${document.status}`)}</p>
          {document.phase ? <Fact label={t("dolphin.phase")} value={document.phase} /> : null}
          {document.focus ? <Fact label={t("dolphin.focus")} value={document.focus} /> : null}
        </div>

        {progress.total > 0 ? (
          <div>
            <div className="mb-1.5 flex justify-between text-[12px] text-base-content/60">
              <span>{t("dolphin.progress", progress)}</span>
              <span className="tabular">
                {new Intl.NumberFormat(locale, { style: "percent" }).format(
                  progress.percent / 100,
                )}
              </span>
            </div>
            <progress
              className="progress progress-accent h-1.5 w-full"
              value={progress.done}
              max={progress.total}
              aria-label={t("dolphin.progressAria")}
            />
          </div>
        ) : (
          <p className="text-base-content/50">{t("dolphin.noTasks")}</p>
        )}

        {document.summary ? (
          <div className="markdown border-t border-base-300 pt-3">
            <Markdown remarkPlugins={[remarkGfm]}>{document.summary}</Markdown>
          </div>
        ) : null}
      </section>

      {document.milestones.length > 0 ? (
        <Group title={t("dolphin.milestones")} count={document.milestones.length}>
          {document.milestones.map((item) => (
            <Row
              key={item.id}
              status={item.status}
              title={item.title}
              meta={item.due ? t("dolphin.due", { date: item.due }) : null}
            />
          ))}
        </Group>
      ) : null}

      {STATUS_ORDER.map((status) => {
        const tasks = document.tasks.filter((task) => task.status === status);
        if (tasks.length === 0) return null;

        return (
          <Group key={status} title={t(`dolphin.taskStatus.${status}`)} count={tasks.length}>
            {tasks.map((task) => (
              <TaskRow
                key={task.id}
                task={task}
                milestone={task.milestone ? milestoneTitles.get(task.milestone) : undefined}
              />
            ))}
          </Group>
        );
      })}

      {document.risks.length > 0 ? (
        <Group title={t("dolphin.risks")} count={document.risks.length}>
          {document.risks.map((item) => (
            <Row
              key={item.id}
              title={item.title}
              meta={item.severity === "high" ? t("dolphin.highSeverity") : null}
              detail={
                item.mitigation ? t("dolphin.mitigation", { text: item.mitigation }) : null
              }
            />
          ))}
        </Group>
      ) : null}

      {document.decisions.length > 0 ? (
        <Group title={t("dolphin.decisions")} count={document.decisions.length}>
          {document.decisions.map((item) => (
            <Row key={item.id} title={item.title} meta={item.date} detail={item.reason} />
          ))}
        </Group>
      ) : null}

      {document.notes.length > 0 ? (
        <Group title={t("dolphin.notes")} count={document.notes.length}>
          {document.notes.map((item) => (
            <Row key={item.id} title={item.title} detail={item.content} />
          ))}
        </Group>
      ) : null}
    </>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex gap-1.5">
      <span className="text-base-content/50">{label}</span>
      <span>{value}</span>
    </div>
  );
}

function Group({
  title,
  count,
  children,
}: {
  title: string;
  count: number;
  children: React.ReactNode;
}) {
  return (
    <section>
      <h2 className="mb-2 flex items-center gap-2 text-[12.5px] font-medium text-base-content/60">
        {title}
        <span className="tabular text-base-content/40">{count}</span>
      </h2>
      <ul className="divide-y divide-base-300 rounded-box border border-base-300 bg-base-100">
        {children}
      </ul>
    </section>
  );
}

function TaskRow({ task, milestone }: { task: DolphinTask; milestone?: string }) {
  const t = useT();
  const meta = [
    task.priority === "high" && task.status !== "done" ? t("dolphin.highPriority") : null,
    milestone,
  ].filter(Boolean);

  return (
    <Row
      status={task.status}
      title={task.title}
      meta={meta.join(" · ") || null}
      warning={
        task.status === "blocked" && task.blockedBy
          ? t("dolphin.blockedBy", { reason: task.blockedBy })
          : null
      }
      detail={task.note}
    />
  );
}

function Row({
  status,
  title,
  meta,
  warning,
  detail,
}: {
  status?: TaskStatus;
  title: string;
  meta?: string | null;
  warning?: string | null;
  detail?: string | null;
}) {
  const mark = status ? STATUS_ICON[status] : null;

  return (
    <li className="flex items-start gap-2.5 px-4 py-2.5 text-[13px]">
      {mark ? (
        <mark.icon
          className={`mt-0.5 size-3.5 shrink-0 ${mark.className}`}
          aria-hidden="true"
        />
      ) : null}
      <div className="min-w-0 flex-1 break-words">
        <p>{title}</p>
        {warning ? <p className="mt-0.5 text-[12px] text-warning">{warning}</p> : null}
        {detail ? (
          <p className="mt-0.5 whitespace-pre-line text-[12px] text-base-content/55">
            {detail}
          </p>
        ) : null}
      </div>
      {meta ? (
        <span className="max-w-[40%] shrink-0 text-right text-[11.5px] text-base-content/50">
          {meta}
        </span>
      ) : null}
    </li>
  );
}
