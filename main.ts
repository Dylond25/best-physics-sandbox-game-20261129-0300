// Tumbleworks hand-in: copies the static game and the screenshots into
// the grader's output folder, then writes the dossier the judge reads.
// Runs on Node 22 with the standard library only; nothing is installed.
// Local check: MAKEFUN_OUTPUT_DIR=out node main.ts
// The grader runs it twice and both runs must write identical bytes.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outDir, { recursive: true });
cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}

const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${summariseRefusals(outDir)}\n(buildDossier stopped at: ${err.message})`);
  process.exitCode = 1;
}

// A short human-readable list of everything buildDossier would refuse,
// so a local run shows all the problems at once instead of only the first.
function summariseRefusals(outDir) {
  const problems = [];
  const gameDir = join(outDir, 'game');
  let entries = 0;
  let bytes = 0;
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name);
      const st = statSync(path);
      entries += 1;
      if (st.isDirectory()) walk(path);
      else if (st.isFile()) bytes += st.size;
      else problems.push(`game/${path.slice(gameDir.length + 1)} is not a plain file`);
    }
  };
  try {
    walk(gameDir);
  } catch {
    problems.push('game/ is missing or unreadable');
  }
  if (entries > 993) problems.push(`game/ has ${entries} entries (max 993)`);
  if (bytes > 50331648) problems.push(`game/ totals ${bytes} bytes (max 50331648)`);
  const index = join(gameDir, 'index.html');
  if (existsSync(index) && statSync(index).size > 1048576) {
    problems.push('game/index.html is over 1 MiB');
  }
  const shotsDir = join(outDir, 'screenshots');
  let shots = [];
  try {
    shots = readdirSync(shotsDir).filter((n) => !n.startsWith('.')).sort();
  } catch {
    problems.push('screenshots/ is missing');
  }
  if (shots.length === 0) problems.push('screenshots/ holds no image');
  if (shots.length > 4) problems.push(`screenshots/ has ${shots.length} files (max 4)`);
  for (const name of shots) {
    const size = statSync(join(shotsDir, name)).size;
    if (size > 262144) problems.push(`screenshots/${name} is ${size} bytes (max 262144)`);
    if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
      problems.push(`screenshots/${name} has an invalid name`);
    }
  }
  return problems.length ? problems.map((p) => `  - ${p}`).join('\n') : 'no local refusal found';
}
