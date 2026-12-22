"use client";

import { useRef, useState, useTransition } from "react";
import { ArrowUpRight, Globe, Lock, X } from "lucide-react";

import { installDolphinSkill } from "@/lib/actions";
import { useT } from "@/lib/i18n/client";

type Result = Awaited<ReturnType<typeof installDolphinSkill>>;

/** Kurulum dugmesi ve onay penceresi. Onaylaninca depoda pull request acilir. */
export function InstallDolphinDialog({
  repoId,
  repoFullName,
  repoIsPrivate,
}: {
  repoId: number;
  repoFullName: string;
  repoIsPrivate: boolean;
}) {
  const t = useT();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<Result | null>(null);

  const files = [
    { path: ".dolphin.yml", hint: t("dolphin.installFileStatus") },
    { path: "skills/dolphin/SKILL.md", hint: t("dolphin.installFileSkill") },
    { path: "AGENTS.md, CLAUDE.md", hint: t("dolphin.installFileAgents") },
  ];

  return (
    <>
      <button
        type="button"
        className="btn btn-primary btn-sm"
        onClick={() => {
          setResult(null);
          dialogRef.current?.showModal();
        }}
      >
        {t("dolphin.installButton")}
      </button>

      <dialog ref={dialogRef} className="modal text-left">
        <div className="modal-box max-w-lg overflow-hidden border border-base-300 bg-base-100 p-0">
          <header className="flex items-start justify-between gap-3 border-b border-base-300 px-5 py-4">
            <div>
              <h2 className="text-[15px] font-semibold">{t("dolphin.installTitle")}</h2>
              <p className="mt-1 flex items-center gap-1.5 font-mono text-[11.5px] text-base-content/50">
                {repoIsPrivate ? (
                  <Lock className="size-3" aria-hidden="true" />
                ) : (
                  <Globe className="size-3" aria-hidden="true" />
                )}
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

          {result?.ok ? (
            <div className="flex flex-col items-start gap-3 px-5 py-5 text-[13px]">
              <p role="status" className="font-medium">
                {result.message}
              </p>
              {result.url ? (
                <>
                  <p className="text-base-content/60">{t("dolphin.nextStep")}</p>
                  <a
                    href={result.url}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-primary btn-sm"
                  >
                    {t("dolphin.openPull")}
                    <ArrowUpRight className="size-3.5" aria-hidden="true" />
                  </a>
                </>
              ) : null}
            </div>
          ) : (
            <>
              <div className="flex flex-col gap-3 px-5 py-4 text-[13px] leading-relaxed">
                <p>{t("dolphin.installIntro")}</p>
                <ul className="flex flex-col gap-2">
                  {files.map((file) => (
                    <li key={file.path}>
                      <span className="font-mono text-[12px]">{file.path}</span>
                      <span className="block text-[12px] text-base-content/55">
                        {file.hint}
                      </span>
                    </li>
                  ))}
                </ul>
                <p className="text-[12px] text-base-content/60">
                  {repoIsPrivate
                    ? t("dolphin.installPrivate")
                    : t("dolphin.installPublic")}
                </p>
                {result ? (
                  <p role="alert" className="text-[12.5px] text-error">
                    {result.message}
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
                  onClick={() =>
                    startTransition(async () => {
                      setResult(await installDolphinSkill(repoId));
                    })
                  }
                >
                  {pending ? (
                    <span
                      className="loading loading-spinner loading-xs"
                      aria-hidden="true"
                    />
                  ) : null}
                  {t("dolphin.installSubmit")}
                </button>
              </footer>
            </>
          )}
        </div>

        <form method="dialog" className="modal-backdrop">
          <button aria-label={t("common.close")}>{t("common.close")}</button>
        </form>
      </dialog>
    </>
  );
}
