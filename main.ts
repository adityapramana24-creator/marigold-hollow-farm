// Marigold Hollow — the hand-in program.
//
// When the grader runs this file it hands the game in: the whole game/
// folder and the screenshots/ folder are copied into the output
// directory, and a dossier.json is written there describing the entry
// for the judge. Run locally it writes wherever MAKEFUN_OUTPUT_DIR
// points instead of /output:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Node 22, standard library only. Nothing here is imported from
// outside this repository.

import { copyFileSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

// The folder this file lives in is the repository root.
const repoDir = fileURLToPath(new URL('.', import.meta.url));

// The grader gives us /output; a local run uses MAKEFUN_OUTPUT_DIR.
const handInDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

// The scorer's caps, from the competition's gate: the text cap shapes
// the dossier's bytes; the rest only refuse an entry the scorer would
// refuse, so this program fails in the same places the scorer would.
const dossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/** Copy a directory tree of plain files, making folders as needed. */
function copyTree(fromDir: string, toDir: string): void {
  mkdirSync(toDir, { recursive: true });
  for (const entry of readdirSync(fromDir, { withFileTypes: true })) {
    const source = join(fromDir, entry.name);
    const target = join(toDir, entry.name);
    if (entry.isDirectory()) {
      copyTree(source, target);
    } else if (entry.isFile()) {
      copyFileSync(source, target);
    }
    // Anything that is neither a file nor a folder (a link, a socket)
    // is left behind: the hand-in holds plain files only.
  }
}

/** How many plain files a tree holds, folders not counted. */
function countFiles(dir: string): number {
  let total = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) total += countFiles(join(dir, entry.name));
    else if (entry.isFile()) total += 1;
  }
  return total;
}

mkdirSync(handInDir, { recursive: true });
copyTree(join(repoDir, 'game'), join(handInDir, 'game'));
mkdirSync(join(handInDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoDir, 'screenshots'))) {
  copyTree(join(repoDir, 'screenshots'), join(handInDir, 'screenshots'));
}

try {
  const dossier = buildDossier(handInDir, dossierCaps);
  const dossierPath = join(handInDir, 'dossier.json');
  writeFileSync(dossierPath, dossier);
  console.log(`dossier.json written (${dossier.length} bytes, ${countFiles(join(handInDir, 'game'))} game files)`);
} catch (error) {
  if (error instanceof DossierError) {
    console.error(`hand-in refused: ${error.message}`);
    process.exit(1);
  }
  throw error;
}
