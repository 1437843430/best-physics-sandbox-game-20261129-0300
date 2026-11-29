// Tumble Yard, a best-physics-sandbox-game-20261129-0300 entry
// (Node 22, standard library only). The game is the plain static
// files in game/ beside this file: index.html, a stylesheet and ES
// modules, with no build step and no network request. Nothing it
// runs, styles or shows loads from outside game/.
//
// This program hands the game in: it copies game/ and screenshots/
// from beside this file into /output and writes /output/dossier.json
// with the kit's vendored library, so the judge can read the
// screenshots, the first load's files and bytes, and the source.
// Leave vendor/makefun-game.ts untouched: the scorer rebuilds the
// dossier with its own copy and compares the two byte for byte.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

mkdirSync(out, { recursive: true });
cpSync(join(here, "game"), join(out, "game"), { recursive: true });
mkdirSync(join(out, "screenshots"), { recursive: true });
if (existsSync(join(here, "screenshots"))) {
  cpSync(join(here, "screenshots"), join(out, "screenshots"), { recursive: true });
}

// The gate's caps: at most 4 screenshots, each at most 256 KiB;
// game/ at most 993 files and directories and 48 MiB in all, with
// no path under it over 1000 bytes. The dossier text is capped
// at 160 KiB.
writeFileSync(
  join(out, "dossier.json"),
  buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  }),
);

console.log("tumble yard: game/ and screenshots/ copied, dossier.json written");
