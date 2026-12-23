"use client";

import Link from "next/link";
import { AlertTriangle, ArrowRight, ChevronDown } from "lucide-react";

import { DolphinRefresh } from "@/components/project/DolphinRefresh";
import { Row, STATUS_ICON, TaskRow } from "@/components/project/DolphinRow";
import { InstallDolphinDialog } from "@/components/project/InstallDolphinDialog";
import {
  STATUS_ORDER,
  isBlank,
  sortTasks,
  taskProgress,
  type DolphinDocument,
  type DolphinMilestone,
} from "@/lib/dolphin/format";
import type { DolphinState } from "@/lib/dolphin/sync";
import { formatPercent } from "@/lib/format";
import { useLocale, useT } from "@/lib/i18n/client";

/** Gidisat sekmesinde one cikan acik gorev sayisi; tamami Gorevler sekmesinde. */
const NEXT_UP = 5;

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
  const t = useT();
  const { document, issues, syncedAt } = state;
  // Dosya hic okunamadiysa "kurulu degil" demek yanlis olur.
  const missing = !document && issues.length === 0 && syncedAt !== null;

  return (
    <div className="flex flex-col gap-4">
      <DolphinRefresh repoId={repoId} state={state} warning={warning} />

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
        <div className="flex flex-col items-center gap-3 rounded-box border border-dashed border-base-300 px-4 py-8 text-center">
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
        <div className="flex flex-col items-center gap-3 rounded-box border border-dashed border-base-300 px-4 py-8 text-center">
          <h2 className="text-[14px] font-medium">{t("dolphin.blankTitle")}</h2>
          <p className="text-[13px] text-base-content/55">{t("dolphin.blankBody")}</p>
          <code className="select-all rounded-field bg-base-content/[0.06] px-3 py-2 text-[12.5px]">
            {t("dolphin.blankPrompt")}
          </code>
        </div>
      ) : null}

      {document && !isBlank(document) ? (
        <Status repoId={repoId} document={document} />
      ) : null}
    </div>
  );
}

function Status({ repoId, document }: { repoId: number; document: DolphinDocument }) {
  const t = useT();
  const locale = useLocale();
  const progress = taskProgress(document.tasks);
  const open = sortTasks(document.tasks).filter((task) => task.status !== "done");
  const highRisks = document.risks.filter((item) => item.severity === "high").length;

  return (
    <>
      <section className="rounded-box border border-base-300 bg-base-100 p-4 text-[13px] sm:p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[12px] text-base-content/55">
              {t(`dolphin.projectStatus.${document.status}`)}
              {document.phase ? ` · ${document.phase}` : ""}
            </p>
            {document.focus ? (
              <p className="mt-1 break-words text-[15px] font-medium leading-snug">
                <span className="sr-only">{t("dolphin.focus")}: </span>
                {document.focus}
              </p>
            ) : null}
          </div>
          {progress.total > 0 ? (
            <p className="tabular shrink-0 text-[22px] font-semibold leading-none">
              {formatPercent(progress.percent, locale)}
            </p>
          ) : null}
        </div>

        {progress.total > 0 ? (
          <>
            <progress
              className="progress progress-accent mt-4 block h-1.5 w-full"
              value={progress.done}
              max={progress.total}
              aria-label={t("dolphin.progressAria")}
            />
            <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[12px] text-base-content/60">
              {[...STATUS_ORDER].reverse().map((status) => {
                const count = document.tasks.filter((task) => task.status === status).length;
                if (count === 0) return null;
                const mark = STATUS_ICON[status];
                return (
                  <li key={status} className="flex items-center gap-1.5">
                    <mark.icon className={`size-3.5 ${mark.className}`} aria-hidden="true" />
                    <span className="tabular font-medium text-base-content">{count}</span>
                    {t(`dolphin.taskStatus.${status}`)}
                  </li>
                );
              })}
            </ul>
          </>
        ) : (
          <p className="mt-3 text-base-content/50">{t("dolphin.noTasks")}</p>
        )}
      </section>

      <div className="grid items-start gap-4 lg:grid-cols-2">
        {document.tasks.length > 0 ? (
          <Card
            title={t("dolphin.nextUp")}
            action={
              <Link
                href={`/projects/${repoId}?tab=todos`}
                scroll={false}
                className="flex items-center gap-1 text-[12px] text-base-content/55 transition-colors hover:text-base-content"
              >
                {t("dolphin.allTasks")}
                <span className="tabular">{document.tasks.length}</span>
                <ArrowRight className="size-3" aria-hidden="true" />
              </Link>
            }
          >
            {open.length > 0 ? (
              <ul className="divide-y divide-base-300">
                {open.slice(0, NEXT_UP).map((task) => (
                  <TaskRow key={task.id} task={task} />
                ))}
              </ul>
            ) : (
              <p className="px-4 py-6 text-center text-[13px] text-base-content/50">
                {t("dolphin.allDone")}
              </p>
            )}
          </Card>
        ) : null}

        {document.milestones.length > 0 ? <Milestones document={document} /> : null}
      </div>

      {document.risks.length + document.decisions.length + document.notes.length > 0 ? (
        <div className="divide-y divide-base-300 rounded-box border border-base-300 bg-base-100">
          <Fold
            title={t("dolphin.risks")}
            count={document.risks.length}
            alert={highRisks > 0 ? t("dolphin.highCount", { count: highRisks }) : null}
          >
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
          </Fold>
          <Fold title={t("dolphin.decisions")} count={document.decisions.length}>
            {document.decisions.map((item) => (
              <Row key={item.id} title={item.title} meta={item.date} detail={item.reason} />
            ))}
          </Fold>
          <Fold title={t("dolphin.notes")} count={document.notes.length}>
            {document.notes.map((item) => (
              <Row key={item.id} title={item.title} detail={item.content} />
            ))}
          </Fold>
        </div>
      ) : null}
    </>
  );
}

