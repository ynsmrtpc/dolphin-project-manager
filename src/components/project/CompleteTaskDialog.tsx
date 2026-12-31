"use client";

import { useRef, useState, useTransition } from "react";
import { X } from "lucide-react";

import { completeProjectTask } from "@/lib/actions";
import type { DolphinTask } from "@/lib/dolphin/format";
import { useT } from "@/lib/i18n/client";

/** Tamamlama onayi: `ask` pencereyi acar, onaylaninca depoya commit atilir. */
export function useCompleteTask({
  repoId,
  repoFullName,
  branch,
}: {
  repoId: number;
  repoFullName: string;
  branch: string;
}) {
  const t = useT();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [task, setTask] = useState<DolphinTask | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function ask(next: DolphinTask) {
    setTask(next);
    setError(null);
    setDone(null);
    dialogRef.current?.showModal();
  }

  function submit() {
    if (!task) return;
    startTransition(async () => {
      const result = await completeProjectTask(repoId, task.id);
      if (result.ok) {
        setDone(result.message);
        dialogRef.current?.close();
      } else {
        setError(result.message);
      }
    });
  }

  const dialog = (
    <>
      <p role="status" className={done ? "text-[12.5px] text-success" : "sr-only"}>
        {done}
      </p>

      <dialog
        ref={dialogRef}
        className="modal text-left"
        aria-labelledby="complete-task-title"
      >
        <div className="modal-box max-w-md overflow-hidden border border-base-300 bg-base-100 p-0">
          <header className="flex items-start justify-between gap-3 border-b border-base-300 px-5 py-4">
            <div className="min-w-0">
              <h2 id="complete-task-title" className="text-[15px] font-semibold">
                {t("dolphin.complete.title")}
              </h2>
              <p className="mt-1 break-words font-mono text-[11.5px] text-base-content/50">
                {repoFullName}
              </p>
            </div>
            <form method="dialog">
              <button
                className="btn btn-ghost btn-xs btn-square text-base-content/45"
                aria-label={t("common.close")}
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </form>
          </header>

          <div className="flex flex-col gap-3 px-5 py-4 text-[13px] leading-relaxed">
            <p className="break-words font-medium">{task?.title}</p>
            <p>{t("dolphin.complete.intro")}</p>
            <p className="text-[12px] text-base-content/60">
              {t("dolphin.complete.commitNote", { branch })}{" "}
              {t("dolphin.complete.pullNote")}
            </p>
            {error ? (
              <p role="alert" className="text-[12.5px] text-error">
                {error}
              </p>
            ) : null}
          </div>

          <footer className="flex items-center justify-end gap-1 border-t border-base-300 px-5 py-3">
            <form method="dialog">
              <button className="btn btn-ghost btn-sm font-normal text-base-content/60">
                {t("common.cancel")}
              </button>
            </form>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={pending}
              onClick={submit}
            >
              {pending ? (
                <span className="loading loading-spinner loading-xs" aria-hidden="true" />
              ) : null}
              {t("dolphin.complete.submit")}
            </button>
          </footer>
        </div>

        <form method="dialog" className="modal-backdrop">
          <button aria-label={t("common.close")}>{t("common.close")}</button>
        </form>
      </dialog>
    </>
  );

  return { ask, dialog };
}
