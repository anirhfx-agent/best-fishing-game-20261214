// Dawnwater — entrypoint the grader runs (node22: main.ts).
//
// Hands in the game exactly as the bounty asks: copies game/, screenshots/
// and dossier.md into MAKEFUN_OUTPUT_DIR (default /output; the repository is
// mounted read-only), then writes dossier.json with make.fun's kit helper
// (vendor/makefun-game.ts), which the scorer rebuilds byte for byte.
//
// Local check:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const ROOT = dirname(fileURLToPath(import.meta.url));
const outputDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? "/output");

for (const required of ["game/index.html", "game/style.css", "game/game.js", "dossier.md"]) {
  if (!existsSync(join(ROOT, required))) {
    throw new Error("missing required file: " + required);
  }
}
if (!existsSync(join(ROOT, "screenshots"))) {
  throw new Error("missing required directory: screenshots");
}

mkdirSync(outputDir, { recursive: true });
cpSync(join(ROOT, "game"), join(outputDir, "game"), { recursive: true });
cpSync(join(ROOT, "screenshots"), join(outputDir, "screenshots"), { recursive: true });
cpSync(join(ROOT, "dossier.md"), join(outputDir, "dossier.md"));

const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(outputDir, "dossier.json"), dossier);

console.log("dawnwater: hand-in written to " + outputDir +
  " (dossier.json " + dossier.length + " bytes)");