/** Acik kilometre taslari ilerlemesiyle gorunur, bitenler tek satirda katlanir. */
function Milestones({ document }: { document: DolphinDocument }) {
  const t = useT();
  const open = document.milestones.filter((item) => item.status !== "done");
  const done = document.milestones.filter((item) => item.status === "done");

  const row = (item: DolphinMilestone) => {
    const progress = taskProgress(
      document.tasks.filter((task) => task.milestone === item.id),
    );
    const meta = [
      item.due && item.status !== "done" ? t("dolphin.due", { date: item.due }) : null,
      progress.total > 0 ? `${progress.done}/${progress.total}` : null,
    ].filter(Boolean);

    return (
      <Row
        key={item.id}
        status={item.status}
        title={item.title}
        meta={meta.join(" · ") || null}
      />
    );
  };

  return (
    <Card title={t("dolphin.milestones")}>
      {open.length > 0 ? (
        <ul className="divide-y divide-base-300">{open.map(row)}</ul>
      ) : null}
      {done.length > 0 ? (
        <div className={open.length > 0 ? "border-t border-base-300" : ""}>
          <Fold title={t("dolphin.doneMilestones", { count: done.length })}>
            {done.map(row)}
          </Fold>
        </div>
      ) : null}
    </Card>
  );
}

function Card({
  title,
  action,
  children,
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="min-w-0 rounded-box border border-base-300 bg-base-100">
      <header className="flex items-center justify-between gap-3 border-b border-base-300 px-4 py-2.5">
        <h2 className="text-[13px] font-medium">{title}</h2>
        {action}
      </header>
      {children}
    </section>
  );
}

/** Kapali baslayan liste; `count` 0 ise hic gorunmez. */
function Fold({
  title,
  count,
  alert,
  children,
}: {
  title: string;
  count?: number;
  alert?: string | null;
  children: React.ReactNode;
}) {
  if (count === 0) return null;

  return (
    <details className="group">
      <summary className="flex list-none items-center gap-2 px-4 py-2.5 text-[13px] text-base-content/70 [&::-webkit-details-marker]:hidden">
        {title}
        {count ? <span className="tabular text-base-content/40">{count}</span> : null}
        {alert ? <span className="text-[12px] text-warning">{alert}</span> : null}
        <ChevronDown
          className="ml-auto size-3.5 text-base-content/40 transition-transform group-open:rotate-180"
          aria-hidden="true"
        />
      </summary>
      <ul className="max-h-96 divide-y divide-base-300 overflow-y-auto border-t border-base-300">
        {children}
      </ul>
    </details>
  );
}
