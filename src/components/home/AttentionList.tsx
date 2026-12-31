"use client";

import { useState } from "react";
import Link from "next/link";
import {
  CalendarClock,
  CircleAlert,
  CircleDot,
  Flag,
  History,
  TriangleAlert,
} from "lucide-react";

import type { AttentionItem, AttentionKind } from "@/lib/attention";
import { formatRelative } from "@/lib/format";
import { useLocale, useT } from "@/lib/i18n/client";

const VISIBLE = 6;

const MARKS: Record<
  AttentionKind,
  { icon: typeof Flag; className: string; tab: "progress" | "todos" }
> = {
  invalid: { icon: TriangleAlert, className: "text-warning", tab: "progress" },
  overdue: { icon: CalendarClock, className: "text-warning", tab: "progress" },
  blocked: { icon: CircleAlert, className: "text-warning", tab: "todos" },
  dueSoon: { icon: CalendarClock, className: "text-base-content/45", tab: "progress" },
  stale: { icon: History, className: "text-base-content/45", tab: "progress" },
  inProgress: { icon: CircleDot, className: "text-accent", tab: "todos" },
  highPriority: { icon: Flag, className: "text-base-content/45", tab: "todos" },
};

/** Butun projelerden toplanan, bakilmasi gereken isler. Is yoksa hic gorunmez. */
export function AttentionList({ items }: { items: AttentionItem[] }) {
  const t = useT();
  const [expanded, setExpanded] = useState(false);
  if (items.length === 0) return null;

  const visible = expanded ? items : items.slice(0, VISIBLE);
  const hidden = items.length - visible.length;

  return (
    <section
      aria-labelledby="attention-title"
      className="rounded-box border border-base-300 bg-base-100"
    >
      <h2
        id="attention-title"
        className="flex items-center gap-2 border-b border-base-300 px-4 py-2.5 text-[13px] font-medium"
      >
        {t("attention.title")}
        <span className="tabular font-normal text-base-content/40">{items.length}</span>
      </h2>

      <ul className="divide-y divide-base-300">
        {visible.map((item) => (
          <Item key={item.key} item={item} />
        ))}
      </ul>

      {hidden > 0 ? (
        <div className="border-t border-base-300">
          <button
            type="button"
            className="btn btn-ghost btn-sm w-full font-normal text-base-content/60"
            onClick={() => setExpanded(true)}
          >
            {t("attention.showMore", { count: hidden })}
          </button>
        </div>
      ) : null}
    </section>
  );
}

function Item({ item }: { item: AttentionItem }) {
  const t = useT();
  const locale = useLocale();
  const mark = MARKS[item.kind];

  const title =
    item.title ??
    t(item.kind === "invalid" ? "attention.invalidTitle" : "attention.staleTitle");

  let detail: string | null = null;
  if (item.detail) {
    if (item.kind === "blocked") detail = t("dolphin.blockedBy", { reason: item.detail });
    else if (item.kind === "stale") {
      detail = t("attention.staleDetail", { time: formatRelative(item.detail, locale) });
    } else detail = t("dolphin.due", { date: item.detail });
  }

  return (
    <li>
      <Link
        href={`/projects/${item.repoId}?tab=${mark.tab}`}
        className="flex items-start gap-2.5 px-4 py-2.5 text-[13px] transition-colors hover:bg-base-content/[0.025]"
      >
        <mark.icon
          className={`mt-0.5 size-3.5 shrink-0 ${mark.className}`}
          aria-hidden="true"
        />
        <span className="min-w-0 flex-1 break-words">
          {title}
          {detail ? (
            <span className="mt-0.5 block text-[12px] text-base-content/55">{detail}</span>
          ) : null}
        </span>
        <span className="flex max-w-[45%] shrink-0 flex-col items-end text-right text-[11.5px] text-base-content/50 sm:flex-row sm:gap-3">
          <span>{t(`attention.kind.${item.kind}`)}</span>
          <span className="max-w-full truncate font-medium text-base-content/70 sm:w-36">
            {item.repoName}
          </span>
        </span>
      </Link>
    </li>
  );
}
