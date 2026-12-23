// Deletes ONLY the local Wrangler D1 state (never touches production).
// After running: npm run db:migrate:local && npm run db:seed:local
// Then create the local admin through /admin (one-time setup flow with SETUP_TOKEN from .dev.vars).
import { rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const stateDir = resolve(root, '.wrangler', 'state');
const log = resolve(root, '.wrangler-dev.log');

if (!existsSync(stateDir)) {
  console.log('No local D1 state found (.wrangler/state).');
} else {
  await rm(stateDir, { recursive: true, force: true });
  console.log('Removed local D1 state (.wrangler/state). Stop the dev server before resetting if it is running.');
}
if (existsSync(log)) await rm(log, { force: true });
console.log('Next steps: npm run db:migrate:local && npm run db:seed:local');
