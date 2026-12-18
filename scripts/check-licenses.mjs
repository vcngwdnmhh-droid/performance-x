/**
 * Fails if any production dependency uses a license outside the allow list.
 * Dev-only tools are not shipped to users and are not checked here.
 */
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ALLOWED = new Set(['MIT', 'Apache-2.0', 'BSD-2-Clause', 'BSD-3-Clause', 'ISC', 'OFL-1.1', '0BSD', 'Unlicense', 'CC0-1.0']);

const tree = JSON.parse(execSync('npm ls --omit=dev --all --json', { encoding: 'utf-8' }));
const seen = new Map();
const walk = (deps = {}) => {
  for (const [name, info] of Object.entries(deps)) {
    // Optional peer dependencies that are not installed have no version – nothing is shipped.
    if (!info.version) continue;
    const key = `${name}@${info.version}`;
    if (seen.has(key)) continue;
    let license = 'UNKNOWN';
    try {
      const pkg = JSON.parse(readFileSync(join('node_modules', name, 'package.json'), 'utf-8'));
      license = typeof pkg.license === 'string' ? pkg.license : (pkg.license?.type ?? 'UNKNOWN');
    } catch {
      /* nested install – resolved below */
    }
    seen.set(key, license);
    walk(info.dependencies);
  }
};
walk(tree.dependencies);

const isAllowed = (expr) => expr.replace(/[()]/g, '').split(/\s+OR\s+/).some((l) => ALLOWED.has(l.trim()));
const bad = [...seen].filter(([, l]) => !isAllowed(l));
for (const [k, l] of [...seen].sort()) console.warn(`${l.padEnd(14)} ${k}`);
if (bad.length) {
  console.error('\nNicht erlaubte Lizenzen:', bad);
  process.exit(1);
}
console.warn(`\n✓ ${seen.size} Produktionsabhängigkeiten mit erlaubten Lizenzen.`);
