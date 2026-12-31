"use client";

import { useState } from "react";
import { Check, CircleAlert, CircleCheck, CircleDashed, CircleDot } from "lucide-react";

import type { DolphinTask, TaskStatus } from "@/lib/dolphin/format";
import { useT } from "@/lib/i18n/client";

export const STATUS_ICON = {
  in_progress: { icon: CircleDot, className: "text-accent" },
  blocked: { icon: CircleAlert, className: "text-warning" },
  todo: { icon: CircleDashed, className: "text-base-content/40" },
  done: { icon: CircleCheck, className: "text-success" },
} as const;

/** Uzun listeler sayfayi uzatmasin diye parca parca acilir. */
const PAGE_SIZE = 10;

export function TaskList({
  tasks,
  milestones,
  onComplete,
}: {
  tasks: DolphinTask[];
  milestones: Map<string, string>;
  /** Verilirse her satirda tamamlama dugmesi cikar. */
  onComplete?: (task: DolphinTask) => void;
}) {
  const t = useT();
  const [limit, setLimit] = useState(PAGE_SIZE);
  const hidden = tasks.length - limit;

  return (
    <ul className="divide-y divide-base-300">
      {tasks.slice(0, limit).map((task) => (
        <TaskRow
          key={task.id}
          task={task}
          milestone={task.milestone ? milestones.get(task.milestone) : undefined}
          detailed
          onComplete={onComplete}
        />
      ))}
      {hidden > 0 ? (
        <li>
          <button
            type="button"
            className="btn btn-ghost btn-sm w-full font-normal text-base-content/60"
            onClick={() => setLimit((value) => value + PAGE_SIZE)}
          >
            {t("dolphin.showMore", { count: Math.min(hidden, PAGE_SIZE) })}
          </button>
        </li>
      ) : null}
    </ul>
  );
}

export function TaskRow({
  task,
  milestone,
  detailed = false,
  onComplete,
}: {
  task: DolphinTask;
  milestone?: string;
  /** Agent'in goreve yazdigi notu da gosterir. */
  detailed?: boolean;
  onComplete?: (task: DolphinTask) => void;
}) {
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
      detail={detailed ? task.note : null}
      action={
        onComplete ? (
          <button
            type="button"
            className="btn btn-ghost btn-xs btn-square -my-0.5 shrink-0 text-base-content/45 hover:text-success"
            aria-label={t("dolphin.complete.action", { title: task.title })}
            title={t("dolphin.complete.title")}
            onClick={() => onComplete(task)}
          >
            <Check className="size-3.5" aria-hidden="true" />
          </button>
        ) : null
      }
    />
  );
}

export function Row({
  status,
  title,
  meta,
  warning,
  detail,
  action,
}: {
  status?: TaskStatus;
  title: string;
  meta?: string | null;
  warning?: string | null;
  detail?: string | null;
  action?: React.ReactNode;
}) {
  const t = useT();
  const mark = status ? STATUS_ICON[status] : null;

  return (
    <li className="flex items-start gap-2.5 px-4 py-2.5 text-[13px]">
      {mark && status ? (
        <span className="mt-0.5 shrink-0" title={t(`dolphin.taskStatus.${status}`)}>
          <mark.icon className={`size-3.5 ${mark.className}`} aria-hidden="true" />
          <span className="sr-only">{t(`dolphin.taskStatus.${status}`)}</span>
        </span>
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
      {action}
    </li>
  );
}
