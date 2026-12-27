import { DOLPHIN_FILE } from "@/lib/dolphin/format";
import {
  SKILL_FILE,
  SKILL_PATHS,
  STARTER_FILE,
  importsAgentsFile,
  withAgentsBlock,
} from "@/lib/dolphin/templates";

export type RepoFiles = {
  /** Yol -> icerik; dosya yoksa null. */
  files: Record<string, string | null>;
  /** Kok dizindeki sembolik baglantilar. */
  symlinks: Set<string>;
};

/** Plan icin icerigi okunmasi gereken dosyalar. */
export const READ_PATHS = [DOLPHIN_FILE, "AGENTS.md", "CLAUDE.md", ...SKILL_PATHS];

/**
 * Hangi dosyalarin yazilacagini hesaplar; degismeyecek olani listeye koymaz.
 * Hem uygulamadaki kurulum butonu hem `npx dolphinpm init` bunu kullanir.
 */
export function planInstall({ files, symlinks }: RepoFiles) {
  const wanted: Record<string, string> = {};

  // Doldurulmus bir durum dosyasinin ustune asla yazma.
  if (files[DOLPHIN_FILE] === null) wanted[DOLPHIN_FILE] = STARTER_FILE;
  for (const path of SKILL_PATHS) wanted[path] = SKILL_FILE;

  /**
   * Bu iki dosya siklikla birbirine sembolik baglidir. Baglantiya yazmak onu
   * normal dosyaya cevirirdi; blok zaten hedef dosyaya ekleniyor.
   */
  if (!symlinks.has("AGENTS.md")) {
    wanted["AGENTS.md"] = withAgentsBlock(files["AGENTS.md"]);
  }
  if (!symlinks.has("CLAUDE.md")) {
    const claude = files["CLAUDE.md"];
    if (claude === null) wanted["CLAUDE.md"] = "@AGENTS.md\n";
    else if (symlinks.has("AGENTS.md") || !importsAgentsFile(claude)) {
      wanted["CLAUDE.md"] = withAgentsBlock(claude);
    }
  }

  return Object.entries(wanted)
    .filter(([path, content]) => files[path] !== content)
    .map(([path, content]) => ({ path, content }));
}
