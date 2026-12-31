"use client";

import { useRef, useState } from "react";
import { Check, ChevronDown, Copy } from "lucide-react";

import { useT } from "@/lib/i18n/client";

/** Deponun HTTPS ve SSH clone adreslerini kopyalatan menu. */
export function CloneMenu({ fullName }: { fullName: string }) {
  const t = useT();

  // Dar ekranda menu dugmeye degil satirin basina hizalanir; yoksa sagdan tasar.
  return (
    <details className="dropdown sm:dropdown-end max-sm:static">
      <summary className="btn btn-sm font-normal">
        {t("project.clone")}
        <ChevronDown className="size-3.5" aria-hidden="true" />
      </summary>

      <div className="dropdown-content z-40 mt-2 flex w-96 max-w-[calc(100vw-2rem)] flex-col max-sm:left-0 gap-3 rounded-box border border-base-300 bg-base-100 p-3.5 shadow-lg">
        <CloneUrl
          label={t("project.cloneHttps")}
          url={`https://github.com/${fullName}.git`}
        />
        <CloneUrl label={t("project.cloneSsh")} url={`git@github.com:${fullName}.git`} />
      </div>
    </details>
  );
}

function CloneUrl({ label, url }: { label: string; url: string }) {
  const t = useT();
  const inputRef = useRef<HTMLInputElement>(null);
  const [result, setResult] = useState<"copied" | "failed" | null>(null);

  async function copy() {
    const copied = await copyText(url, inputRef.current);
    setResult(copied ? "copied" : "failed");
    if (copied) setTimeout(() => setResult(null), 2000);
  }

  return (
    <div>
      <label className="block text-[12px] text-base-content/55">
        {label}
        <span className="mt-1 flex gap-1.5">
          <input
            ref={inputRef}
            readOnly
            value={url}
            onFocus={(event) => event.target.select()}
            className="input input-sm min-w-0 flex-1 bg-base-100 font-mono text-[11.5px] text-base-content"
          />
          <button
            type="button"
            className="btn btn-sm btn-square"
            aria-label={`${t("project.copy")}: ${label}`}
            title={t("project.copy")}
            onClick={copy}
          >
            {result === "copied" ? (
              <Check className="size-3.5 text-success" aria-hidden="true" />
            ) : (
              <Copy className="size-3.5" aria-hidden="true" />
            )}
          </button>
        </span>
      </label>
      <p
        role="status"
        className={result === "failed" ? "mt-1 text-[11.5px] text-warning" : "sr-only"}
      >
        {result === "copied" ? t("project.copied") : null}
        {result === "failed" ? t("project.copyFailed") : null}
      </p>
    </div>
  );
}

/**
 * Pano API'si yalnizca HTTPS'te ve localhost'ta var. Uygulama yerel agda duz
 * HTTP ile acilmis olabilir; o durumda metni secip eski yontemle kopyaliyoruz.
 */
async function copyText(text: string, input: HTMLInputElement | null) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    input?.focus();
    input?.select();
    return document.execCommand("copy");
  }
}
