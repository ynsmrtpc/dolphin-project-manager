import { DolphinPanel } from "@/components/project/DolphinPanel";
import { DolphinTasks } from "@/components/project/DolphinTasks";
import { SummaryPanel } from "@/components/project/SummaryPanel";
import type { RepoRow } from "@/lib/db";
import { loadDolphin } from "@/lib/dolphin/load";

type Props = { token: string; repo: RepoRow };

/** Gidisat sekmesi: durum dosyasi ve proje ozeti. */
export async function DolphinSection({ token, repo }: Props) {
  const { state, warning } = await loadDolphin(token, repo);

  return (
    <div className="flex flex-col gap-5">
      <DolphinPanel
        repoId={repo.id}
        repoFullName={repo.full_name}
        repoIsPrivate={Boolean(repo.is_private)}
        state={state}
        warning={warning}
      />
      <SummaryPanel
        repoId={repo.id}
        summary={repo.summary}
        source={repo.summary_source}
        updatedAt={repo.summary_updated_at}
        fileSummary={state.document?.summary ?? null}
      />
    </div>
  );
}

/** Gorevler sekmesinin durum dosyasindan gelen kismi. */
export async function DolphinTasksSection({ token, repo }: Props) {
  const { state, warning } = await loadDolphin(token, repo);
  return (
    <DolphinTasks
      repoId={repo.id}
      repoFullName={repo.full_name}
      branch={repo.default_branch}
      state={state}
      warning={warning}
    />
  );
}

/** Sekme sayaci: dosyadaki acik gorevler + kullanicinin kendi acik gorevleri. */
export async function OpenTaskCount({ token, repo, own }: Props & { own: number }) {
  const { state } = await loadDolphin(token, repo);
  const open = state.document?.tasks.filter((task) => task.status !== "done").length ?? 0;
  return <TabCount value={own + open} />;
}

export function TabCount({ value }: { value: number }) {
  if (value === 0) return null;
  return (
    <span className="tabular rounded-selector bg-base-content/[0.08] px-1.5 text-[11px] text-base-content/60">
      {value}
    </span>
  );
}
