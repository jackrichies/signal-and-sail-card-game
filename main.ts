// SIGNAL & SAIL — entry program (Node 22, standard library only).
// 37 harbour cards, 9 tide levels, 3 harbours, first to 61 cargo.
// The playable game is the static site under game/ (game/index.html,
// offline in desktop Chrome, keyboard + mouse). This program hands the
// entry in: it copies game/ and screenshots/ beside this file into the
// output directory (/output in the grader, $MAKEFUN_OUTPUT_DIR locally)
// and writes dossier.json with the vendored make.fun library, so the
// judge reads the same summary the kit's starter produces. Running it
// twice writes byte-identical outputs: no clock, no randomness here.
//
// Local check:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play locally: node serve.ts   then open the printed local address.

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError, type DossierCaps } from "./vendor/makefun-game.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// The kit's dossier caps: at most 4 screenshots of 256 KiB, game/ within
// 993 entries and 48 MiB, paths within 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, "game"), join(out, "game"), { recursive: true });
mkdirSync(join(out, "screenshots"), { recursive: true });
if (existsSync(join(here, "screenshots"))) {
  cpSync(join(here, "screenshots"), join(out, "screenshots"), { recursive: true });
}

try {
  writeFileSync(join(out, "dossier.json"), buildDossier(out, caps));
  console.log("SIGNAL & SAIL dossier written to " + join(out, "dossier.json"));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error("dossier refused: " + err.message);
  process.exitCode = 1;
}
