import { parseArgs } from "node:util";

import { init } from "@/cli/init";
import { DOLPHIN_FILE } from "@/lib/dolphin/format";
import { version } from "../../packages/cli/package.json";

const HELP = `Usage: npx dolphinpm init [--dry-run]

Adds the Dolphin project status files to the current git repository.
Nothing is committed or sent anywhere.

Options:
  --dry-run      Show what would change without writing
  -h, --help     Show this help
  -v, --version  Show the version
`;

function run(): number {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      "dry-run": { type: "boolean" },
      help: { type: "boolean", short: "h" },
      version: { type: "boolean", short: "v" },
    },
  });

  if (values.version) {
    console.log(version);
    return 0;
  }
  if (values.help) {
    console.log(HELP);
    return 0;
  }
  if (positionals.length !== 1 || positionals[0] !== "init") {
    console.error(HELP);
    return 1;
  }

  const dryRun = values["dry-run"] ?? false;
  const result = init(process.cwd(), { dryRun });
  if (!result) {
    console.error("Not inside a git repository. Run this in your project folder.");
    return 1;
  }

  const { root, created, updated, skipped } = result;
  console.log(`${dryRun ? "Dry run, nothing is written:" : "Repository:"} ${root}\n`);
  for (const path of created) console.log(`  create  ${path}`);
  for (const path of updated) console.log(`  update  ${path}`);
  for (const path of skipped) console.log(`  skip    ${path} (link leads outside the repository)`);

  if (created.length + updated.length === 0) {
    console.log(skipped.length ? "\nNothing was changed." : "  Already up to date.");
    return skipped.length ? 1 : 0;
  }
  if (dryRun) return 0;

  console.log(`
Next steps:
  1. Ask your AI agent: "Use the dolphin skill to fill in ${DOLPHIN_FILE}"
  2. Commit the files and push them to your default branch.`);
  return 0;
}

try {
  process.exitCode = run();
} catch (error) {
  console.error((error as Error).message);
  process.exitCode = 1;
}
