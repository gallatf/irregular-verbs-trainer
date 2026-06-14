// Runs as the eas-build-pre-build hook: replaces the dev verb list bundled
// at assets/data/irregular-verbs.json with the full list, so EAS release
// builds (and Firebase distribution) ship the complete deck — mirroring how
// scripts/package.js picks irregular-verbs.full.json for the prod web bundle.
import { copyFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

copyFileSync(
  join(ROOT, '..', 'data', 'irregular-verbs.full.json'),
  join(ROOT, 'assets', 'data', 'irregular-verbs.json')
);

console.log('Copied data/irregular-verbs.full.json -> mobile/assets/data/irregular-verbs.json');
