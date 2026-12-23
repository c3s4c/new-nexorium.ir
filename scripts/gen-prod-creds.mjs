// Local-only helper used by the operator to generate production admin credentials without printing them.
import { writeFileSync, existsSync } from 'node:fs';
import { randomBytes } from 'node:crypto';

const credFile = 'admin-credentials.production.local.txt';
const tokenFile = '.setup-token.tmp';
if (existsSync(credFile) && !process.argv.includes('--force')) {
  console.log('admin-credentials.production.local.txt already exists; use --force to regenerate.');
  process.exit(0);
}
const token = randomBytes(32).toString('base64url');
const password = 'Nx' + randomBytes(15).toString('base64url') + '!7a';
const username = 'nexorium_admin';
const lines = [
  '# Nexorium PRODUCTION admin credentials — keep private, never commit',
  '# Generated for the one-time /admin setup flow. Change the password after first login if desired.',
  'URL=https://nexorium.ir/admin',
  'PAGES_URL=https://new-nexorium-ir.pages.dev/admin',
  `SETUP_TOKEN=${token}`,
  `USERNAME=${username}`,
  `PASSWORD=${password}`,
  '',
];
writeFileSync(credFile, lines.join('\r\n'), 'utf8');
writeFileSync(tokenFile, token, 'utf8');
console.log(`Generated ${credFile} (username length ${username.length}, password length ${password.length}). Token saved to ${tokenFile} for the secret upload step.`);
