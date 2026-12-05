// HELIOVANE hand-in program (Node 22, standard library only).
//
// Copies this repository's game/ and screenshots/ into the output directory in
// deterministic lexicographic order, then writes /output/dossier.json with the
// vendored make.fun library (vendor/makefun-game.ts, unchanged).
//
//   MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output. The program runs
// twice and both runs must write the same bytes: the copy is a pure function of
// the repository tree — sorted entries, no timestamps, no randomness — and
// buildDossier is deterministic over the same tree.

import { copyFileSync, lstatSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps (kit gate.json): only text_max_bytes shapes the bytes;
// the other caps refuse an entry the scorer would refuse.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function fail(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

// Copy one tree (game/ or screenshots/) in lexicographic order. Every entry is
// visited name-sorted, directories before their children, so two runs over the
// same tree always write the same bytes in the same order. Symlinks, special
// files and dot-junk (names starting with '.') are refused, never copied.
function copyTree(relDir: string): void {
  const srcRoot = join(repoRoot, relDir);
  const dstRoot = join(outDir, relDir);
  rmSync(dstRoot, { recursive: true, force: true });
  mkdirSync(dstRoot, { recursive: true });
  const stack: string[] = [''];
  while (stack.length > 0) {
    const rel = stack.pop() as string;
    const srcDir = rel === '' ? srcRoot : join(srcRoot, rel);
    const dstDir = rel === '' ? dstRoot : join(dstRoot, rel);
    const entries = readdirSync(srcDir).sort();
    for (const name of entries) {
      if (name.startsWith('.')) fail(`${relDir}/${rel === '' ? name : `${rel}/${name}`} starts with '.' (dot-junk is never handed in)`);
      const src = join(srcDir, name);
      const dst = join(dstDir, name);
      const st = lstatSync(src);
      if (st.isSymbolicLink()) fail(`${relDir}/${rel === '' ? name : `${rel}/${name}`} is a symbolic link (game/ holds plain files only)`);
      if (st.isDirectory()) {
        mkdirSync(dst, { recursive: true });
        stack.push(rel === '' ? name : `${rel}/${name}`);
      } else if (st.isFile()) {
        copyFileSync(src, dst);
      } else {
        fail(`${relDir}/${rel === '' ? name : `${rel}/${name}`} is not a plain file or directory`);
      }
    }
  }
}

mkdirSync(outDir, { recursive: true });
copyTree('game');
copyTree('screenshots');

try {
  writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
} catch (err) {
  fail(`no dossier.json written: ${err instanceof Error ? err.message : String(err)}`);
}
console.log(`main.ts: wrote ${outDir}/dossier.json`);
