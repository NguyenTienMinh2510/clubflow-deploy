// The only module that reads process.env. Everything else imports from here.
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const serverRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');

// server/.env, if present, fills variables that are not already set. No dotenv package:
// KEY=value lines, # comments, optional surrounding quotes.
const envFile = join(serverRoot, '.env');
if (existsSync(envFile)) {
  for (const line of readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
  }
}

// S2: no secret has a default. Without these the server must not start.
const missing = ['DATABASE_URL', 'JWT_SECRET'].filter((k) => !process.env[k]);
if (missing.length) {
  console.error(`Missing environment variable(s): ${missing.join(', ')}. Copy .env.example to .env and set them.`);
  process.exit(1);
}

const appToday = process.env.APP_TODAY ?? '2026-10-20T10:00:00+07:00';
if (Number.isNaN(Date.parse(appToday))) {
  console.error(`APP_TODAY must be an ISO date-time with offset, got "${appToday}".`);
  process.exit(1);
}

export const config = Object.freeze({
  port: Number(process.env.PORT ?? 3001),
  databaseUrl: process.env.DATABASE_URL,
  jwtSecret: process.env.JWT_SECRET,
  uploadDir: resolve(serverRoot, process.env.UPLOAD_DIR ?? 'uploads'),
  // The demo's "now" (see BACKEND.md); business rules never read the machine clock.
  appToday,
});
