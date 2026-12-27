import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "../..");

/** `src/cli` kodunu, bagimliligi olmayan tek dosyalik `dist/main.js` yapar. */
const config = {
  root,
  publicDir: false,
  resolve: { alias: { "@": resolve(root, "src") } },
  build: {
    ssr: resolve(root, "src/cli/main.ts"),
    outDir: resolve(import.meta.dirname, "dist"),
    emptyOutDir: true,
    target: "node18",
    rolldownOptions: {
      // `yaml` yalnizca durum dosyasini okurken gerekir; pakete girmesin.
      treeshake: { moduleSideEffects: (id: string) => id.endsWith("src/cli/main.ts") },
      output: { banner: "#!/usr/bin/env node", entryFileNames: "main.js" },
    },
  },
};

export default config;
